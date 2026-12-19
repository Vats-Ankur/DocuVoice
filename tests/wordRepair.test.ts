import {describe,it,expect} from 'vitest';
import {narrationText,pdfText} from '../src/lib/pdfText';
import {segmentText} from '../src/lib/segments';
describe('English narration word repair',()=>{
 it.each(["DEFENDER’S TIP","D E F E N D E R ’ S  T I P","D E F E N D E R ' S T I P","D E F E N D E R ' S   T I P"])("speaks the possessive heading as words: %s",text=>{expect(narrationText(text)).toBe("defender's tip");});
 it('recognizes other uppercase and spaced headings without spelling short words',()=>{expect(narrationText('S A F E T Y  T I P')).toBe('safety tip');expect(narrationText('THE DEFINITIVE GUIDE TO TESTING')).toBe('the definitive guide to testing');});
 it.each(['activ-\nity','activ-\r\nity','activ-\n\nity','activ‐\nity'])('joins recognized wrap %s',text=>{expect(narrationText(text)).toBe('activity');});
 it('uses a word boundary for real compounds on one line or across a wrap',()=>{expect(narrationText('fact-check, fact-\ncheck, zero-trust, state-of-the-art.')).toBe('fact check, fact check, zero trust, state of the art.');});
 it('preserves ambiguous re-sign and never removes an inline hyphen to guess a word',()=>{expect(narrationText('re-\nsign and re-sign; activ-ity')).toBe('re sign and re sign; activ ity');});
 it('preserves technical initialisms, intentional letter lists, numbers and unknown words',()=>{expect(narrationText('API PDF CPU USB A P I D N S; Q Z X V; -42; 10-20; foobaz-\nquux.')).toBe('API PDF CPU USB A P I D N S; Q Z X V; -42; 10-20; foobaz quux.');});
 it('allows users to turn off lexical and compound repair',()=>{expect(narrationText('DEFENDER’S TIP: activ-\nity, fact-check, T I P.',false)).toBe('DEFENDER’S TIP: activ-ity, fact-check, T I P.');});
 it('keeps paragraph boundaries and the displayed document offsets intact',()=>{
  const item=(str:string,y:number)=>({str,transform:[12,0,0,12,0,y],width:200,height:12});
  const source=pdfText([item('Detect their activ-',100),item('ity with a fact-check.',82)]);
  const segments=segmentText(source.text,1,0,source.paragraphBreaks,false);
  expect(segments).toHaveLength(1);expect(segments[0].text).toBe(source.text);
  expect(source.text).toBe('Detect their activ-\nity with a fact-check.');
  expect(narrationText(segments[0].text)).toBe('Detect their activity with a fact check.');
  expect(segments[0].end).toBe(source.text.length);expect(source.text.slice(source.ranges[1].start,source.ranges[1].end)).toBe('ity with a fact-check.');
 });
});
