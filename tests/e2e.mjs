import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1'],{stdio:'ignore'});
let browser;
const results=[];
try {
 for(let i=0;i<80;i++){try{await fetch('http://127.0.0.1:1420');break;}catch{await new Promise(r=>setTimeout(r,250));}}
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1440,height:960}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 // Deterministic UI speech simulation. Does not validate audible speech or native APIs.
 await page.addInitScript(()=>{class Utterance{constructor(text){this.text=text;}}
  Object.defineProperty(window,'SpeechSynthesisUtterance',{value:Utterance});
  Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[{localService:true,voiceURI:'test',name:'Test local voice',lang:'en-US'}],addEventListener(){},removeEventListener(){},speak(u){u.onstart?.();},pause(){},resume(){},cancel(){}}});
 });
 await mkdir('qa',{recursive:true});
 await page.goto('http://127.0.0.1:1420');
 await page.getByRole('button',{name:'Try a sample'}).click();await page.locator('.prose').waitFor();
 await page.getByRole('button',{name:'Next sentence',exact:true}).click();
 await page.getByRole('button',{name:'Pause narration',exact:true}).waitFor();
 assert.match(await page.locator('.now-playing').innerText(),/Sentence 2 of/);
 await page.getByRole('button',{name:'Bookmark current sentence'}).click();assert.equal(await page.locator('.bookmark-item').count(),1);
 await page.getByRole('button',{name:'Stop narration'}).click();
 await page.screenshot({path:'qa/reading-light.png'});results.push('TXT import, simulated playback, sentence navigation, bookmark');
 await page.reload();await page.locator('.library-open').filter({hasText:'Welcome to DocuVoice'}).click();await page.locator('.prose').waitFor();assert.match(await page.locator('.now-playing').innerText(),/Sentence 2 of/);results.push('Browser persistence across reload');
 await page.getByRole('button',{name:'Toggle color theme'}).click();assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');await page.screenshot({path:'qa/reading-dark.png'});
 await page.getByRole('button',{name:'Voice settings',exact:true}).click();await page.getByRole('button',{name:'Preview this voice'}).click();await page.getByRole('button',{name:'Close voice settings'}).click();assert.match(await page.locator('.now-playing').innerText(),/Sentence 2 of/);results.push('Theme, voice dialog, preview does not change reading position');
 await page.getByLabel('Import document',{exact:true}).setInputFiles('samples/Sample_document.docx');await page.getByText('A sentence can contain',{exact:false}).first().waitFor();assert.equal(await page.locator('.prose strong').innerText(),'bold words');results.push('DOCX import and inline formatting');
 await page.getByLabel('Import document',{exact:true}).setInputFiles('samples/Sample_reader.pdf');await page.locator('.textLayer [data-start]').first().waitFor();await page.locator('.pdf-highlights div').first().waitFor();
 const measure=()=>page.locator('.pdf-highlights div').first().boundingBox();const before=await measure();assert(before&&before.width>0);
 await page.getByLabel('PDF zoom',{exact:true}).selectOption('1.5');await page.waitForFunction(()=>document.querySelector('.pdf-content')?.style.width==='918px');
 await page.waitForFunction(()=>{const r=document.querySelector('.pdf-highlights div')?.getBoundingClientRect();return r&&r.width>200;});
 await page.screenshot({path:'qa/pdf-highlight.png'});await page.getByRole('button',{name:'Next page',exact:true}).click();await page.waitForFunction(()=>document.querySelector('[aria-label="Page number"]')?.value==='2');results.push('PDF import, text overlay, highlight rectangles, zoom, page navigation');
 await page.getByLabel('Search document',{exact:true}).fill('bookmarks');await page.locator('.search-results button').first().waitFor();results.push('Document search');
 assert.deepEqual(errors,[]);await writeFile('qa/e2e-results.json',JSON.stringify({passed:results,errors,note:'Browser UI only; speech engine simulated.'},null,2));console.log(JSON.stringify({passed:results,errors},null,2));
}finally{await browser?.close();server.kill();}
