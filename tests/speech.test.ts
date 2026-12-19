import { describe,it,expect,vi,beforeEach } from 'vitest';
const invoke=vi.hoisted(()=>vi.fn());
vi.mock('@tauri-apps/api/core',()=>({invoke,isTauri:()=>true}));
vi.mock('../src/lib/storage',()=>({desktop:true}));
import { Narrator } from '../src/lib/speech';
import { defaults } from '../src/lib/types';
import { segmentText } from '../src/lib/segments';
describe('narration cancellation',()=>{
 beforeEach(()=>{invoke.mockReset();});
 it('discards audio which arrives after stop',async()=>{let finish!:(s:string)=>void;invoke.mockReturnValue(new Promise<string>(r=>finish=r));const callbacks={status:vi.fn(),index:vi.fn(),error:vi.fn()};const narrator=new Narrator(callbacks);const pending=narrator.start(segmentText('First sentence.'),0,defaults);narrator.stop();finish(btoa('audio'));await pending;expect(callbacks.status.mock.calls.at(-1)?.[0]).toBe('idle');expect(callbacks.error).not.toHaveBeenCalled();});
 it('does not duplicate synthesis when resumed during loading',async()=>{let finish!:(s:string)=>void;invoke.mockReturnValue(new Promise<string>(r=>finish=r));const narrator=new Narrator({status:vi.fn(),index:vi.fn(),error:vi.fn()});const pending=narrator.start(segmentText('First sentence.'),0,defaults);narrator.pause();await narrator.resume();expect(invoke).toHaveBeenCalledTimes(1);narrator.stop();finish(btoa('audio'));await pending;});
});

describe('continuous audio preparation',()=>{
 let audios:any[];
 beforeEach(()=>{invoke.mockReset();audios=[];vi.stubGlobal('Audio',class{playbackRate=1;onended:any;onerror:any;constructor(public src:string){audios.push(this);}async play(){}pause(){}load(){}removeAttribute(){}});vi.stubGlobal('URL',{createObjectURL:vi.fn(()=> 'blob:test'),revokeObjectURL:vi.fn()});});
 it('prepares the next sentence during playback and reuses it without duplicate synthesis',async()=>{
  invoke.mockResolvedValue(btoa('audio'));const cb={status:vi.fn(),index:vi.fn(),error:vi.fn()};const n=new Narrator(cb);await n.start(segmentText('First wrapped\nline continues. Second sentence.'),0,defaults);await Promise.resolve();expect(invoke).toHaveBeenCalledTimes(2);expect(invoke.mock.calls[0][1].text).toBe('First wrapped line continues.');expect(invoke.mock.calls[1][1].text).toBe('Second sentence.');expect(audios).toHaveLength(1);audios[0].onended();await new Promise(r=>setTimeout(r,0));expect(audios).toHaveLength(2);expect(invoke).toHaveBeenCalledTimes(2);n.stop();expect(cb.error).not.toHaveBeenCalled();
 });
 it('does not play prefetched audio or request later sentences after Stop',async()=>{
  let next!:(s:string)=>void;invoke.mockResolvedValueOnce(btoa('one')).mockReturnValueOnce(new Promise<string>(r=>next=r));const cb={status:vi.fn(),index:vi.fn(),error:vi.fn()};const n=new Narrator(cb);await n.start(segmentText('First sentence. Second sentence. Third sentence.'),0,defaults);const ended=audios[0].onended;n.stop();next(btoa('two'));ended();await new Promise(r=>setTimeout(r,0));expect(audios).toHaveLength(1);expect(invoke).toHaveBeenCalledTimes(2);expect(cb.status.mock.calls.at(-1)?.[0]).toBe('idle');expect(cb.error).not.toHaveBeenCalled();
 });
 it('does not start lookahead while paused during initial loading',async()=>{
  let finish!:(s:string)=>void;invoke.mockReturnValueOnce(new Promise<string>(r=>finish=r)).mockResolvedValue(btoa('two'));const n=new Narrator({status:vi.fn(),index:vi.fn(),error:vi.fn()});const pending=n.start(segmentText('First sentence. Second sentence.'),0,defaults);n.pause();finish(btoa('one'));await pending;expect(invoke).toHaveBeenCalledTimes(1);await n.resume();expect(invoke).toHaveBeenCalledTimes(2);n.stop();
 });
});

describe('on-demand narration source',()=>{
 it('does not synthesize text arriving after Stop',async()=>{invoke.mockReset();let done!:(s:any)=>void;const source={get:vi.fn(()=>new Promise<any>(r=>done=r)),adjacent:vi.fn()};const cb={status:vi.fn(),index:vi.fn(),error:vi.fn()},n=new Narrator(cb);const pending=n.start([],1234,defaults,source);n.stop();done({...segmentText('Late page.')[0],id:1234});await pending;expect(invoke).not.toHaveBeenCalled();expect(cb.status.mock.calls.at(-1)?.[0]).toBe('idle');});
 it('advances between sparse page positions and reuses prefetched speech',async()=>{invoke.mockReset();invoke.mockResolvedValue(btoa('audio'));const audios:any[]=[];vi.stubGlobal('Audio',class{onended:any;onerror:any;constructor(){audios.push(this);}play=vi.fn(async()=>{});pause(){}load(){}removeAttribute(){}});vi.stubGlobal('URL',{createObjectURL:()=> 'blob:test',revokeObjectURL(){}});const a={...segmentText('First page.')[0],id:1234},b={...segmentText('Next page.')[0],id:20000000};const source={get:async(id:number)=>id===a.id?a:b,adjacent:async(id:number)=>id===a.id?b:undefined};const cb={status:vi.fn(),index:vi.fn(),error:vi.fn()},n=new Narrator(cb);await n.start([],a.id,defaults,source);await new Promise(r=>setTimeout(r,0));audios[0].onended();await new Promise(r=>setTimeout(r,0));expect(cb.index.mock.calls.map(c=>c[0])).toEqual([a.id,b.id]);expect(invoke).toHaveBeenCalledTimes(2);audios[1].onended();await new Promise(r=>setTimeout(r,0));expect(cb.status.mock.calls.at(-1)?.[0]).toBe('finished');n.stop();});
});
