import {describe,it,expect} from 'vitest';
import {answerParts} from '../src/lib/research';
describe('assistant references',()=>{
 it('links only pages actually supplied in the request context',()=>{expect(answerParts('Read [Page 2, passage 7], then [Page 99].',[2])).toEqual([{text:'Read '},{text:'[Page 2, passage 7]',page:2},{text:', then '},{text:'[Page 99]'},{text:'.'}]);});
 it('supports simple citations and preserves all other answer text',()=>{const text='<script>untrusted</script> [p. 3] [Page 1]';const parts=answerParts(text,[3,1]);expect(parts.map(p=>p.text).join('')).toBe(text);expect(parts.filter(p=>p.page).map(p=>p.page)).toEqual([3,1]);});
});
