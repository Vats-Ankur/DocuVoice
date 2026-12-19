import { invoke, isTauri } from '@tauri-apps/api/core';
import {fileLimit,MAX_FILE_SIZE} from './fileLimits';
import { defaults, type LibraryItem, type Preferences, type Kind } from './types';
export const desktop = isTauri();
const prefix = 'docuvoice:';
let dbPromise: Promise<IDBDatabase> | undefined;
function database() {
 return dbPromise ??= new Promise<IDBDatabase>((resolve,reject) => {
   const r = indexedDB.open('docuvoice-files', 1);
   r.onupgradeneeded=()=>r.result.createObjectStore('files');
   r.onsuccess=()=>resolve(r.result); r.onerror=()=>reject(r.error);
 });
}
async function blobTransaction(mode: IDBTransactionMode, action:(s: IDBObjectStore)=>IDBRequest) {
 const db=await database();
 return new Promise<any>((resolve,reject)=>{ const tx=db.transaction('files',mode); const request=action(tx.objectStore('files')); let value:any;
 request.onsuccess=()=>{value=request.result;}; tx.oncomplete=()=>resolve(value); tx.onerror=()=>reject(tx.error); tx.onabort=()=>reject(tx.error); });
}
async function get<T>(key: string, fallback:T):Promise<T> {
 const json = desktop ? await invoke<string|null>('storage_get',{key}) : localStorage.getItem(prefix+key);
 if (!json) return fallback;
 try { return JSON.parse(json) as T; } catch { return fallback; }
}
async function set(key:string,value:unknown) {
 const json=JSON.stringify(value);
 if (desktop) await invoke('storage_set',{key,value:json}); else localStorage.setItem(prefix+key,json);
}
export const getLibrary = () => get<LibraryItem[]>('library',[]);
export const setLibrary = (items:LibraryItem[]) => set('library',items);
export const getPreferences = async () => ({...defaults,...await get<Partial<Preferences>>('preferences',{})});
export const setPreferences = (prefs:Preferences) => set('preferences',prefs);
const TRANSFER_THRESHOLD=8*1024*1024,CHUNK=1024*1024;
function encode(bytes:Uint8Array){let binary='';for(let n=0;n<bytes.length;n+=32768)binary+=String.fromCharCode(...bytes.subarray(n,n+32768));return btoa(binary);}
export async function saveFile(bytes:Uint8Array,kind:Kind):Promise<string> {
 if(!bytes.length||bytes.length>fileLimit(kind))throw new Error('Document exceeds the allowed file size.');
 if (desktop){
  if(bytes.length<=TRANSFER_THRESHOLD)return invoke<string>('store_file',{bytes:Array.from(bytes),kind});
  const token=await invoke<string>('begin_import',{kind,size:bytes.length});
  try{for(let offset=0;offset<bytes.length;offset+=CHUNK)await invoke('append_import',{token,offset,data:encode(bytes.subarray(offset,offset+CHUNK))});return await invoke<string>('finish_import',{token});}
  catch(e){await invoke('abort_import',{token}).catch(()=>{});throw e;}
 }
 const hash=await crypto.subtle.digest('SHA-256',bytes as Uint8Array<ArrayBuffer>);
 const id=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
 await blobTransaction('readwrite',s=>s.put(bytes,id)); return id;
}
export async function loadFile(id:string,size?:number):Promise<Uint8Array> {
 if (desktop){
  if(size===undefined||size<=TRANSFER_THRESHOLD)return new Uint8Array(await invoke<number[]>('read_file',{id}));
  if(!Number.isSafeInteger(size)||size>MAX_FILE_SIZE)throw new Error('Invalid stored file size. Import the document again.');
  const bytes=new Uint8Array(size);for(let offset=0;offset<size;offset+=CHUNK){const length=Math.min(CHUNK,size-offset),encoded=await invoke<string>('read_file_chunk',{id,offset,length});if(encoded.length>Math.ceil(CHUNK/3)*4)throw new Error('Invalid stored file chunk.');const binary=atob(encoded);if(binary.length!==length)throw new Error('Stored file is incomplete. Import it again.');for(let n=0;n<length;n++)bytes[offset+n]=binary.charCodeAt(n);}return bytes;
 }
 const data=await blobTransaction('readonly',s=>s.get(id));
 if (!data) throw new Error('The stored file is missing. Import the original document again.'); return new Uint8Array(data);
}
export async function deleteFile(id:string) { if(desktop) await invoke('delete_file',{id}); else await blobTransaction('readwrite',s=>s.delete(id)); }
