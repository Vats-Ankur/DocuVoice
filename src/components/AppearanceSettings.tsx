import {useState} from 'react';
import {useUi} from '../lib/store';
export default function AppearanceSettings(){
 const {preferences:p,setPreferences}=useUi();const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function choose(file:File){setBusy(true);setError('');try{
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error('Choose a JPG, PNG or WebP image smaller than 10 MB.');
  const bitmap=await createImageBitmap(file);try{if(bitmap.width*bitmap.height>40000000)throw Error('Choose an image smaller than 40 megapixels.');
   const canvas=document.createElement('canvas');const ratio=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);
   let data=canvas.toDataURL('image/jpeg',0.75);if(data.length>500000){canvas.width=Math.max(1,Math.round(canvas.width/2));canvas.height=Math.max(1,Math.round(canvas.height/2));canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);data=canvas.toDataURL('image/jpeg',0.6);}if(data.length>500000)throw Error('Choose a smaller or simpler image.');setPreferences({wallpaper:data});
  }finally{bitmap.close();}
 }catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}}
 return <fieldset className="appearance-settings"><legend>Appearance</legend><label>Wallpaper image<input type="file" aria-label="Choose wallpaper image" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)void choose(file);e.target.value='';}}/></label><p className="fine-print">Download an image you like, then choose it here. JPG, PNG or WebP, up to 10 MB. Your wallpaper is saved locally; document pages stay readable.</p>{p.wallpaper&&<><img className="wallpaper-preview" src={p.wallpaper} alt="Current wallpaper"/><button className="secondary" onClick={()=>setPreferences({wallpaper:''})}>Remove wallpaper</button></>}{busy&&<p role="status">Preparing wallpaper…</p>}{error&&<p role="alert">{error}</p>}</fieldset>;
}
