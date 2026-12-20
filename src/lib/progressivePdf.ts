import type {PDFDocumentProxy} from 'pdfjs-dist/legacy/build/pdf.mjs';
import {marginPage,detectPdfMargins,bodySegments,type MarginPage} from './pdfMargins';
import type {Segment,NarrationSource} from './types';

const STRIDE=16_777_216;
const CACHE_BUDGET=32*1024*1024;
export const pdfPosition=(page:number,start=0)=>(page-1)*STRIDE+start;
export const positionPage=(id:number)=>Math.floor(Math.max(0,id)/STRIDE)+1;
export class ProgressivePdf implements NarrationSource {
 private pinned=new Set<number>();
 pinPages(pages:number[]){this.pinned=new Set(pages);}
 private cache=new Map<number,{segments:Segment[];cost:number}>();
 private raw=new Map<number,MarginPage>();
 private pending=new Map<number,Promise<Segment[]>>();
 private queue:{page:number;resolve:(s:Segment[])=>void;reject:(e:unknown)=>void}[]=[];
 private running=false;private dead=false;private cursor=1;private used=0;
 private timer:ReturnType<typeof setTimeout>|undefined;private notice:ReturnType<typeof setTimeout>|undefined;
 private listeners=new Set<()=>void>();private seen=new Set<number>();
 readonly sizes=new Map<number,{width:number;height:number}>();
 paused=true;error='';
 constructor(readonly pdf:PDFDocumentProxy,private readonly cacheBudget=CACHE_BUDGET){}
 get prepared(){return this.seen.size;}
 get cached(){return this.cache.size;}
 get complete(){return this.seen.size===this.pdf.numPages;}
 get segments(){return [...this.cache.entries()].sort((a,b)=>a[0]-b[0]).flatMap(([,p])=>p.segments);}
 subscribe(fn:()=>void){this.listeners.add(fn);return()=>{this.listeners.delete(fn);};}
 private emit(){if(this.dead||this.notice)return;this.notice=setTimeout(()=>{this.notice=undefined;this.listeners.forEach(fn=>fn());},80);}
 pageSegments(page:number){return this.cache.get(page)?.segments??[];}
 lookup(id:number){return this.pageSegments(positionPage(id)).find(s=>s.id===id);}
 async get(id:number,signal?:AbortSignal){signal?.throwIfAborted();const parts=await this.ensurePage(positionPage(id));signal?.throwIfAborted();return parts.find(s=>s.id===id)??parts.find(s=>s.start>=id%STRIDE)??parts.at(-1)??this.first(positionPage(id)+1,signal);}
 async first(page:number,signal?:AbortSignal):Promise<Segment|undefined>{for(let n=page;n<=this.pdf.numPages;n++){signal?.throwIfAborted();const parts=await this.ensurePage(n);if(parts.length)return parts[0];}return undefined;}
 async adjacent(id:number,direction=1,signal?:AbortSignal):Promise<Segment|undefined>{
  signal?.throwIfAborted();const page=positionPage(id),parts=await this.ensurePage(page),at=parts.findIndex(s=>s.id===id);
  if(at>=0&&parts[at+direction])return parts[at+direction];
  for(let n=page+direction;n>=1&&n<=this.pdf.numPages;n+=direction){signal?.throwIfAborted();const next=await this.ensurePage(n);if(next.length)return direction>0?next[0]:next.at(-1);}
 }
 ensurePage(page:number,priority=true):Promise<Segment[]>{
  if(this.dead)return Promise.reject(new Error('Document closed.'));
  if(page<1||page>this.pdf.numPages)return Promise.resolve([]);
  const cached=this.cache.get(page);if(cached){if(priority){this.cache.delete(page);this.cache.set(page,cached);}return Promise.resolve(cached.segments);}
  const existing=this.pending.get(page);if(existing)return existing;
  const promise=new Promise<Segment[]>((resolve,reject)=>{const job={page,resolve,reject};priority?this.queue.unshift(job):this.queue.push(job);});
  this.pending.set(page,promise);void this.pump();return promise;
 }
 private async pageData(page:number){
  const cached=this.raw.get(page);if(cached)return cached;
  const p=await this.pdf.getPage(page);if(this.dead)throw new Error('Document closed.');
  const viewport=p.getViewport({scale:1});this.sizes.set(page,{width:viewport.width,height:viewport.height});
  try{
   const content=await p.getTextContent();if(this.dead)throw new Error('Document closed.');
   let length=0;for(const item of content.items)if('str' in item){length+=item.str.length;if(length>2_000_000)throw new Error(`Page ${page} contains too much text to prepare safely.`);}
   const data=marginPage(content.items,p.view,p.rotate);this.raw.set(page,data);
   while(this.raw.size>8)this.raw.delete(this.raw.keys().next().value!);
   return data;
  }finally{p.cleanup();}
 }
 private async pump(){
  if(this.running)return;this.running=true;
  while(this.queue.length&&!this.dead){
   const job=this.queue.shift()!;
   try{
    // Nearby pages provide evidence for running titles without scanning the book.
    const numbers=Array.from({length:5},(_,i)=>job.page+i-2).filter(n=>n>=1&&n<=this.pdf.numPages);
    const data:MarginPage[]=[];for(const n of numbers)data.push(await this.pageData(n));
    if(this.dead)throw new Error('Document closed.');
    const at=numbers.indexOf(job.page),excluded=detectPdfMargins(data,{skipReferences:false})[at];
    const segments=bodySegments(data[at],excluded,job.page,0).map(s=>({...s,id:pdfPosition(job.page,s.start)}));
    const cost=segments.reduce((n,s)=>n+s.text.length*2+160,0);
    while(this.used+cost>this.cacheBudget&&this.cache.size){const key=[...this.cache.keys()].find(k=>!this.pinned.has(k));if(key===undefined)break;this.used-=this.cache.get(key)!.cost;this.cache.delete(key);}
    this.cache.set(job.page,{segments,cost});this.used+=cost;this.seen.add(job.page);job.resolve(segments);this.emit();
   }catch(e){job.reject(e);}finally{this.pending.delete(job.page);}
   await new Promise(r=>setTimeout(r,0));
  }
  this.running=false;
 }
 start(){if(this.dead)return;this.paused=false;this.error='';this.emit();this.schedule();}
 pause(){this.paused=true;clearTimeout(this.timer);this.emit();}
 private schedule(){
  clearTimeout(this.timer);if(this.dead||this.paused||this.complete)return;
  this.timer=setTimeout(async()=>{
   if(this.dead||this.paused)return;
   if(this.used>this.cacheBudget*.85){this.paused=true;this.error='Background preparation paused to limit memory. Pages still load when you visit or narrate them.';this.emit();return;}
   while(this.seen.has(this.cursor))this.cursor++;
   if(this.cursor>this.pdf.numPages)return;
   const page=this.cursor++;
   try{await this.ensurePage(page,false);}catch(e){if(!this.dead){this.error=`Could not prepare page ${page}: ${String(e)}`;this.paused=true;this.cursor=page;this.emit();}}
   this.schedule();
  },25);
 }
 dispose(){this.dead=true;clearTimeout(this.timer);clearTimeout(this.notice);for(const job of this.queue)job.reject(new Error('Document closed.'));this.queue=[];this.listeners.clear();this.cache.clear();this.raw.clear();this.sizes.clear();this.used=0;}
}
