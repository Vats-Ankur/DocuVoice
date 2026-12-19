import type {PDFDocumentProxy} from 'pdfjs-dist/legacy/build/pdf.mjs';
export async function resolvePdfDestination(pdf:PDFDocumentProxy,destination:unknown){
 const d=typeof destination==='string'?await pdf.getDestination(destination):destination;
 if(!Array.isArray(d)||d.length<2)throw Error('This entry has no supported internal PDF destination.');
 const index=typeof d[0]==='number'?d[0]:await pdf.getPageIndex(d[0]);
 if(!Number.isInteger(index)||index<0||index>=pdf.numPages)throw Error('PDF destination page is out of range.');
 const page=await pdf.getPage(index+1),viewport=page.getViewport({scale:1});
 let x:number|undefined,y:number|undefined;const type=d[1]?.name;
 if(type==='XYZ'){x=d[2];y=d[3];}else if(type==='FitH'||type==='FitBH'){y=d[2];}else if(type==='FitR'){x=d[2];y=d[5];}
 const top=typeof y==='number'&&Number.isFinite(y)?viewport.convertToViewportPoint(typeof x==='number'?x:page.view[0],y)[1]:0;
 return {page:index+1,top:Math.max(0,Math.min(viewport.height,top))};
}
