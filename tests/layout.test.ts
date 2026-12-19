import {describe,it,expect} from 'vitest';
import {visiblePages} from '../src/components/PdfWorkspace';
describe('PDF page spreads',()=>{
 it('keeps the cover alone and pairs subsequent pages consistently',()=>{expect(visiblePages(1,5,'facing')).toEqual([1]);expect(visiblePages(3,5,'facing')).toEqual([2,3]);expect(visiblePages(4,4,'facing')).toEqual([4]);});
 it('includes every page in continuous layouts',()=>{expect(visiblePages(3,5,'continuous')).toEqual([1,2,3,4,5]);expect(visiblePages(3,5,'continuous-facing')).toEqual([1,2,3,4,5]);expect(visiblePages(3,5,'single')).toEqual([3]);});
});
