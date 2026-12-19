import {describe,it,expect} from 'vitest';
import {pdfText,narrationText} from '../src/lib/pdfText';
import {researchContext} from '../src/lib/research';
const item=(str:string,x:number,y=100,width=str.length*6)=>({str,transform:[12,0,0,12,x,y],width,height:12});
describe('PDF narration text',()=>{
 it('joins glyph fragments and preserves geometric word gaps and range offsets',()=>{const result=pdfText([item('F',0),item('O',7),item('R',14),item('E',21),item('WORD',28),item('next',60)]);expect(result.text).toBe('FOREWORD next');expect(result.ranges[4]).toEqual({start:4,end:8});expect(result.ranges[5]).toEqual({start:9,end:13});});
 it('retains line and explicit word boundaries',()=>{expect(pdfText([item('Hello ',0),item('world',36),item('Next',0,80)]).text).toBe('Hello world\nNext');});
 it('repairs long spaced headings, preserves short initialisms and supports opt-out',()=>{expect(narrationText('F O R E W O R D')).toBe('foreword');expect(narrationText('A P I')).toBe('A P I');expect(narrationText('F O R E',false)).toBe('F O R E');expect(narrationText('ofﬁce ﬂow')).toBe('office flow');});
});
describe('research context',()=>{
 const data=[{id:0,text:'Cloud access policy.',page:1,start:0,end:20},{id:1,text:'Network segmentation.',page:2,start:0,end:21}];
 it('selects only current-page text or matching passages',()=>{expect(researchContext(data,2,'cloud','page').pages).toEqual([2]);expect(researchContext(data,2,'cloud','document').pages).toEqual([1]);expect(researchContext(data,2,'missing','document').text).toBe('');});
 it('bounds context size',()=>{const large=Array.from({length:50},(_,id)=>({...data[0],id,text:'cloud '.repeat(500)}));expect(researchContext(large,1,'cloud','document').text.length).toBeLessThanOrEqual(12000);});
});

describe('speech whitespace',()=>{
 it('removes visual line breaks before synthesis',()=>{expect(narrationText('A sentence\nthat continues\r\nwithout a period.')).toBe('A sentence that continues without a period.');});
 it('joins soft hyphen wraps and speaks compound components separately',()=>{expect(narrationText('inter\u00ad\nnational and zero-\ntrust')).toBe('international and zero trust');});
 it('marks heading/paragraph gaps independently of text offsets',()=>{const r=pdfText([item('Heading',0,150),item('Body',0,100),item('continues.',0,82)]);expect(r.paragraphBreaks).toEqual([7]);expect(r.text).toBe('Heading\nBody\ncontinues.');});
});
