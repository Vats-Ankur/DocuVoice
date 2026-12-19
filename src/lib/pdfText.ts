import {repairEnglishWords} from './wordRepair';
// Shared canonical text offsets for narration and the PDF.js text layer.
export interface PdfTextItem {str:string;transform:number[];width:number;height:number;hasEOL?:boolean;dir?:string;}
export function pdfText(items:unknown[]){
 let text='';const paragraphBreaks:number[]=[];const ranges:{start:number;end:number}[]=[];let previous:PdfTextItem|undefined;let previousNonEmpty:PdfTextItem|undefined;
 for(const raw of items){if(!raw||typeof raw!=='object'||!('str' in raw))continue;const item=raw as PdfTextItem;
  if(previous){let separator='';
   const size=Math.max(1,Math.abs(previous.height),Math.abs(item.height));
   const horizontal=previous.dir!=='ttb'&&item.dir!=='ttb'&&Math.abs(previous.transform[1])<0.01&&Math.abs(item.transform[1])<0.01;
   const sameLine=horizontal&&Math.abs(previous.transform[5]-item.transform[5])<size*.25;
   const gap=item.transform[4]-(previous.transform[4]+previous.width);
   if(previous.hasEOL||!sameLine)separator='\n';
   else if(!/\s$/.test(previous.str)&&!/^\s/.test(item.str)){
    // A PDF can split a word into glyph items. Only add a word boundary for
    // a significant geometric gap; preserve explicit spaces from the file.
    separator=gap>size*.18||gap < -size*.5?' ':'';
   }
   // Widely separated lines and font-size changes usually mark paragraphs/headings.
   // Record boundaries separately: canonical text and glyph offsets remain unchanged.
   const anchor=previousNonEmpty;const blockSize=Math.max(1,anchor?.height??0,item.height);
   if(separator==='\n'&&horizontal&&anchor&&item.str.trim()&&
      (Math.abs(anchor.transform[5]-item.transform[5])>blockSize*2.1||
       Math.max(anchor.height,item.height)>Math.max(1,Math.min(anchor.height,item.height))*1.35))paragraphBreaks.push(text.length);
   text+=separator;
  }
  const start=text.length;text+=item.str;ranges.push({start,end:text.length});previous=item;if(item.str.trim())previousNonEmpty=item;
 }
 return {text,ranges,paragraphBreaks};
}
export function narrationText(text:string,repair=true){
 const ligatures:Record<string,string>={'ﬀ':'ff','ﬁ':'fi','ﬂ':'fl','ﬃ':'ffi','ﬄ':'ffl','ﬅ':'st','ﬆ':'st'};
 let result=text.replace(/[ﬀ-ﬆ]/g,c=>ligatures[c]??c)
  .replace(/\u00ad[ \t]*(?:\r\n|[\r\n])[ \t]*/g,'').replace(/\u00ad/g,'').replace(/\r\n|\r/g,'\n');
 // Resolve wraps while the line-boundary evidence is still available.
 if(repair)result=repairEnglishWords(result);
 return result.replace(/([\p{L}\p{N}])[-\u2010\u2011][ \t]*\n[ \t]*(?=[\p{L}\p{N}])/gu,repair?'$1 ':'$1-').replace(/\s+/g,' ').trim();
}
