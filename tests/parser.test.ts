import { describe,it,expect } from 'vitest';
import { htmlSegments,safeHtml,kindOf } from '../src/lib/parser';
describe('safe reading view',()=>{
 it('removes active content and remote resource requests',()=>{const cleaned=safeHtml('<p onclick="alert(1)">Read <a href="javascript:alert(1)">this</a>.</p><script>alert(1)</script><img src="https://example.com/track"><iframe src="https://example.com"></iframe>');expect(cleaned).toBe('<p>Read this.</p>');});
 it('maps a sentence across inline formatting without duplicating text',()=>{const parsed=htmlSegments('<p>A <strong>bold</strong> idea. Next sentence.</p>');expect(parsed.segments.map(s=>s.text)).toEqual(['A bold idea.','Next sentence.']);const div=document.createElement('div');div.innerHTML=parsed.html;expect(div.textContent).toBe('A bold idea. Next sentence.');expect(Array.from(div.querySelectorAll('[data-segment="0"]')).map(el=>el.textContent).join('')).toBe('A bold idea.');});
 it('does not double-narrate nested list paragraphs',()=>{const parsed=htmlSegments('<ul><li><p>First item.</p></li><li>Second item.</li></ul>');expect(parsed.segments).toHaveLength(2);});
 it('rejects unsupported file types',()=>{expect(()=>kindOf('legacy.doc')).toThrow();expect(kindOf('PAPER.PDF')).toBe('pdf');});
});
