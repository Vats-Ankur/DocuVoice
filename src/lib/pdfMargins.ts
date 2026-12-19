import {pdfText,type PdfTextItem} from './pdfText';
import {segmentText} from './segments';
import type {Segment} from './types';
export interface TextRange {start:number;end:number}
interface Line {text:string;top:number;bottom:number;height:number;ranges:TextRange[];folioCell:boolean}
export interface MarginPage {text:string;paragraphBreaks:number[];lines:Line[];height:number}
const folio=/^(?:page\s+)?(?:\d{1,5}|[ivxlcdm]{1,8})(?:\s*(?:of|\/)\s*\d{1,5})?$/i;
const clean=(s:string)=>s.replace(/^[\s|·•—–-]+|[\s|·•—–-]+$/g,'').trim();

export function marginPage(items:unknown[],view:number[],rotation=0):MarginPage {
 const canonical=pdfText(items),height=view[3]-view[1];
 // Leave rotated/vertical layouts alone when geometry would be ambiguous.
 if(rotation%360!==0)return {...canonical,height,lines:[]};
 const rows:{y:number;height:number;items:{item:PdfTextItem;range:TextRange}[]}[]=[];
 let index=0;
 for(const raw of items){
  if(!raw||typeof raw!=='object'||!('str' in raw))continue;
  const item=raw as PdfTextItem,range=canonical.ranges[index++];
  if(!item.str.trim()||item.dir==='ttb'||Math.abs(item.transform[1])>.01)continue;
  const h=Math.max(1,Math.abs(item.height)),y=item.transform[5];
  let row=rows.find(r=>Math.abs(r.y-y)<Math.min(r.height,h)*.4);
  if(!row){row={y,height:h,items:[]};rows.push(row);}
  row.height=Math.max(row.height,h);row.items.push({item,range});
 }
 const lines=rows.map(row=>{
  const cells=row.items.sort((a,b)=>a.item.transform[4]-b.item.transform[4]);
  let text='';let folioCell=false;
  for(let i=0;i<cells.length;i++){
   const {item}=cells[i],prev=cells[i-1]?.item,next=cells[i+1]?.item;
   const gap=prev?item.transform[4]-prev.transform[4]-prev.width:0;
   text+=(prev&&gap>row.height*.18?' ':'')+item.str;
   // A separate page-number cell, far from its running title on the same row.
   const adjacentGap=i===0&&next?next.transform[4]-item.transform[4]-item.width:i===cells.length-1&&prev?gap:0;
   if(folio.test(clean(item.str))&&adjacentGap>row.height*2)folioCell=true;
  }
  return {text:text.trim(),top:view[3]-row.y-row.height,bottom:view[3]-row.y,height:row.height,ranges:cells.map(c=>c.range),folioCell};
 }).sort((a,b)=>a.top-b.top);
 return {...canonical,height,lines};
}

export function detectPdfMargins(pages:MarginPage[]):TextRange[][] {
 type Candidate={page:number;line:Line;side:string;signature:string};
 const candidates:Candidate[]=[];
 pages.forEach((page,n)=>page.lines.forEach((line,i)=>{
  const side=line.bottom<=page.height*.10?'header':line.top>=page.height*.90?'footer':'';
  if(!side||line.text.length>160||line.text.split(/\s+/).length>24)return;
  // Use only the outermost row. Notes above a folio are not running footers.
  if((side==='footer'&&i!==page.lines.length-1)||(side==='header'&&i!==0))return;
  if(/^(?:\d+[.)]\s+|(?:note|footnote)\s+\d+[:.)]\s)/i.test(line.text))return;
  const bodySizes=page.lines.filter(l=>l.top>page.height*.1&&l.bottom<page.height*.9).map(l=>l.height).sort((a,b)=>a-b);
  const bodySize=bodySizes[Math.floor(bodySizes.length/2)];
  if(bodySize&&line.height>bodySize*1.2)return;
  const neighbor=side==='header'?page.lines[i+1]:page.lines[i-1];
  const gap=!neighbor?0:side==='header'?neighbor.top-line.bottom:line.top-neighbor.bottom;
  // A bottom paragraph or footnote with ordinary line spacing is still body text.
  if(gap<Math.max(line.height,neighbor?.height??0)*1.4)return;
  const signature=clean(line.text).toLowerCase().replace(/\d+/g,'#').replace(/\s+/g,' ');
  candidates.push({page:n,line,side,signature});
 }));
 const occurrence=new Map<string,Set<number>>();
 for(const c of candidates){const key=c.side+'|'+c.signature;const found=occurrence.get(key)??new Set<number>();found.add(c.page);occurrence.set(key,found);}
 const excluded:TextRange[][]=pages.map(()=>[]);
 for(const c of candidates){
  const repeated=(occurrence.get(c.side+'|'+c.signature)?.size??0)>=2;
  if(folio.test(clean(c.line.text))||c.line.folioCell||repeated)excluded[c.page].push(...c.line.ranges);
 }
 return excluded.map(ranges=>{
  const merged:TextRange[]=[];
  for(const range of ranges.sort((a,b)=>a.start-b.start)){const last=merged.at(-1);if(last&&range.start<=last.end)last.end=Math.max(last.end,range.end);else merged.push({...range});}
  return merged;
 });
}

export function bodySegments(page:MarginPage,excluded:TextRange[],pageNumber:number,offset:number):Segment[]{
 const result:Segment[]=[];let start=0;
 const append=(end:number)=>{
  if(end<=start)return;
  const parts=segmentText(page.text.slice(start,end),pageNumber,offset+result.length,page.paragraphBreaks.filter(n=>n>=start&&n<end).map(n=>n-start),false);
  result.push(...parts.map(s=>({...s,start:s.start+start,end:s.end+start})));
 };
 for(const range of excluded){append(range.start);start=range.end;}
 append(page.text.length);return result;
}

// Map both body positions and now-skipped running matter to the next body passage.
export function mapReadingPositions(previous:Segment[],current:Segment[]):number[]{
 let at=0;
 return previous.map(old=>{
  while(at<current.length-1&&(current[at].page<old.page||(current[at].page===old.page&&current[at].end<=old.start)))at++;
  return current[at]?.id??0;
 });
}
