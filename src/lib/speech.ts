import {narrationText} from './pdfText';
import { invoke } from '@tauri-apps/api/core';
import { desktop } from './storage';
import type { Preferences, Segment, Voice, NarrationSource } from './types';
type Status = 'idle'|'loading'|'playing'|'paused'|'finished';
interface Callbacks { status:(s:Status)=>void; index:(i:number)=>void; error:(message:string)=>void; }
export class Narrator {
 private generation=0;private sourceAbort=new AbortController();
 private audio:HTMLAudioElement|null=null;
 private utterance:SpeechSynthesisUtterance|null=null;
 private url:string|null=null;
 private cache=new Map<string,Uint8Array>();
 private cacheSize=0;
 private pending=new Map<string,Promise<Uint8Array>>();
 private segments:Segment[]=[];
 private source?:NarrationSource;private utteranceStarted=false;
 private settings!:Preferences;
 private index=0;
 private paused=false;
 private loading=false;
 constructor(private callbacks:Callbacks){}
 async voices():Promise<Voice[]> {
   if(desktop) return invoke<Voice[]>('list_voices');
   return (window.speechSynthesis?.getVoices()??[]).filter(v=>v.localService).map(v=>({id:v.voiceURI,name:v.name,language:v.lang}));
 }
 stop(){ this.generation++;this.sourceAbort.abort();this.sourceAbort=new AbortController(); this.paused=false; this.loading=false; this.release(); window.speechSynthesis?.cancel(); this.utterance=null; this.callbacks.status('idle'); }
 clearCache(){this.cache.clear();this.cacheSize=0;}
 private release(){ if(this.audio){this.audio.pause();this.audio.onended=null;this.audio.onerror=null;this.audio.removeAttribute('src');this.audio.load();this.audio=null;} if(this.url){URL.revokeObjectURL(this.url);this.url=null;} }
 pause(){this.paused=true; if(this.audio)this.audio.pause(); else window.speechSynthesis?.pause(); this.callbacks.status('paused');}
 async resume(){this.paused=false; if(this.loading){this.callbacks.status('loading');return;} if(this.audio){try{const token=this.generation;await this.audio.play();if(token===this.generation){this.callbacks.status('playing');this.prefetchNext(token);}}catch(e){this.fail(e);}}else if(this.utterance){if(this.utteranceStarted)window.speechSynthesis?.resume();else{this.utteranceStarted=true;window.speechSynthesis?.speak(this.utterance);}this.callbacks.status('playing');}else await this.start(this.segments,this.index,this.settings,this.source);}
 setSpeed(speed:number){if(this.settings)this.settings={...this.settings,speed}; if(this.audio)this.audio.playbackRate=speed;}
 async start(segments:Segment[],index:number,prefs:Preferences,source?:NarrationSource){ this.stop();this.source=source;this.segments=segments;this.index=index;this.settings={...prefs}; const token=this.generation; await this.playCurrent(token); }
 private fail(error:unknown){this.stop();this.callbacks.error(error instanceof Error?error.message:String(error));}
 private async synthesize(segment:Segment,p:Preferences):Promise<Uint8Array>{
   const key=JSON.stringify([p.provider,p.provider==='openai'?p.cloudVoice:p.voice,p.style,segment.text]);
   const cached=this.cache.get(key);if(cached)return cached;
   const pending=this.pending.get(key);if(pending)return pending;
   const request=(async()=>{
    const encoded=await invoke<string>('synthesize',{text:segment.text,provider:p.provider,voice:p.provider==='openai'?p.cloudVoice:p.voice,style:p.style});
    const data=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    while(this.cacheSize+data.length>24*1024*1024&&this.cache.size){const first=this.cache.keys().next().value!;this.cacheSize-=this.cache.get(first)!.length;this.cache.delete(first);}
    if(data.length<=24*1024*1024){this.cache.set(key,data);this.cacheSize+=data.length;}return data;
   })();
   this.pending.set(key,request);
   try{return await request;}finally{if(this.pending.get(key)===request)this.pending.delete(key);}
 }
 private async advance(token:number){
  if(token!==this.generation)return;
  if(!this.source){this.index++;return this.playCurrent(token);}
  this.loading=true;this.callbacks.status('loading');
  try{const next=await this.source.adjacent(this.index,1,this.sourceAbort.signal);if(token!==this.generation)return;this.loading=false;
   if(!next){this.release();this.callbacks.status('finished');return;}this.index=next.id;await this.playCurrent(token);
  }catch(e){if(token===this.generation)this.fail(e);}
 }
 private prefetchNext(token:number){
   if(this.source){const prefs={...this.settings};void this.source.adjacent(this.index,1,this.sourceAbort.signal).then(next=>{if(next&&token===this.generation&&!this.paused)return this.synthesize({...next,text:narrationText(next.text,prefs.repairSpacing!==false)},prefs);}).catch(()=>{});return;}
   const next=this.segments[this.index+1];if(token!==this.generation||!next)return;
   const prefs={...this.settings};
   // One segment ahead only. Its failure is handled if/when playback reaches it.
   void this.synthesize({...next,text:narrationText(next.text,prefs.repairSpacing!==false)},prefs).catch(()=>{});
 }
 private async playCurrent(token:number):Promise<void>{
   if(token!==this.generation)return;
   if(!this.source&&this.index>=this.segments.length){this.release();this.callbacks.status('finished');return;}
   let source:Segment|undefined;
   if(this.source){this.loading=true;this.callbacks.status('loading');try{source=await this.source.get(this.index,this.sourceAbort.signal);}catch(e){if(token===this.generation)this.fail(e);return;}if(token!==this.generation)return;this.loading=false;if(source)this.index=source.id;}
   else source=this.segments[this.index];
   if(!source){this.release();this.callbacks.status('finished');return;}const segment={...source,text:narrationText(source.text,this.settings.repairSpacing!==false)};
   this.callbacks.index(this.index);this.callbacks.status('loading');
   if(!desktop){
     if(this.settings.provider!=='windows'){this.fail(new Error('OpenAI voices are available in the desktop application.'));return;}
     if(!window.speechSynthesis){this.fail(new Error('This browser has no speech synthesis engine. Use the Windows application.'));return;}
     const voices=window.speechSynthesis.getVoices().filter(v=>v.localService);
     const voice=voices.find(v=>v.voiceURI===this.settings.voice)??voices[0];
     if(!voice){this.fail(new Error('No local browser voice is installed. Use the Windows desktop app or install a system voice.'));return;}
     const utterance=new SpeechSynthesisUtterance(segment.text);this.utterance=utterance;this.utteranceStarted=false;utterance.voice=voice;utterance.rate=this.settings.speed;
     utterance.onstart=()=>{if(token===this.generation)this.callbacks.status('playing');};
     utterance.onend=()=>{if(token===this.generation){this.utterance=null;void this.advance(token);}};
     utterance.onerror=e=>{if(token===this.generation&&e.error!=='canceled'&&e.error!=='interrupted')this.fail(new Error(`Speech error: ${e.error}`));};
     if(!this.paused){this.utteranceStarted=true;window.speechSynthesis.speak(utterance);}else this.callbacks.status('paused');return;
   }
   try {
     this.loading=true;const bytes=await this.synthesize(segment,{...this.settings}); if(token!==this.generation)return;this.loading=false;
     this.release();this.url=URL.createObjectURL(new Blob([bytes.slice().buffer as ArrayBuffer],{type:'audio/wav'}));
     const audio=new Audio(this.url);this.audio=audio;audio.playbackRate=this.settings.speed;
     audio.onended=()=>{if(token===this.generation){void this.advance(token);}};
     audio.onerror=()=>{if(token===this.generation)this.fail(new Error('The generated audio could not be played. Try another voice.'));};
     if(!this.paused){await audio.play();if(token===this.generation){this.callbacks.status('playing');this.prefetchNext(token);}}else this.callbacks.status('paused');
   }catch(error){if(token===this.generation)this.fail(error);}
 }
}
