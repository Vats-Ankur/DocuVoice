import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { Segment } from '../lib/types';
import PdfViewer from './PdfViewer';
export type Layout = 'single'|'continuous'|'facing'|'continuous-facing';
export function spreadStart(page:number){return page===1?1:page-page%2;}
export function visiblePages(page:number,total:number,layout:Layout){
 if(layout==='single')return [page];
 if(layout==='facing'){const first=spreadStart(page);return first===1?[1]:[first,first+1].filter(n=>n<=total);}
 return Array.from({length:total},(_,i)=>i+1);
}
function LazyPage({pdf,page,scale,active,segments,follow,onSelect,onLink,size,seek}:{pdf:PDFDocumentProxy;page:number;scale:number;active?:Segment;segments:Segment[];follow:boolean;onSelect:(i:number)=>void;onLink:(dest:unknown)=>void;size:{width:number;height:number};seek:number}){
 const ref=useRef<HTMLDivElement>(null);const [near,setNear]=useState(false);
 useEffect(()=>{const node=ref.current;if(!node)return;const observer=new IntersectionObserver(entries=>setNear(entries[0].isIntersecting),{root:node.closest('.reader-scroll'),rootMargin:'700px'});observer.observe(node);return()=>observer.disconnect();},[]);
 return <div ref={ref} className="page-slot" data-page={page} style={{width:size.width*scale,height:size.height*scale}}>{near?<PdfViewer seek={seek} pdf={pdf} page={page} scale={scale} active={active} segments={segments} follow={follow} onSelect={onSelect} onLink={onLink}/>:<span>Page {page}</span>}</div>;
}
export default function PdfWorkspace({pdf,page,scale,layout,active,segments,follow,onSelect,onPage,navigation,targetTop,onLink,seek}:{pdf:PDFDocumentProxy;page:number;scale:number;layout:Layout;active?:Segment;segments:Segment[];follow:boolean;onSelect:(i:number)=>void;onPage:(n:number)=>void;navigation:number;targetTop:number;onLink:(dest:unknown)=>void;seek:number}){
 const root=useRef<HTMLDivElement>(null);const [sizes,setSizes]=useState<{width:number;height:number}[]>([]);const [error,setError]=useState('');
 useEffect(()=>{let live=true;setSizes([]);void Promise.all(Array.from({length:pdf.numPages},async(_,i)=>{const p=await pdf.getPage(i+1);const v=p.getViewport({scale:1});return {width:v.width,height:v.height};})).then(v=>{if(live)setSizes(v);}).catch(e=>{if(live)setError(String(e));});return()=>{live=false;};},[pdf]);
 const continuous=layout==='continuous'||layout==='continuous-facing';
 useEffect(()=>{const frame=root.current?.closest('.reader-scroll');if(!frame)return;let timer:ReturnType<typeof setTimeout>;const handle=()=>{if(follow)return;clearTimeout(timer);timer=setTimeout(()=>{const top=frame.getBoundingClientRect().top+30;let best=page,dist=Infinity;root.current?.querySelectorAll<HTMLElement>('[data-page]').forEach(el=>{const r=el.getBoundingClientRect();const d=r.top<=top&&r.bottom>top?0:r.bottom>top?Math.abs(r.top-top):Infinity;if(d<dist||(d===0&&Number(el.dataset.page)===page)){best=Number(el.dataset.page);dist=d;}});if(best!==page)onPage(best);},100);};frame.addEventListener('scroll',handle);return()=>{clearTimeout(timer);frame.removeEventListener('scroll',handle);};},[page,onPage,layout,follow]);
 // Only explicit page/section navigation may align a page at the top.
 // During narration the text layer owns the final passage position.
 useEffect(()=>{if(!sizes.length||follow)return;const frame=root.current?.closest('.reader-scroll');const el=root.current?.querySelector<HTMLElement>(`[data-page="${page}"]`);if(frame&&el){frame.scrollTo({left:Math.max(0,frame.scrollLeft+el.getBoundingClientRect().left-frame.getBoundingClientRect().left),top:frame.scrollTop+el.getBoundingClientRect().top-frame.getBoundingClientRect().top+targetTop*scale,behavior:'instant'});}},[navigation,layout,pdf,sizes,scale]);
 const lastSeek=useRef(seek);
 useEffect(()=>{const requested=seek>0&&lastSeek.current!==seek;lastSeek.current=seek;if((!follow&&!requested)||!active||!continuous)return;const el=root.current?.querySelector<HTMLElement>(`[data-page="${active.page}"]`);const frame=root.current?.closest('.reader-scroll');if(!el||!frame)return;const box=el.getBoundingClientRect(),viewport=frame.getBoundingClientRect();if(box.bottom<=viewport.top||box.top>=viewport.bottom)frame.scrollTo({top:frame.scrollTop+box.top-viewport.top,behavior:'instant'});},[active?.page,follow,continuous,seek,sizes]);
 if(error)return <p role="alert">{error}</p>;if(!sizes.length)return <p>Preparing PDF page layout…</p>;
 const pages=visiblePages(page,pdf.numPages,layout);
 return <div ref={root} className={`pdf-pages layout-${layout}`}>{pages.map(n=><LazyPage seek={seek} size={sizes[n-1]} key={n} pdf={pdf} page={n} scale={scale} active={active} segments={segments} follow={follow} onSelect={onSelect} onLink={onLink}/>)}</div>;
}
