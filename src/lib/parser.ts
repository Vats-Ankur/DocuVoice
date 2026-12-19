import {marginPage,detectPdfMargins,bodySegments,mapReadingPositions,type MarginPage} from './pdfMargins';
import DOMPurify from 'dompurify';
import mammoth from 'mammoth';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { segmentText,mapLegacySegments } from './segments';
import { validateDocxArchive } from './archive';
import type { Kind, ParsedDocument, Segment } from './types';
import {ProgressivePdf} from './progressivePdf';
import {fileLimit,fileLimitMessage,LEGACY_FILE_SIZE} from './fileLimits';
export {MAX_FILE_SIZE} from './fileLimits';
export function kindOf(name: string): Kind {
 const ext = name.split('.').pop()?.toLowerCase();
 if (ext !== 'pdf' && ext !== 'docx' && ext !== 'txt') throw new Error('Choose a PDF, DOCX, or TXT file. Legacy .doc files require conversion: open in Word or LibreOffice and Save As .docx, then import. Fonts cannot repair missing PDF character mappings; scanned pages require OCR.');
 return ext;
}
export function safeHtml(html: string): string {
 return DOMPurify.sanitize(html, { ALLOWED_TAGS: ['p','h1','h2','h3','h4','h5','h6','strong','em','b','i','u','ol','ul','li','table','thead','tbody','tr','td','th','br','blockquote','sup','sub'], ALLOWED_ATTR: [], KEEP_CONTENT: true });
}
export function htmlSegments(raw: string): { html: string; segments: Segment[]; legacyIndexMap:number[] } {
 const root = document.createElement('div'); root.innerHTML = safeHtml(raw);
 const segments: Segment[] = [];const legacyIndexMap:number[]=[];
 // Work at the leaf block level so a sentence can span bold/italic text nodes.
 const blocks = Array.from(root.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,td,th,blockquote')).filter(el => !el.querySelector('p,h1,h2,h3,h4,h5,h6,li,td,th,blockquote'));
 if (!blocks.length) { const p = document.createElement('p'); p.textContent = root.textContent; root.replaceChildren(p); blocks.push(p); }
 for (const block of blocks) {
   for (const br of block.querySelectorAll('br')) br.replaceWith(document.createTextNode('\n'));
   const text = block.textContent || '';
   const parts = segmentText(text, 1, segments.length);legacyIndexMap.push(...mapLegacySegments(text,parts)); segments.push(...parts);
   const nodes: { node: Text; start: number; end: number }[] = [];
   const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT); let node: Node | null; let pos = 0;
   while ((node = walker.nextNode())) { const n = node as Text; nodes.push({node:n,start:pos,end:pos+n.length}); pos += n.length; }
   for (const entry of nodes) {
     const frag = document.createDocumentFragment(); let at = 0;
     for (const part of parts) {
       const a = Math.max(entry.start, part.start) - entry.start;
       const b = Math.min(entry.end, part.end) - entry.start;
       if (b <= a) continue;
       if (a > at) frag.append(entry.node.data.slice(at,a));
       const span = document.createElement('span'); span.dataset.segment = String(part.id); span.textContent = entry.node.data.slice(a,b); frag.append(span); at = b;
     }
     frag.append(entry.node.data.slice(at)); entry.node.replaceWith(frag);
   }
 }
 return { html: root.innerHTML, segments,legacyIndexMap };
}
export async function parseDocument(bytes: Uint8Array, kind: Kind,options:{page?:number}={}): Promise<ParsedDocument> {
 if (bytes.byteLength > fileLimit(kind)) throw new Error(fileLimitMessage(kind));
 if (kind === 'txt') {
   let text: string;
   if (bytes[0] === 255 && bytes[1] === 254) text = new TextDecoder('utf-16le').decode(bytes);
   else if (bytes[0] === 254 && bytes[1] === 255) text = new TextDecoder('utf-16be').decode(bytes);
   else text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
   const root = document.createElement('div');
   for (const block of text.replace(/\r\n/g,'\n').split(/\n\s*\n/)) { const p=document.createElement('p'); p.textContent=block; root.append(p); }
   return { ...htmlSegments(root.innerHTML), pages: 1, warnings: [] };
 }
 if (kind === 'docx') {
   validateDocxArchive(bytes);
   const converted = await mammoth.convertToHtml({ arrayBuffer: bytes.slice().buffer as ArrayBuffer }, { convertImage: mammoth.images.imgElement(() => Promise.resolve({src:''})) });
   return { ...htmlSegments(converted.value), pages: 1, warnings: ['DOCX is shown as a reflowed reading view. Images and exact Word pagination are omitted.'] };
 }
 const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
 pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
 const pdf = await pdfjs.getDocument({ data: bytes.slice(), enableXfa: false, useSystemFonts: true, cMapUrl:'/pdfjs/cmaps/', cMapPacked:true, standardFontDataUrl:'/pdfjs/standard_fonts/', wasmUrl:'/pdfjs/wasm/' }).promise;
 if(pdf.numPages>500||bytes.byteLength>LEGACY_FILE_SIZE){
  const progressive=new ProgressivePdf(pdf);
  try{await progressive.ensurePage(Math.max(1,Math.min(pdf.numPages,options.page??1)));return {pdf,progressive,pages:pdf.numPages,segments:progressive.segments,warnings:['Large PDF: text is prepared in the background. Search and document questions use currently cached pages. Scanned pages still require OCR.']};}
  catch(e){progressive.dispose();await pdf.loadingTask.destroy();throw e;}
 }
 const segments: Segment[] = [];const previous:Segment[]=[];const oldLegacy:number[]=[];const pages:MarginPage[]=[]; let empty = 0;
 try {
 for (let page = 1; page <= pdf.numPages; page++) {
   const pdfPage=await pdf.getPage(page);const content = await pdfPage.getTextContent();
   const data=marginPage(content.items,pdfPage.view,pdfPage.rotate);pages.push(data);
   const {text,paragraphBreaks} = data;
   if (!text.trim()) empty++;
   const parts=segmentText(text,page,previous.length,paragraphBreaks,false);oldLegacy.push(...mapLegacySegments(text,parts));previous.push(...parts);
 }
 const excluded=detectPdfMargins(pages);
 pages.forEach((data,i)=>segments.push(...bodySegments(data,excluded[i],i+1,segments.length)));
 const priorIndexMap=mapReadingPositions(previous,segments),legacyIndexMap=oldLegacy.map(i=>priorIndexMap[i]??0);
 return { pdf, pages: pdf.numPages, segments,legacyIndexMap,priorIndexMap, warnings: [ ...(empty ? [`${empty} page(s) have no extractable text. Scanned pages need OCR, which is not included.`] : []), 'PDF narration skips detected page numbers and repeated margin text. Check columns, tables, formulas, and footnotes before long playback.' ] };
 } catch (error) { await pdf.loadingTask.destroy(); throw error; }
}
