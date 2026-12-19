import { useEffect, useRef, useState } from 'react';
import { TextLayer, type PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {pdfText} from '../lib/pdfText';
import type { Segment } from '../lib/types';
interface Props { pdf:PDFDocumentProxy; page:number; scale:number; active?:Segment; segments:Segment[]; follow:boolean; onSelect:(index:number)=>void; onLink:(dest:unknown)=>void; seek:number; }
export default function PdfViewer({pdf,page,scale,active,segments,follow,onSelect,onLink,seek}:Props){
 const [links,setLinks]=useState<{dest:unknown;left:number;top:number;width:number;height:number}[]>([]);
 const host=useRef<HTMLDivElement>(null); const [ready,setReady]=useState(0);const [error,setError]=useState('');
 const [rects,setRects]=useState<{left:number;top:number;width:number;height:number}[]>([]);
 const lastSeek=useRef(0);
 useEffect(()=>{
   let disposed=false; let renderTask:ReturnType<Awaited<ReturnType<PDFDocumentProxy['getPage']>>['render']>|undefined;let layer:TextLayer|undefined;let renderedPage:Awaited<ReturnType<PDFDocumentProxy['getPage']>>|undefined;
   setRects([]);setLinks([]);setError('');
   void (async()=>{
     const pdfPage=await pdf.getPage(page);if(disposed){pdfPage.cleanup();return;}renderedPage=pdfPage;
     const viewport=pdfPage.getViewport({scale});const ratio=Math.min(window.devicePixelRatio||1,2);
     const canvas=document.createElement('canvas');const textDiv=document.createElement('div');textDiv.className='textLayer';
     canvas.width=Math.floor(viewport.width*ratio);canvas.height=Math.floor(viewport.height*ratio);canvas.style.width=`${viewport.width}px`;canvas.style.height=`${viewport.height}px`;
     const current=host.current;if(!current)return;current.style.setProperty('--total-scale-factor',String(viewport.scale));current.style.setProperty('--scale-round-x','1px');current.style.setProperty('--scale-round-y','1px');current.style.width=`${viewport.width}px`;current.style.height=`${viewport.height}px`;current.replaceChildren(canvas,textDiv);
     renderTask=pdfPage.render({canvas,canvasContext:canvas.getContext('2d')!,viewport,transform:ratio===1?undefined:[ratio,0,0,ratio,0,0]});
     // Observe cancellation immediately while text extraction is still pending.
     const renderDone=renderTask.promise;void renderDone.catch(()=>{});
     const content=await pdfPage.getTextContent();if(disposed)return;
     layer=new TextLayer({textContentSource:content,container:textDiv,viewport});await layer.render();if(disposed)return;
     const {ranges}=pdfText(content.items);
     ranges.forEach((range,index)=>{const div=layer!.textDivs[index];if(div){div.dataset.start=String(range.start);div.dataset.end=String(range.end);}});
     await renderDone;const annotations=await pdfPage.getAnnotations({intent:'display'});if(!disposed){setLinks(annotations.filter(a=>a.subtype==='Link'&&a.dest&&a.rect).map(a=>{const r=[...viewport.convertToViewportPoint(a.rect[0],a.rect[1]),...viewport.convertToViewportPoint(a.rect[2],a.rect[3])];return {dest:a.dest,left:Math.min(r[0],r[2]),top:Math.min(r[1],r[3]),width:Math.abs(r[2]-r[0]),height:Math.abs(r[3]-r[1])};}));setReady(v=>v+1);}
   })().catch(e=>{if(!disposed)setError(e instanceof Error?e.message:String(e));});
   return()=>{disposed=true;renderTask?.cancel();layer?.cancel();const release=()=>renderedPage?.cleanup();if(renderTask)void renderTask.promise.then(release,release);else release();};
 },[pdf,page,scale]);
 useEffect(()=>{
   if(seek===0)lastSeek.current=0;
   const root=host.current;if(!root||!active||active.page!==page){setRects([]);return;}
   const base=root.getBoundingClientRect();const boxes:{left:number;top:number;width:number;height:number}[]=[];
   for(const node of root.querySelectorAll<HTMLElement>('[data-start]')){
     const start=Number(node.dataset.start),end=Number(node.dataset.end);if(start>=active.end||end<=active.start||!node.firstChild)continue;
     const range=document.createRange();range.setStart(node.firstChild,Math.max(0,active.start-start));range.setEnd(node.firstChild,Math.min(node.textContent?.length??0,active.end-start));
     for(const rect of Array.from(range.getClientRects()))boxes.push({left:rect.left-base.left,top:rect.top-base.top,width:rect.width,height:rect.height});
   }setRects(boxes);
   if(boxes[0]&&(follow||(seek>0&&seek!==lastSeek.current))){lastSeek.current=seek;const scroll=root.closest('.reader-scroll');if(scroll){const frame=scroll.getBoundingClientRect();const first=boxes[0];const top=base.top+Math.min(...boxes.map(b=>b.top)),bottom=base.top+Math.max(...boxes.map(b=>b.top+b.height));const inset=Math.min(32,frame.height*.1);if(top<frame.top+inset||bottom>frame.bottom-inset){const height=bottom-top;scroll.scrollTo({top:scroll.scrollTop+top-frame.top-(height<=frame.height-inset*2?(frame.height-height)/2:inset),behavior:'instant'});}const left=base.left+first.left;if(left<frame.left||left+first.width>frame.right)scroll.scrollTo({left:Math.max(0,scroll.scrollLeft+left-frame.left-inset),behavior:'instant'});}}
 },[active,page,ready,follow,seek]);
 return <div className="pdf-shell">{error&&<p role="alert">Could not render page: {error}</p>}<div className="pdf-page" onClick={e=>{
   const el=(e.target as HTMLElement).closest<HTMLElement>('[data-start]');if(!el)return;const start=Number(el.dataset.start),end=Number(el.dataset.end);const match=segments.find(s=>s.page===page&&s.start<end&&s.end>start);if(match)onSelect(match.id);
 }}><div ref={host} className="pdf-content"/>{links.map((link,i)=><button className="pdf-internal-link" aria-label={`Go to linked PDF section ${i+1}`} key={i} style={{left:link.left,top:link.top,width:link.width,height:link.height}} onClick={e=>{e.stopPropagation();onLink(link.dest);}}/>)}<div className="pdf-highlights" aria-hidden="true">{rects.map((r,i)=><div key={i} style={r}/>)}</div></div></div>;
}
