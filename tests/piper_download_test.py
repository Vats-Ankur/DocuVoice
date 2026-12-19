import importlib.util,io,json,pathlib,tempfile,unittest,hashlib
from unittest.mock import patch
spec=importlib.util.spec_from_file_location('download',pathlib.Path(__file__).parents[1]/'scripts/download-piper.py');mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
class Response(io.BytesIO):
 url='https://huggingface.co/model'
class Downloads(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory();self.root=pathlib.Path(self.temp.name);self.key='test-low';self.data={'test-low.onnx':b'model','test-low.onnx.json':b'{}','MODEL_CARD':b'license'};self.catalog={self.key:{'files':{'en/'+k:{'size_bytes':len(v),'md5_digest':hashlib.md5(v).hexdigest()} for k,v in self.data.items()}}}
 def tearDown(self):self.temp.cleanup()
 def fetch(self,url,timeout):return Response(self.data[url.rsplit('/',1)[-1]])
 def test_download_and_resume(self):
  with patch.object(mod.urllib.request,'urlopen',side_effect=self.fetch):mod.download_voice(self.root,self.key,self.catalog)
  self.assertEqual((self.root/'test-low.onnx').read_bytes(),b'model');self.assertTrue((self.root/'test-low.MODEL_CARD').exists())
  with patch.object(mod.urllib.request,'urlopen',side_effect=AssertionError('should skip verified files')):mod.download_voice(self.root,self.key,self.catalog)
 def test_corrupt_model_not_published(self):
  self.data['test-low.onnx']=b'wrong'
  with patch.object(mod.urllib.request,'urlopen',side_effect=self.fetch),self.assertRaises(ValueError):mod.download_voice(self.root,self.key,self.catalog)
  self.assertFalse((self.root/'test-low.onnx').exists());self.assertFalse(list(self.root.glob('*.download')))
 def test_utf8_configuration_with_windows_default_encoding(self):
  payload=json.dumps({'phoneme_id_map':{'ʁ':[1]},'language':{'name_native':'English'}},ensure_ascii=False).encode('utf-8')
  self.data['test-low.onnx.json']=payload
  self.catalog[self.key]['files']['en/test-low.onnx.json']={'size_bytes':len(payload),'md5_digest':hashlib.md5(payload).hexdigest()}
  original=pathlib.Path.read_text
  def windows_read(path,encoding=None,errors=None):return original(path,encoding=encoding or 'cp1252',errors=errors)
  with self.assertRaises(UnicodeDecodeError):payload.decode('cp1252')
  with patch.object(pathlib.Path,'read_text',windows_read),patch.object(mod.urllib.request,'urlopen',side_effect=self.fetch):mod.download_voice(self.root,self.key,self.catalog)
  self.assertEqual((self.root/'test-low.onnx.json').read_bytes(),payload)
 def test_unknown_key_rejected(self):
  with self.assertRaises(ValueError):mod.download_voice(self.root,'../bad',self.catalog)
 def test_symlink_rejected(self):
  outside=self.root/'outside';outside.write_text('keep');(self.root/'test-low.onnx').symlink_to(outside)
  with patch.object(mod.urllib.request,'urlopen',side_effect=self.fetch),self.assertRaises(ValueError):mod.download_voice(self.root,self.key,self.catalog)
  self.assertEqual(outside.read_text(),'keep')
if __name__=='__main__':unittest.main()
