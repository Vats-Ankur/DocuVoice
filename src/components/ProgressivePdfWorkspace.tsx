import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {Segment} from '../lib/types';
import type {ProgressivePdf} from '../lib/progressivePdf';
import {spreadStart,type Layout} from './PdfWorkspace';
import PdfViewer from './PdfViewer';
interface Props {session:ProgressivePdf;page:number;scale:number;layout:Layout;active?:Segment;follow:boolean;onSelect:(id:number)=>void;onPage:(page:number)=>void;navigation:number;targetTop:number;onLink:(dest:unknown)=>void;seek:number}
function Page({session,page,scale,active,follow,onSelect,onLink,seek}:Omit<Props,'layout'|'onPage'|'navigation'|'targetTop'>){
 const [ready,setReady]=useState(false),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{let live=true;setReady(false);setError('');void session.ensurePage(page).then(()=>{if(live)setReady(true);}).catch(e=>{if(live)setError(String(e));});return()=>{live=false;};},[session,page,retry]);
 return <>{error?<p role="alert">{error} <button onClick={()=>setRetry(n=>n+1)}>Retry page</button></p>:!ready?<p className="muted">Preparing page {page}…</p>:<PdfViewer pdf={session.pdf} page={page} scale={scale} active={active} segments={session.pageSegments(page)} follow={follow} onSelect={onSelect} onLink={onLink} seek={seek}/>}</>;
}
export default function ProgressivePdfWorkspace(props:Props){
 const {session,page,scale,layout,active,follow,onPage,navigation,targetTop,seek}=props;
 const root=useRef<HTMLDivElement>(null),lastSeek=useRef(seek);
 const [viewport,setViewport]=useState({top:0,height:900,width:900});
 const continuous=layout==='continuous'||layout==='continuous-facing',facing=layout==='facing'||layout==='continuous-facing';
 const base=session.sizes.get(1)??session.sizes.get(page)??{width:612,height:792};
 const size=(n:number)=>session.sizes.get(n)??base;
 const groups:number[][]=continuous?Array.from({length:facing?Math.ceil((session.pdf.numPages+1)/2):session.pdf.numPages},(_,i)=>facing?(i===0?[1]:[i*2,i*2+1].filter(n=>n<=session.pdf.numPages)):[i+1]):[facing?(spreadStart(page)===1?[1]:[spreadStart(page),spreadStart(page)+1].filter(n=>n<=session.pdf.numPages)):[page]];
 let top=0;const rows=groups.map(pages=>{const height=Math.max(...pages.map(n=>size(n).height))*scale,width=pages.reduce((sum,n)=>sum+size(n).width*scale,0)+(pages.length-1)*24;const row={pages,top,height,width};top+=height+28;return row;});
 const rowAt=(p:number)=>continuous?(facing?(p===1?0:Math.floor(p/2)):p-1):0;
 const findRow=(y:number)=>{let lo=0,hi=rows.length-1;while(lo<hi){const mid=Math.floor((lo+hi)/2);if(rows[mid].top+rows[mid].height+28<=y)lo=mid+1;else hi=mid;}return lo;};
 const from=continuous?findRow(Math.max(0,viewport.top-600)):0,to=continuous?findRow(viewport.top+viewport.height+600):0;
 useEffect(()=>{session.pinPages(groups.slice(from,to+1).flat());return()=>session.pinPages([]);},[session,from,to,layout,page]);
 const width=Math.max(viewport.width,...rows.slice(from,to+1).map(r=>r.width));
 const readViewport=(syncPage=false)=>{const node=root.current,frame=node?.closest('.reader-scroll');if(!node||!frame)return;const a=node.getBoundingClientRect(),b=frame.getBoundingClientRect();setViewport(old=>{const next={top:b.top-a.top,height:frame.clientHeight,width:Math.max(1,frame.clientWidth-40)};return Math.abs(old.top-next.top)<.5&&old.height===next.height&&old.width===next.width?old:next;});if(syncPage&&!follow&&continuous){const row=rows[findRow(b.top-a.top+30)];const selected=row.pages.includes(page)?page:row.pages[0];if(selected!==page)onPage(selected);}};
 useEffect(()=>{const frame=root.current?.closest('.reader-scroll');if(!frame)return;const scroll=()=>readViewport(true);frame.addEventListener('scroll',scroll,{passive:true});const observer=new ResizeObserver(()=>readViewport());observer.observe(frame);readViewport();return()=>{frame.removeEventListener('scroll',scroll);observer.disconnect();};},[session,layout,scale,page,follow,onPage,top]);
 const previous=useRef<{rows:typeof rows;scale:number;layout:Layout}|undefined>(undefined);
 useLayoutEffect(()=>{const prior=previous.current;previous.current={rows,scale,layout};if(!prior||prior.scale!==scale||prior.layout!==layout)return;const old=prior.rows.findIndex(r=>r.top+r.height+28>viewport.top);if(old<0||!rows[old])return;const delta=rows[old].top-prior.rows[old].top;const frame=root.current?.closest('.reader-scroll');if(frame&&Math.abs(delta)>.5)frame.scrollTop+=delta;},[top,scale,layout]);
 const reveal=(p:number,section=0)=>{const node=root.current,frame=node?.closest('.reader-scroll'),row=rows[rowAt(p)];if(!node||!frame||!row)return;const x=row.pages[0]===p?0:size(row.pages[0]).width*scale+24;frame.scrollTo({top:frame.scrollTop+node.getBoundingClientRect().top-frame.getBoundingClientRect().top+row.top+section*scale,left:Math.max(0,(width-row.width)/2+x),behavior:'instant'});};
 useEffect(()=>{if(!follow)reveal(page,targetTop);},[session,navigation,layout,scale]);
 useEffect(()=>{const requested=seek>0&&seek!==lastSeek.current;lastSeek.current=seek;if((!follow&&!requested)||!active)return;const row=rows[rowAt(active.page)];if(row&&(row.top+row.height<=viewport.top||row.top>=viewport.top+viewport.height))reveal(active.page);},[active?.page,follow,seek,layout]);
 return <div ref={root} className="progressive-pages" style={{position:'relative',height:Math.max(1,top-28),width,minWidth:'100%'}}>{rows.slice(from,to+1).map(row=><div key={row.pages[0]} style={{position:'absolute',top:row.top,left:Math.max(0,(width-row.width)/2),display:'flex',gap:24,height:row.height}}>{row.pages.map(n=><div className="page-slot" data-page={n} key={n} style={{width:size(n).width*scale,height:size(n).height*scale,flexShrink:0}}><Page {...props} page={n}/></div>)}</div>)}</div>;
}
