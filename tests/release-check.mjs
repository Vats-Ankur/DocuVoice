import { chromium } from 'playwright';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const config=JSON.parse(await readFile('src-tauri/tauri.conf.json','utf8'));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
const passed=[];
async function setup({broken=false,javaScriptEnabled=true}={}){
 const page=await browser.newPage({javaScriptEnabled});
 await page.route('http://tauri.localhost/**',async route=>{
  const pathname=new URL(route.request().url()).pathname.replace(/^\/$/,'/index.html');
  if(broken&&/\/App-.*\.js$/.test(pathname)){await route.fulfill({status:404,body:'Missing application module'});return;}
  try{const body=await readFile(path.join(process.cwd(),'dist',pathname));await route.fulfill({body,headers:{'Content-Type':pathname.endsWith('.html')?'text/html':/\.m?js$/.test(pathname)?'text/javascript':pathname.endsWith('.css')?'text/css':'application/octet-stream','Content-Security-Policy':config.app.security.csp}});}catch{await route.fulfill({status:404,body:'Missing'});}
 });
 return page;
}
try{
 const page=await setup();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 // Simulated IPC verifies desktop UI startup, not actual native API execution.
 await page.addInitScript(()=>{window.isTauri=true;window.__TAURI_INTERNALS__={invoke:async (command,args)=>{
  if(command==='download_piper_voice'){window.downloads=(window.downloads??[]).concat(args.key);return;}if(command==='storage_get')return null;if(command==='storage_set')return;
  if(command==='list_voices')return [];if(command==='has_api_key')return false;if(command==='voice_packs')return {path:'C:/Users/Test/AppData/Roaming/app.docuvoice.desktop/voices',engine_ready:true,voices:[{id:'en_US-test.onnx',name:'Test downloaded voice',language:'en_US'}]};if(command==='open_voices_folder')return;if(command==='store_file')return 'a'.repeat(64);
  throw new Error('Unexpected test IPC '+command);
 }};});
 await page.goto('http://tauri.localhost/');await page.getByText('DESKTOP',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Try a sample'}).click();await page.locator('.prose').waitFor();
 assert.equal(await page.locator('#startup').count(),0);assert.deepEqual(errors,[]);
 passed.push('Production assets and CSP at Windows-style origin; desktop bridge simulated; sample imports');
 await page.screenshot({path:'qa/release-startup.png'});await page.getByRole('button',{name:'Voice settings',exact:true}).click();await page.locator('.modal select').first().selectOption('piper');await page.getByRole('button',{name:'Refresh voices'}).click();await page.getByLabel('Narration voice',{exact:true}).selectOption('en_US-test.onnx');assert.equal(await page.getByRole('button',{name:'Preview this voice'}).isEnabled(),true);await page.getByRole('button',{name:'Open voices folder'}).click();passed.push('Piper voice folder, refresh and selection UI with simulated native bridge');await page.getByText('Download Piper voices · 177 options',{exact:true}).click();assert.equal(await page.getByLabel('Piper catalogue',{exact:true}).locator('option').count(),177);await page.getByRole('button',{name:'Download selected',exact:true}).click();await page.getByText('1 voice downloads completed.',{exact:true}).waitFor();await page.getByRole('button',{name:'Download all (177)',exact:true}).click();await page.getByText('177 voice downloads completed.',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>window.downloads.length),178);passed.push('All 177 catalogue options and selected/all download queues with simulated IPC');await page.close();
 const broken=await setup({broken:true});await broken.goto('http://tauri.localhost/');
 await broken.getByRole('heading',{name:'DocuVoice could not finish starting'}).waitFor();
 assert.match(await broken.locator('#startup-details').innerText(),/module|load/i);
 passed.push('Missing application module displays visible diagnostic instead of blank root');await broken.close();
 const nojs=await setup({javaScriptEnabled:false});await nojs.goto('http://tauri.localhost/');
 assert.match(await nojs.locator('body').innerText(),/Starting DocuVoice 0.3.3/);
 passed.push('Static startup screen is present even without JavaScript');await nojs.close();
 await writeFile('qa/release-check.json',JSON.stringify({passed,note:'Chromium emulation, not native WebView2 execution'},null,2));
 console.log(passed.join('\n'));
}finally{await browser.close();}
