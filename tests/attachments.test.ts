import {describe,expect,it} from 'vitest';
import {safeAttachmentName} from '../src/lib/attachments';
describe('safeAttachmentName',()=>{
 it('keeps ordinary documents unchanged',()=>{expect(safeAttachmentName('Report 2026.pdf')).toMatchObject({name:'Report 2026.pdf',blocked:false});});
 it('neutralises executable and script types',()=>{
  for(const n of ['setup.exe','run.CMD','x.ps1','link.lnk','page.hta','macro.docm','a.js'])expect(safeAttachmentName(n).name).toBe(`${n}.blocked.txt`);
 });
 it('catches double extensions and RTL overrides',()=>{
  expect(safeAttachmentName('invoice.exe.pdf').blocked).toBe(true);
  const r=safeAttachmentName('photo\u202Egpj.exe');expect(r.blocked).toBe(true);expect(r.name).not.toContain('\u202E');
 });
 it('strips paths, reserved names and empty values',()=>{
  expect(safeAttachmentName('..\\..\\Windows\\evil.txt').name).toBe('evil.txt');
  expect(safeAttachmentName('CON.txt').name).toBe('_CON.txt');
  expect(safeAttachmentName(undefined).name).toBe('attachment');
  expect(safeAttachmentName('...').name).toBe('attachment');
 });
});
