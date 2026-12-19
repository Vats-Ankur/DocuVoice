import {describe,it,expect,vi,beforeEach} from 'vitest';
const invoke=vi.hoisted(()=>vi.fn());vi.mock('@tauri-apps/api/core',()=>({invoke,isTauri:()=>true}));
import {saveFile,loadFile} from '../src/lib/storage';
const CHUNK=1024*1024;
describe('bounded desktop file transfers',()=>{
 beforeEach(()=>{invoke.mockReset();});
 it('saves over 30 MB without an array of every file byte in IPC',async()=>{const bytes=new Uint8Array(31*CHUNK+9);bytes.set(new TextEncoder().encode('%PDF-'));let offset=0;invoke.mockImplementation(async(command,args)=>{if(command==='begin_import'){expect(args.size).toBe(bytes.length);return 'token';}if(command==='append_import'){expect(args.offset).toBe(offset);const decoded=atob(args.data);expect(decoded.length).toBeLessThanOrEqual(CHUNK);offset+=decoded.length;return;}if(command==='finish_import'){expect(offset).toBe(bytes.length);return 'file';}throw Error(command);});expect(await saveFile(bytes,'pdf')).toBe('file');expect(invoke).toHaveBeenCalledTimes(34);});
 it('cleans up a partial import if a write fails',async()=>{invoke.mockImplementation(async(command)=>{if(command==='begin_import')return 'token';if(command==='append_import')throw Error('Disk full');});await expect(saveFile(new Uint8Array(9*CHUNK),'pdf')).rejects.toThrow('Disk full');expect(invoke.mock.calls.at(-1)).toEqual(['abort_import',{token:'token'}]);});
 it('reassembles and validates file chunks on reopen',async()=>{const size=9*CHUNK+7;invoke.mockImplementation(async(command,args)=>{expect(command).toBe('read_file_chunk');expect(args.length).toBeLessThanOrEqual(CHUNK);return btoa(String.fromCharCode(args.offset/CHUNK).repeat(args.length));});const bytes=await loadFile('file',size);expect(bytes.length).toBe(size);expect(bytes[8*CHUNK]).toBe(8);expect(bytes.at(-1)).toBe(9);invoke.mockResolvedValue(btoa('short'));await expect(loadFile('file',size)).rejects.toThrow('incomplete');});
 it('keeps the existing smaller DOCX/TXT limit and rejects oversized PDFs',async()=>{await expect(saveFile(new Uint8Array(31*CHUNK),'txt')).rejects.toThrow('size');await expect(loadFile('file',257*CHUNK)).rejects.toThrow('size');expect(invoke).not.toHaveBeenCalled();});
});
