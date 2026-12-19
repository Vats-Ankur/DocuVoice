import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1'],{stdio:'ignore'});let browser;
try{
 for(let i=0;i<60;i++){try{await fetch('http://127.0.0.1:1420');break;}catch{await new Promise(r=>setTimeout(r,250));}}
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const saved={},files={};window.requests=[];window.audios=[];window.isTauri=true;
  window.__TAURI_INTERNALS__={invoke:async(cmd,args)=>{
   if(cmd==='storage_get')return saved[args.key]??null;
   if(cmd==='storage_set'){saved[args.key]=args.value;return;}
   if(cmd==='store_file'){files.fixture=args.bytes;return 'fixture';}
   if(cmd==='read_file')return files.fixture;
   if(cmd==='list_voices')return [{id:'test',name:'Test voice',language:'en-US'}];
   if(cmd==='synthesize'){window.requests.push({cmd,...args});return btoa('test audio');}
   if(cmd==='ollama_models')return ['test-local:latest'];
   if(cmd==='ollama_ask'){window.requests.push({cmd,...args});return args.answerMode==='document'?'Document evidence [Page 2, passage 4]. Unknown [Page 99].':'From the document\nActivity evidence [Page 2].\n\nAdditional explanation\nA general example.';}
   throw new Error('Unexpected command '+cmd);
  }};
  window.Audio=class{constructor(){window.audios.push(this);}play(){return Promise.resolve();}pause(){}load(){}removeAttribute(){}};
 });
 await page.goto('http://127.0.0.1:1420');
 const parsed=await page.evaluate(async()=>{const {parseDocument}=await import('/src/lib/parser.ts'),{narrationText}=await import('/src/lib/pdfText.ts');const d=await parseDocument(new Uint8Array(await (await fetch('/samples/Word_repair.pdf')).arrayBuffer()),'pdf');const values=d.segments.map(s=>({raw:s.text,speech:narrationText(s.text)}));await d.pdf.loadingTask.destroy();return values;});
 assert.equal(parsed[0].speech,"defender's tip");assert.equal(parsed[1].speech,'It can be hard to detect their activity when requests appear legitimate.');assert.equal(parsed[2].speech,'Use a fact check before trusting a claim.');
 await page.getByLabel('Import document',{exact:true}).setInputFiles('samples/Word_repair.pdf');await page.locator('.pdf-content canvas').first().waitFor();
 await page.getByRole('button',{name:'Play narration',exact:true}).click();await page.waitForFunction(()=>window.requests.filter(r=>r.cmd==='synthesize').length===2);
 assert.equal(await page.evaluate(()=>window.requests[0].text),"defender's tip");assert.equal(await page.evaluate(()=>window.requests[1].text),parsed[1].speech);
 await page.evaluate(()=>window.audios[0].onended());await page.waitForFunction(()=>window.audios.length===2);assert(await page.locator('.pdf-highlights>div').count()>=2);
 await page.getByRole('button',{name:'Stop narration',exact:true}).click();
 await page.getByRole('button',{name:'Ask about document',exact:true}).click();const panel=page.getByRole('region',{name:'Local reading assistant'});await panel.waitFor();
 await panel.getByRole('button',{name:'Connect to Ollama',exact:true}).click();await page.getByLabel('Document context',{exact:true}).selectOption('document');await page.getByLabel('Research question').fill('Explain activity');
 assert.equal(await page.getByLabel('Answer source').inputValue(),'document');await panel.getByRole('button',{name:'Ask Ollama',exact:true}).click();await panel.locator('.assistant-answer').waitFor();
 assert.equal(await page.evaluate(()=>window.requests.filter(r=>r.cmd==='ollama_ask').at(-1).answerMode),'document');
 assert.equal(await panel.getByRole('button',{name:'[Page 99]',exact:true}).count(),0);
 await panel.getByRole('button',{name:'[Page 2, passage 4]',exact:true}).click();await page.waitForFunction(()=>document.querySelector('[aria-label="Page number"]').value==='2');assert(await panel.isVisible());assert.match(await panel.locator('.assistant-answer').innerText(),/Document evidence/);await page.locator('[data-page="2"] canvas').waitFor();
 await panel.getByRole('button',{name:'Page 2',exact:true}).click();assert(await panel.isVisible());
 await page.getByLabel('Answer source').selectOption('broader');await panel.getByRole('button',{name:'Ask Ollama',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.assistant-answer')?.textContent.includes('Additional explanation'));
 assert.equal(await page.evaluate(()=>window.requests.filter(r=>r.cmd==='ollama_ask').at(-1).answerMode),'broader');
 const metrics=[];for(const [width,height] of [[1920,1080],[1366,768],[1024,768],[900,650],[640,600]]){
  await page.setViewportSize({width,height});await panel.getByRole('button',{name:'Page 2',exact:true}).click();await page.waitForTimeout(120);
  const r=await page.locator('.reader-scroll').boundingBox(),p=await panel.boundingBox(),close=await page.getByRole('button',{name:'Close reading assistant'}).boundingBox();
  assert(r.height>100&&r.width>250,`reader too small at ${width}`);assert(p.x>=0&&p.x+p.width<=width+1&&p.y+p.height<=height+1,`panel clipped at ${width}`);assert(close.y>=p.y&&close.y+close.height<=height,`close clipped at ${width}`);
  assert(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1),`panel horizontal overflow at ${width}`);
  assert(r.x+r.width<=p.x+1||r.y+r.height<=p.y+1,`reader covered at ${width}`);metrics.push({width,height,reader:r,panel:p});
  await page.screenshot({path:`qa/word-repair-assistant-${width}.png`});
 }
 await page.getByRole('button',{name:'Close reading assistant'}).click();assert.equal(await panel.count(),0);
 await page.setViewportSize({width:1366,height:768});await page.getByRole('button',{name:'Ask about document',exact:true}).click();await page.getByRole('button',{name:'Close reading assistant'}).press('Escape');assert.equal(await panel.count(),0);
 assert.deepEqual(errors,[]);await writeFile('qa/word-repair-assistant.json',JSON.stringify({parsed,metrics,errors,note:'Native IPC and audio mocked. Real PDF.js extraction, rendering, highlighting and navigation.'},null,2));console.log('Word repair and assistant browser checks passed.',parsed);
}finally{await browser?.close();server.kill();}
