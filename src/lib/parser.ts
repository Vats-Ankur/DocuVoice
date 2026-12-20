import {marginPage,detectPdfMargins,bodySegments,mapReadingPositions,type MarginPage} from './pdfMargins';
import DOMPurify from 'dompurify';
import mammoth from 'mammoth';
import { marked } from 'marked';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { segmentText,mapLegacySegments } from './segments';
import { validateDocxArchive } from './archive';
import type { Kind, ParsedDocument, Segment } from './types';
import {ProgressivePdf} from './progressivePdf';
import {fileLimit,fileLimitMessage,LEGACY_FILE_SIZE} from './fileLimits';
export {MAX_FILE_SIZE} from './fileLimits';
export function kindOf(name: string): Kind {
 const ext = name.split('.').pop()?.toLowerCase();
 if (ext === 'md' || ext === 'markdown') return 'md';
 if (ext !== 'pdf' && ext !== 'docx' && ext !== 'txt') throw new Error('Choose a PDF, DOCX, Markdown, or TXT file. Legacy .doc files require conversion: open in Word or LibreOffice and Save As .docx, then import. Fonts cannot repair missing PDF character mappings; scanned pages require OCR.');
 return ext;
}
export function safeHtml(html: string): string {
 return DOMPurify.sanitize(html, { ALLOWED_TAGS: ['p','h1','h2','h3','h4','h5','h6','strong','em','b','i','u','ol','ul','li','table','thead','tbody','tr','td','th','br','blockquote','sup','sub','pre','code','hr','del','s'], ALLOWED_ATTR: [], KEEP_CONTENT: true });
}
export function htmlSegments(raw: string): { html: string; segments: Segment[]; legacyIndexMap:number[] } {
 const root = document.createElement('div'); root.innerHTML = safeHtml(raw);
 const segments: Segment[] = [];const legacyIndexMap:number[]=[];
 const BLOCKS='p,h1,h2,h3,h4,h5,h6,li,td,th,blockquote,pre';
 // Loose text beside a nested block (a list item that also holds a sub-list) gets its
 // own paragraph, so it is narrated and highlighted like any other block.
 for (const parent of Array.from(root.querySelectorAll('li,td,th,blockquote')).filter(el => el.querySelector(BLOCKS))) {
   let run: Node[] = [];
   const flush = () => { if (run.some(n => n.textContent?.trim())) { const p = document.createElement('p'); run[0].parentNode!.insertBefore(p, run[0]); p.append(...run); } run = []; };
   for (const child of Array.from(parent.childNodes)) { if (child instanceof Element && (child.matches(BLOCKS+',ul,ol,table') )) flush(); else run.push(child); }
   flush();
 }
 // Work at the leaf block level so a sentence can span bold/italic text nodes.
 const blocks = Array.from(root.querySelectorAll(BLOCKS)).filter(el => !el.querySelector(BLOCKS));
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
// Markdown is rendered to HTML and then passes through the same allow-list sanitiser as
// DOCX, so raw HTML, scripts, links and images inside a .md file never reach the page.
export function markdownHtml(source: string): string {
 const text = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/^---\n[\s\S]*?\n(?:---|\.\.\.)\n/, '');
 const root = document.createElement('template');
 root.innerHTML = safeHtml(marked.parse(text, { async: false, gfm: true, breaks: false }) as string);
 // A single newline inside a Markdown paragraph is a soft wrap, not a line break.
 const walker = document.createTreeWalker(root.content, NodeFilter.SHOW_TEXT); let node: Node | null;
 while ((node = walker.nextNode())) { const t = node as Text; if (!t.parentElement?.closest('pre')) t.data = t.data.replace(/\s*\n\s*/g, ' '); }
 return root.innerHTML;
}
export async function parseDocument(bytes: Uint8Array, kind: Kind,options:{page?:number;skipReferences?:boolean}={}): Promise<ParsedDocument> {
 if (bytes.byteLength > fileLimit(kind)) throw new Error(fileLimitMessage(kind));
 if (kind === 'txt' || kind === 'md') {
   let text: string;
   if (bytes[0] === 255 && bytes[1] === 254) text = new TextDecoder('utf-16le').decode(bytes);
   else if (bytes[0] === 254 && bytes[1] === 255) text = new TextDecoder('utf-16be').decode(bytes);
   else text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
   if (kind === 'md') return { ...htmlSegments(markdownHtml(text)), pages: 1, warnings: ['Markdown is shown as a formatted reading view. Images and embedded HTML are omitted.'] };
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
 const excluded=detectPdfMargins(pages,{skipReferences:options.skipReferences});
 pages.forEach((data,i)=>segments.push(...bodySegments(data,excluded[i],i+1,segments.length)));
 const priorIndexMap=mapReadingPositions(previous,segments),legacyIndexMap=oldLegacy.map(i=>priorIndexMap[i]??0);
 // Positions saved by 0.3.3 and earlier were counted against the older, narrower filter.
 const older:Segment[]=[];const olderExcluded=detectPdfMargins(pages,{legacy:true});
 pages.forEach((data,i)=>older.push(...bodySegments(data,olderExcluded[i],i+1,older.length)));
 const marginIndexMap=mapReadingPositions(older,segments);
 return { pdf, pages: pdf.numPages, segments,legacyIndexMap,priorIndexMap,marginIndexMap, warnings: [ ...(empty ? [`${empty} page(s) have no extractable text. Scanned pages need OCR, which is not included.`] : []), 'PDF narration skips page numbers, running headers and footers'+(options.skipReferences===false?'':', and reference lists')+'. Check columns, tables, formulas, and footnotes before long playback.' ] };
 } catch (error) { await pdf.loadingTask.destroy(); throw error; }
}
