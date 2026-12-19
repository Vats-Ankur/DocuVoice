"""Download the bundled Piper catalogue safely; also runnable from the Windows launcher."""
import hashlib, json, os, pathlib, sys, time, urllib.parse, urllib.request

# Downloads (and any redirect) must stay on Hugging Face over HTTPS.
TRUSTED_HOSTS=('huggingface.co','hf.co')
def trusted(url):
    parts=urllib.parse.urlsplit(url);host=(parts.hostname or '').lower()
    return parts.scheme=='https' and any(host==h or host.endswith('.'+h) for h in TRUSTED_HOSTS)

def download_voice(root, key, catalog):
    if key not in catalog:
        raise ValueError('Unknown catalogue voice')
    if not key.replace('-','').replace('_','').isalnum() or len(key)>120:
        raise ValueError('Invalid catalogue voice name')
    root.mkdir(parents=True, exist_ok=True)
    files=catalog[key]['files']
    # Publish the model last, so an incomplete pair is not offered by the app.
    for remote, info in sorted(files.items(),key=lambda pair:pair[0].endswith('.onnx')):
        name=pathlib.PurePosixPath(remote).name
        if name=='MODEL_CARD': name=key+'.MODEL_CARD'
        if name not in (key+'.onnx',key+'.onnx.json',key+'.MODEL_CARD'):
            raise ValueError('Unexpected catalogue file')
        target=root/name
        if target.is_symlink(): raise ValueError('Voice files must not be symbolic links')
        expected=info['size_bytes'];digest=info['md5_digest']
        if target.exists() and target.stat().st_size==expected:
            with target.open('rb') as f:
                if hashlib.file_digest(f,'md5').hexdigest()==digest: continue
        temp=root/(name+'.download')
        if temp.is_symlink(): raise ValueError('Temporary file must not be a symbolic link')
        try:
            start=time.monotonic();h=hashlib.md5();total=0
            url='https://huggingface.co/rhasspy/piper-voices/resolve/main/'+remote
            with urllib.request.urlopen(url,timeout=30) as response,temp.open('wb') as out:
                if not trusted(response.url):raise ValueError('Download was redirected to an untrusted location')
                while True:
                    chunk=response.read(1024*256)
                    if not chunk:break
                    total+=len(chunk)
                    if total>expected or time.monotonic()-start>600:raise ValueError('Download exceeded size or time limit')
                    h.update(chunk);out.write(chunk)
            if total!=expected or h.hexdigest()!=digest:raise ValueError('Downloaded file does not match the catalogue; retry later')
            if name.endswith('.json'):json.loads(temp.read_text(encoding="utf-8"))
            os.replace(temp,target)
        finally:
            temp.unlink(missing_ok=True)

if __name__=='__main__':
    try:
        root=pathlib.Path(sys.argv[1]);key=sys.argv[2]
        catalog=json.loads(sys.stdin.buffer.read()) if len(sys.argv)<4 else json.loads(pathlib.Path(sys.argv[3]).read_text(encoding="utf-8"))
        keys=list(catalog) if key=='--all' else [key]
        for i,k in enumerate(keys):
            print(f'{i+1}/{len(keys)}: {k}',flush=True);download_voice(root,k,catalog)
        print('Voice downloads complete.',flush=True)
    except Exception as error:
        print(str(error),file=sys.stderr);sys.exit(1)
