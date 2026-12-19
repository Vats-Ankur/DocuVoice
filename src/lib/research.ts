import type {Segment} from './types';
export type AnswerMode='document'|'broader';
export const answerModes:Record<AnswerMode,string>={document:'Document only',broader:'Broader explanation'};
export function answerParts(answer:string,pages:number[]){
 const allowed=new Set(pages),pattern=/\[(?:Page|p\.)\s*(\d+)(?:,\s*passage\s*\d+)?\]/gi;
 const parts:{text:string;page?:number}[]=[];let at=0;
 for(const match of answer.matchAll(pattern)){
  if(match.index>at)parts.push({text:answer.slice(at,match.index)});
  const page=Number(match[1]);parts.push({text:match[0],...(allowed.has(page)?{page}:{})});at=match.index+match[0].length;
 }
 if(at<answer.length)parts.push({text:answer.slice(at)});
 return parts;
}
export function researchContext(segments:Segment[],page:number,question:string,scope:'page'|'document'){
 const terms=[...new Set(question.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)??[])];
 const candidates=scope==='page'?segments.filter(s=>s.page===page):segments.map(s=>({s,score:terms.reduce((n,t)=>n+(s.text.toLowerCase().includes(t)?1:0),0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.s.id-b.s.id).slice(0,30).map(x=>x.s).sort((a,b)=>a.id-b.id);
 let text='';const pages=new Set<number>();let included=0;
 for(const s of candidates){const line=`[Page ${s.page}, passage ${s.id+1}] ${s.text}\n`;if(text.length+line.length>12000)break;text+=line;pages.add(s.page);included++;}
 return {text,pages:[...pages],included,truncated:included<candidates.length};
}
