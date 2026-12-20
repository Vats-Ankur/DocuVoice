//! Bounded transfers between the WebView and the local document store.
use std::{collections::HashMap, fs::{self,File,OpenOptions}, io::{Read,Seek,SeekFrom,Write}, path::PathBuf, sync::atomic::{AtomicU64,Ordering}};
use base64::Engine;
use sha2::{Digest,Sha256};
use tauri::State;
use crate::{AppState,err,valid_id};
const CHUNK:usize=1024*1024;
const PDF_LIMIT:u64=256*1024*1024;
const OTHER_LIMIT:u64=30*1024*1024;
pub(crate) type Imports=HashMap<String,Upload>;
pub(crate) struct Upload {file:Option<File>,path:PathBuf,kind:String,size:u64,written:u64,hash:Sha256}
impl Drop for Upload {fn drop(&mut self){drop(self.file.take());let _=fs::remove_file(&self.path);}}
fn valid_size(kind:&str,size:u64)->bool {size>0&&match kind {"pdf"=>size<=PDF_LIMIT,"docx"|"txt"|"md"=>size<=OTHER_LIMIT,_=>false}}
fn valid_header(kind:&str,bytes:&[u8])->bool {match kind {"pdf"=>bytes.starts_with(b"%PDF-"),"docx"=>bytes.starts_with(b"PK"),"txt"|"md"=>true,_=>false}}
#[tauri::command]
pub(crate) fn begin_import(kind:String,size:u64,state:State<AppState>)->Result<String,String>{
 if !valid_size(&kind,size){return Err("PDF files must be at most 256 MB; DOCX, Markdown and TXT files at most 30 MB.".into());}
 let mut imports=state.imports.lock().map_err(err)?;if imports.len()>=2{return Err("Another file import is in progress.".into());}
 static SEQUENCE:AtomicU64=AtomicU64::new(0);
 let token=format!("{:x}",Sha256::digest(format!("{:?}-{}-{}",std::time::SystemTime::now(),std::process::id(),SEQUENCE.fetch_add(1,Ordering::Relaxed))));
 let path=state.files.join(format!("import-{token}.part"));let file=OpenOptions::new().create_new(true).write(true).open(&path).map_err(err)?;
 imports.insert(token.clone(),Upload{file:Some(file),path,kind,size,written:0,hash:Sha256::new()});Ok(token)
}
#[tauri::command]
pub(crate) fn append_import(token:String,offset:u64,data:String,state:State<AppState>)->Result<(),String>{
 if data.len()>CHUNK.div_ceil(3)*4{return Err("Import chunk is too large.".into());}
 let bytes=base64::engine::general_purpose::STANDARD.decode(data).map_err(err)?;
 let mut imports=state.imports.lock().map_err(err)?;let upload=imports.get_mut(&token).ok_or("Import session has expired.")?;
 if bytes.is_empty()||bytes.len()>CHUNK||offset!=upload.written||bytes.len() as u64>upload.size-upload.written{return Err("Invalid import chunk or offset.".into());}
 if offset==0&&!valid_header(&upload.kind,&bytes){return Err("File type does not match its contents.".into());}
 upload.file.as_mut().ok_or("Import is closed.")?.write_all(&bytes).map_err(err)?;upload.hash.update(&bytes);upload.written+=bytes.len() as u64;Ok(())
}
#[tauri::command]
pub(crate) fn finish_import(token:String,state:State<AppState>)->Result<String,String>{
 let mut upload=state.imports.lock().map_err(err)?.remove(&token).ok_or("Import session has expired.")?;
 if upload.written!=upload.size{return Err("Import is incomplete. Please try again.".into());}
 if let Some(file)=upload.file.take(){file.sync_all().map_err(err)?;drop(file);}
 let id=format!("{:x}",upload.hash.clone().finalize());let path=state.files.join(&id);
 if !path.exists(){fs::rename(&upload.path,path).map_err(err)?;}Ok(id)
}
#[tauri::command]
pub(crate) fn abort_import(token:String,state:State<AppState>)->Result<(),String>{state.imports.lock().map_err(err)?.remove(&token);Ok(())}
#[tauri::command]
pub(crate) fn read_file_chunk(id:String,offset:u64,length:usize,state:State<AppState>)->Result<String,String>{
 if !valid_id(&id)||length==0||length>CHUNK{return Err("Invalid document or chunk size.".into());}
 let mut file=File::open(state.files.join(id)).map_err(|_|"Stored document not found. Import it again.")?;let size=file.metadata().map_err(err)?.len();
 if size>PDF_LIMIT||offset>size||length as u64>size-offset{return Err("Invalid stored document size or offset.".into());}
 file.seek(SeekFrom::Start(offset)).map_err(err)?;let mut bytes=vec![0;length];file.read_exact(&mut bytes).map_err(err)?;Ok(base64::engine::general_purpose::STANDARD.encode(bytes))
}
#[cfg(test)]
mod tests {use super::*;#[test]fn limits_are_per_format(){assert!(valid_size("pdf",PDF_LIMIT));assert!(!valid_size("pdf",PDF_LIMIT+1));assert!(!valid_size("txt",OTHER_LIMIT+1));assert!(!valid_size("exe",20));assert!(valid_size("md",20));assert!(valid_header("md",b"# Title"));assert!(!valid_size("pdf",0));}#[test]fn checks_file_signature(){assert!(valid_header("pdf",b"%PDF-1.7"));assert!(!valid_header("pdf",b"PKxxx"));}}
