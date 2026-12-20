export type Kind = 'txt' | 'md' | 'docx' | 'pdf';
export interface Segment { id: number; text: string; page: number; start: number; end: number; }
export interface NarrationSource { get:(id:number,signal?:AbortSignal)=>Promise<Segment|undefined>; adjacent:(id:number,direction?:number,signal?:AbortSignal)=>Promise<Segment|undefined>; }
export interface ParsedDocument { progressive?:import('./progressivePdf').ProgressivePdf; legacyIndexMap?:number[]; priorIndexMap?:number[]; marginIndexMap?:number[]; segments: Segment[]; html?: string; pdf?: import('pdfjs-dist').PDFDocumentProxy; pages: number; warnings: string[]; }
export interface Bookmark { index: number; label: string; created: number; }
export interface LibraryItem { readingPage?:number; pageCount?:number; narrationVersion?:number; id: string; name: string; kind: Kind; size: number; opened: number; index: number; total: number; bookmarks: Bookmark[]; }
export type Provider = 'windows' | 'openai' | 'piper';
export interface Preferences { theme: 'light' | 'dark'; provider: Provider; voice: string; cloudVoice: string; style: string; speed: number; fontSize: number; autoScroll: boolean; repairSpacing: boolean; skipReferences?: boolean; sidebarWidth:number; ribbonCollapsed?:boolean; wallpaper?:string; }
export interface Voice { id: string; name: string; language: string; }
export const defaults: Preferences = { theme: 'light', provider: 'windows', voice: '', cloudVoice: 'marin', style: 'calm', speed: 1, fontSize: 19, autoScroll: true, repairSpacing: true, sidebarWidth:265 };
