// Check the ZIP central directory before passing a DOCX to the converter.
// Deliberately reject ZIP64, encrypted archives and unusually large expanded input.
export function validateDocxArchive(bytes:Uint8Array):void {
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let end=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){if(view.getUint32(i,true)===0x06054b50){end=i;break;}}
 if(end<0)throw new Error('The DOCX archive is incomplete or invalid.');
 const entries=view.getUint16(end+10,true),directorySize=view.getUint32(end+12,true);let pos=view.getUint32(end+16,true);
 if(entries>5000||entries===65535||pos===0xffffffff||pos+directorySize>end)throw new Error('This DOCX archive exceeds supported limits.');
 let total=0;let hasDocument=false;
 for(let i=0;i<entries;i++){
  if(pos+46>bytes.length||view.getUint32(pos,true)!==0x02014b50)throw new Error('Invalid DOCX archive directory.');
  const flags=view.getUint16(pos+8,true),size=view.getUint32(pos+24,true),nameLength=view.getUint16(pos+28,true),extra=view.getUint16(pos+30,true),comment=view.getUint16(pos+32,true);
  if(flags&1)throw new Error('Encrypted DOCX documents are not supported.');
  total+=size;if(total>80*1024*1024||size===0xffffffff)throw new Error('The expanded DOCX is too large (80 MB limit).');
  const next=pos+46+nameLength+extra+comment;if(next>end)throw new Error('Invalid DOCX archive entry.');
  if(new TextDecoder().decode(bytes.subarray(pos+46,pos+46+nameLength))==='word/document.xml')hasDocument=true;pos=next;
 }
 if(!hasDocument)throw new Error('This file is not a valid Word DOCX document.');
}
