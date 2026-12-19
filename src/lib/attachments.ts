// Embedded PDF attachments are attacker-controlled: name, extension and bytes.
// Saving one must never produce a file that Windows would execute on double-click.
// OWASP ASVS 5.0: V5.3 (file storage), V5.4 (file download), V1.3 (injection/path).
const EXECUTABLE = new Set([
 'exe','com','scr','pif','msi','msix','msixbundle','appx','appxbundle','msp','mst','cpl','dll','ocx','sys','drv',
 'bat','cmd','ps1','psm1','psd1','ps1xml','psc1','vbs','vbe','js','jse','wsf','wsh','wsc','hta','jar','py','pyw',
 'lnk','url','scf','reg','inf','application','appref-ms','gadget','msc','chm','hlp','iso','img','vhd','vhdx',
 'docm','dotm','xlsm','xltm','xlam','pptm','potm','ppam','sldm','library-ms','search-ms','settingcontent-ms','xll','xbap'
]);
const RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i;
export interface SafeAttachment { name:string; blocked:boolean; original:string; }
export function safeAttachmentName(raw:unknown):SafeAttachment {
 const original = typeof raw === 'string' ? raw : '';
 // Keep only the final path component and drop control/Windows-reserved characters.
 let name = (original.split(/[\\/]/).pop() ?? '')
  .normalize('NFC')
  .replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069<>:"|?*]/g, '_')
  .replace(/^[.\s]+|[.\s]+$/g, '')
  .slice(0, 120);
 if (!name) name = 'attachment';
 const stem = name.split('.')[0];
 if (RESERVED.test(stem)) name = `_${name}`;
 const extensions = name.toLowerCase().split('.').slice(1);
 // Any executable-looking extension anywhere ("invoice.exe.pdf" tricks included) is neutralised.
 const blocked = extensions.some(ext => EXECUTABLE.has(ext.trim()));
 return { name: blocked ? `${name}.blocked.txt` : name, blocked, original };
}
