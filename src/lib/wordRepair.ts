import lexicon from '../data/english-words.json';

// Speech-only transformations: never change the document or highlight offsets.
const words = new Set(lexicon.words.split(' '));
const initialisms = new Set((lexicon.initialisms + ' api pdf cpu gpu usb url html css sql xml http https tcp udp ip dns ssh tls ssl vpn iam mfa sso aws sdk cli gui uuid ocr llm tts id us uk eu un ai').split(' '));
const shortWords = new Set('an as at be by do go he if in is it me my no of on or so to up we'.split(' '));
const ambiguousCompounds = new Set('re-sign re-cover re-create re-form re-count re-mark re-sort'.split(' '));
function known(word:string):boolean {
 const lower=word.toLowerCase().replace(/’/g,"'");
 return words.has(lower) || (lower.endsWith("'s") && words.has(lower.slice(0,-2)));
}
function splitSpelledRun(run:string):string {
 const compact=run.replace(/[ \t]/g,'').replace(/’/g,"'");
 const lower=compact.toLowerCase();
 // Keep intentionally spelled initialisms, unknown names and very long runs.
 if(initialisms.has(lower)||compact.length>64)return run;
 if(known(compact))return compact;
 // Some PDFs put the same space between every glyph, including between words.
 // Prefer the fewest recognized words, with a small penalty for short words.
 const best:({score:number;parts:string[]}|undefined)[]=Array(compact.length+1);
 best[compact.length]={score:0,parts:[]};
 for(let start=compact.length-1;start>=0;start--){
  for(let end=start+2;end<=Math.min(compact.length,start+30);end++){
   const word=compact.slice(start,end),key=word.toLowerCase(),tail=best[end];
   if(!tail||initialisms.has(key)||!known(word)||(word.length===2&&!shortWords.has(key)))continue;
   const score=tail.score+1+(word.length===2?0.5:0);
   if(!best[start]||score<best[start]!.score)best[start]={score,parts:[word,...tail.parts]};
  }
 }
 return best[0]?.parts.join(' ')??run;
}
export function repairEnglishWords(text:string):string {
 let result=text.replace(/([A-Za-z]+)[-\u2010][ \t]*(?:\n[ \t]*)+([A-Za-z]+)/g,(_match,left:string,right:string)=>{
  const joined=left+right,compound=(left+'-'+right).toLowerCase();
  // A hard hyphen is removable only at a real wrap and with lexical evidence.
  // Known hyphenated/ambiguous compounds take precedence over a joined form.
  return known(joined)&&!words.has(compound)&&!ambiguousCompounds.has(compound)?joined:left+'-'+right;
 });
 result=result.replace(/(?<=[A-Za-z])[ \t]*['’][ \t]*(?=[A-Za-z])/g,"'");
 result=result.replace(/(?<![\p{L}\p{N}])(?:[A-Za-z](?:'[A-Za-z])?[ \t]+){2,}[A-Za-z](?:'[A-Za-z])?(?![\p{L}\p{N}])/gu,run=>
  // A wider gap is useful word-boundary evidence; don't merge across it.
  run.split(/([ \t]{2,})/).map(part=>/^[ \t]+$/.test(part)?part:splitSpelledRun(part)).join(''));
 result=result.replace(/(?<![\p{L}\p{N}])[A-Z]{2,}(?:'[A-Z]+)?(?![\p{L}\p{N}])/gu,word=>
  known(word)&&!initialisms.has(word.toLowerCase())?word.toLowerCase():word);
 // Spoken compound words get a word boundary, not a letter-by-letter hyphen.
 return result.replace(/(?<=\p{L})[-\u2010\u2011](?=\p{L})/gu,' ');
}
