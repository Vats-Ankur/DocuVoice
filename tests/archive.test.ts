import { describe,it,expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateDocxArchive } from '../src/lib/archive';
describe('DOCX input limits',()=>{
 it('accepts the sample Word document',()=>{expect(()=>validateDocxArchive(new Uint8Array(readFileSync('samples/Sample_document.docx')))).not.toThrow();});
 it('rejects a truncated archive',()=>{expect(()=>validateDocxArchive(new Uint8Array([80,75,3,4]))).toThrow('incomplete');});
 it('rejects an oversized declared uncompressed entry',()=>{const bytes=new Uint8Array(readFileSync('samples/Sample_document.docx'));const view=new DataView(bytes.buffer);for(let i=0;i<bytes.length-46;i++){if(view.getUint32(i,true)===0x02014b50){view.setUint32(i+24,100*1024*1024,true);break;}}expect(()=>validateDocxArchive(bytes)).toThrow('too large');});
});
