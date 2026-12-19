import type { Segment } from './types';
// Keep this view the same length as the source so highlighting offsets do not move.
export function sentenceView(text:string,hardBreaks:number[]=[],preserveBlankLines=true){
 const hard=new Set(hardBreaks);
 const lines=text.replace(/\r\n|\r/g,s=>' '.repeat(s.length-1)+'\n');
 const list=/^\s*(?:[-*•]\s+|\d+[.)]\s+)/;
 return lines.replace(/([^\n]*)\n/g,(whole,line,index)=>{
  const from=index+whole.length,end=lines.indexOf('\n',from),next=lines.slice(from,end<0?lines.length:end);
  return (preserveBlankLines&&(!line.trim()||!next.trim()))||list.test(line)||list.test(next)||hard.has(from-1)?whole:line+' ';
 });
}
export function segmentText(text:string,page=1,offset=0,hardBreaks:number[]=[],preserveBlankLines=true):Segment[]{return splitSentences(text,sentenceView(text,hardBreaks,preserveBlankLines),page,offset);}
export function legacySegmentText(text:string):Segment[]{return splitSentences(text,text,1,0);}
export function mapLegacySegments(text:string,parts:Segment[]):number[]{
 let at=0;return legacySegmentText(text).map(old=>{while(at<parts.length-1&&parts[at].end<=old.start)at++;return parts[at]?.id??0;});
}
function splitSentences(text:string,view:string,page:number,offset:number):Segment[]{
 const engine = new Intl.Segmenter(undefined, { granularity: 'sentence' });
 const result: Segment[] = [];
 for (const part of engine.segment(view)) {
   const original=text.slice(part.index,part.index+part.segment.length);
   const leading = original.length - original.trimStart().length;
   const trimmed = original.trim();
   if (!trimmed) continue;
   // Bound synthesis requests, including documents without sentence punctuation.
   let consumed = 0;
   while (consumed < trimmed.length) {
     let length = Math.min(1800, trimmed.length - consumed);
     if (consumed + length < trimmed.length) {
       const space = trimmed.lastIndexOf(' ', consumed + length);
       if (space > consumed + 900) length = space - consumed;
     }
     const chunk = trimmed.slice(consumed, consumed + length);
     if (chunk.trim()) result.push({ id: offset + result.length, text: chunk.trim(), page, start: part.index + leading + consumed, end: part.index + leading + consumed + chunk.trimEnd().length });
     consumed += length;
     while (trimmed[consumed] === ' ') consumed++;
   }
 }
 return result;
}
export function clampIndex(index: number, total: number): number { return Math.max(0, Math.min(Number.isFinite(index) ? Math.floor(index) : 0, Math.max(0, total - 1))); }
