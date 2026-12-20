import type {Kind} from './types';
export const MAX_FILE_SIZE=256*1024*1024;
export const LEGACY_FILE_SIZE=30*1024*1024;
export const fileLimit=(kind:Kind)=>kind==='pdf'?MAX_FILE_SIZE:LEGACY_FILE_SIZE;
export const fileLimitMessage=(kind:Kind)=>kind==='pdf'?'Choose a PDF up to 256 MB.':'Choose a DOCX, Markdown or TXT file up to 30 MB.';
