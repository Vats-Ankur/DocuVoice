import {useEffect,useRef,useState} from 'react';
import {invoke} from '@tauri-apps/api/core';
import type {Segment} from '../lib/types';
import {desktop} from '../lib/storage';
import {answerModes,answerParts,researchContext,type AnswerMode} from '../lib/research';
export default function ResearchAssistant({segments,page,onClose,onPage,partial=false}:{partial?:boolean;segments:Segment[];page:number;onClose:()=>void;onPage:(n:number)=>void}){
 const [models,setModels]=useState<string[]>([]),[model,setModel]=useState(''),[question,setQuestion]=useState('Explain the main ideas on this page with examples.'),[scope,setScope]=useState<'page'|'document'>('page'),[mode,setMode]=useState<AnswerMode>('document'),[answer,setAnswer]=useState(''),[answerMode,setAnswerMode]=useState<AnswerMode>('document'),[error,setError]=useState(''),[busy,setBusy]=useState(false),[sources,setSources]=useState<number[]>([]),[connected,setConnected]=useState(false);
 const close=useRef<HTMLButtonElement>(null),answerElement=useRef<HTMLDivElement>(null),alive=useRef(true);
 useEffect(()=>{alive.current=true;close.current?.focus();return()=>{alive.current=false;};},[]);
 useEffect(()=>{if(answer)answerElement.current?.scrollIntoView({block:'nearest'});},[answer]);
 const context=researchContext(segments,page,question,scope);
 async function connect(){setError('');setBusy(true);try{const names=await invoke<string[]>('ollama_models');if(!alive.current)return;setModels(names);setModel(current=>names.includes(current)?current:(names[0]??''));setConnected(true);if(!names.length)setError('No local models found. Download a model in Ollama, then connect again.');}catch(e){if(alive.current)setError(String(e));}finally{if(alive.current)setBusy(false);}}
 async function ask(){setError('');setBusy(true);setAnswer('');setSources(context.pages);setAnswerMode(mode);try{const text=await invoke<string>('ollama_ask',{model,question,context:context.text,answerMode:mode});if(alive.current)setAnswer(text);}catch(e){if(alive.current)setError(String(e));}finally{if(alive.current)setBusy(false);}}
 return <section className="modal assistant-panel" role="region" aria-label="Local reading assistant" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();onClose();}}}>
 <div className="modal-title assistant-title"><h2>Ask about your reading</h2><button ref={close} className="secondary" aria-label="Close reading assistant" onClick={onClose}>Close</button></div>
 <p className="muted">Use a model installed in Ollama on this computer. Choose where the answer should draw its information from. No live web research.</p>
 <details><summary>First-time setup</summary><p className="hint">Install Ollama and download a local text model. Disable Ollama cloud features (OLLAMA_NO_CLOUD=1) and restart Ollama. This app connects only to 127.0.0.1:11434. Cloud models are excluded. See the included setup guide.</p></details>
 <button className="secondary" disabled={!desktop||busy} onClick={()=>void connect()}>{connected?'Refresh models':'Connect to Ollama'}</button>{!desktop&&<p>Available in the Windows desktop app.</p>}
 <label>Local model<select aria-label="Local model" value={model} disabled={busy} onChange={e=>setModel(e.target.value)}><option value="">Select a model</option>{models.map(m=><option key={m}>{m}</option>)}</select></label>
 <label>Answer source<select aria-label="Answer source" value={mode} disabled={busy} onChange={e=>setMode(e.target.value as AnswerMode)}><option value="document">Document only</option><option value="broader">Broader explanation — document + model knowledge</option></select></label>
 <p className="hint">{mode==='document'?'Use only the supplied document passages. If the answer is missing, the assistant should say so.':'Explain naturally with examples and background knowledge. Document evidence and additional explanation are labeled separately.'}</p>
 {partial&&<p className="hint">Large PDF: only currently cached pages can be used as document context. Visit a page to prepare it before asking about it.</p>}
 <label>Document context<select aria-label="Document context" value={scope} disabled={busy} onChange={e=>setScope(e.target.value as 'page'|'document')}><option value="page">Current page / reading view</option><option value="document">Matching passages across document</option></select></label>
 <label>Question<textarea aria-label="Research question" rows={3} maxLength={2000} value={question} disabled={busy} onChange={e=>setQuestion(e.target.value)}/></label>
 <div className="button-row">{['Summarize this page.','Explain the technical terms with examples.','Suggest questions and topics for further research.'].map(q=><button className="text-button" key={q} disabled={busy} onClick={()=>setQuestion(q)}>{q}</button>)}</div>
 <details><summary>Preview document text sent to Ollama ({context.included} passages)</summary><pre className="speech-preview">{context.text||'No matching text. Try page scope or different search words.'}</pre>{context.truncated&&<p>Context shortened to fit the request limit.</p>}</details>
 {mode==='document'&&!context.included&&<p className="hint">No readable passages for a document-only answer. Change the context or search words.</p>}
 <button className="primary full" disabled={!desktop||busy||!model||!question.trim()||(mode==='document'&&!context.included)} onClick={()=>void ask()}>{busy?'Working locally…':'Ask Ollama'}</button>
 {error&&<p role="alert">{error}</p>}{answer&&<div ref={answerElement}>
 <p className="fine-print">{answerModes[answerMode]} · Check the supporting passages; model answers can be wrong.</p>
 <div className="assistant-answer" aria-live="polite">{answerParts(answer,sources).map((part,i)=>part.page===undefined?<span key={i}>{part.text}</span>:<button className="citation-button" key={i} onClick={()=>onPage(part.page!)}>{part.text}</button>)}</div>
 <p className="fine-print">Pages supplied as context (not independently verified citations):</p><div className="assistant-sources">{sources.map(n=><button key={n} onClick={()=>onPage(n)}>Page {n}</button>)}</div>
 <p className="hint" role="status">Reading page {page}. This panel stays open when you follow a reference.</p>
 </div>}
 <p className="fine-print">Each question is independent. No shell commands, browser access, or document changes. Requests time out after 120 seconds. Close or press Escape in this panel to dismiss it. An in-flight request may continue until its timeout. Chat is not saved.</p>
 </section>;
}
