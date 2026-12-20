import { useState } from 'react';
// The licence texts are a static file built into the app, so this works offline.
export default function AboutLicences() {
 const [text,setText]=useState('');
 const load=(open:boolean)=>{if(open&&!text)fetch('./licenses/THIRD_PARTY_LICENSES.txt').then(r=>r.ok?r.text():Promise.reject(new Error(String(r.status)))).then(setText).catch(()=>setText('The licence file could not be loaded. See THIRD_PARTY_NOTICES.md in the source repository.'));};
 return <details className="about-licences" onToggle={e=>load((e.currentTarget as HTMLDetailsElement).open)}><summary>About and licences</summary>
  <p className="fine-print"><strong>DocuVoice 0.3.4</strong> · Copyright 2026 Ankur Vats and the DocuVoice contributors. Free and open-source software under the Apache License 2.0, provided "as is", without warranty of any kind. "DocuVoice" and its logo identify the original project.</p>
  <p className="fine-print">DocuVoice includes open-source components by other authors. Their licences:</p>
  <pre className="licence-text" tabIndex={0} aria-label="Third-party licences">{text||'Loading…'}</pre>
 </details>;
}
