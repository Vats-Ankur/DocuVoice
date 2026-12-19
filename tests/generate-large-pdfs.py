"""Generate local fixtures for large-pdf.mjs; requires reportlab and pypdf."""
from pathlib import Path
from tempfile import gettempdir
from reportlab.pdfgen import canvas
from pypdf import PdfReader, PdfWriter
root=Path(__file__).resolve().parents[1]
target=root/'samples/Large_1200_pages.pdf'
c=canvas.Canvas(str(target),pagesize=(612,792),invariant=True)
for n in range(1,1201):
 c.setPageSize((612,842 if n%11==0 else 792))
 c.setFont('Helvetica',10);c.drawString(50,770 if n%11 else 820,'Running book title')
 c.setFont('Helvetica',12);c.drawString(50,650,f'Opening body passage on page {n}.')
 c.drawString(50,600,f'Another idea on page {n}.')
 c.drawString(50,110,f'Bottom passage on page {n}.')
 c.setFont('Helvetica',10);c.drawString(50,25,f'{n}  Running footer')
 c.showPage()
c.save()
w=PdfWriter();w.add_page(PdfReader(str(target)).pages[0]);w.add_metadata({'/Fixture':'x'*(31*1024*1024)});w.write(str(Path(gettempdir())/'DocuVoice_31MB.pdf'))
