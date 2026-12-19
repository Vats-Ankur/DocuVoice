import React, { Component, useEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './theme-pro.css';
declare global { interface Window { __docuvoiceReady?:boolean; __docuvoiceFail?:(message:string)=>void; } }
class StartupBoundary extends Component<{children:ReactNode},{error:string}> {
 state={error:''};
 static getDerivedStateFromError(error:unknown){return {error:String(error)};}
 render(){return this.state.error?<section style={{padding:40,userSelect:'text'}}><h1>DocuVoice encountered an interface error</h1><pre style={{whiteSpace:'pre-wrap'}}>{this.state.error}</pre><p>Please share this message when reporting the problem.</p></section>:this.props.children;}
}
function Ready({children}:{children:ReactNode}){
 useEffect(()=>{window.__docuvoiceReady=true;document.getElementById('startup')?.remove();},[]);
 return children;
}
// Catch module initialization failures before mounting React. The plain HTML
// startup panel remains visible even if this module cannot be parsed or loaded.
void import('./App').then(({default:App})=>{
 createRoot(document.getElementById('root')!).render(<React.StrictMode><StartupBoundary><Ready><App/></Ready></StartupBoundary></React.StrictMode>);
}).catch(error=>window.__docuvoiceFail?.(error instanceof Error?error.stack||error.message:String(error)));
