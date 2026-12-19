import { describe,it,expect } from 'vitest';
import { segmentText,clampIndex,mapLegacySegments } from '../src/lib/segments';
describe('document anchors',()=>{
 it('preserves original character offsets with whitespace',()=>{const text='  First sentence.\nNext sentence!  ';const parts=segmentText(text,3,8);expect(parts).toHaveLength(2);for(const p of parts)expect(text.slice(p.start,p.end)).toBe(p.text);expect(parts[0].id).toBe(8);expect(parts[1].page).toBe(3);});
 it('bounds long unpunctuated narration requests',()=>{const text=('longword ').repeat(1000);const parts=segmentText(text);expect(parts.length).toBeGreaterThan(1);expect(parts.every(p=>p.text.length<=1800)).toBe(true);for(const p of parts)expect(text.slice(p.start,p.end)).toBe(p.text);});
 it('handles empty and out-of-range saved positions',()=>{expect(segmentText(' \n ')).toEqual([]);expect(clampIndex(-2,10)).toBe(0);expect(clampIndex(100,4)).toBe(3);expect(clampIndex(NaN,1)).toBe(0);expect(clampIndex(3,0)).toBe(0);});
 it('keeps Unicode text intact',()=>{const text='Hello 🌍. नमस्ते दुनिया।';const parts=segmentText(text);expect(parts.map(p=>p.text).join(' ')).toBe(text);});
});

describe('wrapped prose',()=>{
 it('treats visual line wraps as spaces while retaining source offsets',()=>{const text='A sentence that wraps\nacross several printed\nlines without a period. Another sentence.';const parts=segmentText(text);expect(parts).toHaveLength(2);expect(parts[0].text).toBe('A sentence that wraps\nacross several printed\nlines without a period.');for(const p of parts)expect(text.slice(p.start,p.end)).toBe(p.text);});
 it('preserves paragraph and list boundaries',()=>{const parts=segmentText('A short heading\n\nA paragraph that wraps\nwithout a full stop\n\n• First item\n• Second item');expect(parts.map(p=>p.text)).toEqual(['A short heading','A paragraph that wraps\nwithout a full stop','• First item','• Second item']);});
 it('preserves explicit PDF block boundaries but ignores empty EOL items',()=>{const text='Heading\nWrapped line\n\ncontinues here.';const parts=segmentText(text,1,0,[7],false);expect(parts.map(p=>p.text)).toEqual(['Heading','Wrapped line\n\ncontinues here.']);});
 it('handles Windows newlines without shifting source anchors',()=>{const text='The reader continues\r\nthrough a line wrap. Next sentence.';const parts=segmentText(text);expect(parts).toHaveLength(2);for(const p of parts)expect(text.slice(p.start,p.end)).toBe(p.text);});
});

it('maps old line-based progress and bookmarks to the new sentence',()=>{const text='First line\ncontinues here. Next sentence.';const parts=segmentText(text);expect(mapLegacySegments(text,parts)).toEqual([0,0,1]);});
