"""Synthetic PDF for scrolling, running matter and progress migration checks."""
from pathlib import Path
from reportlab.pdfgen import canvas
p=Path(__file__).resolve().parents[1]/'samples/Scrolling_margins.pdf'
c=canvas.Canvas(str(p),pagesize=(612,792),invariant=1);c.setTitle('Scrolling and margin text regression')
for n in range(1,4):
 c.setFont('Helvetica',10);c.drawString(40,769,'Running book title')
 c.setFont('Helvetica',12);c.drawString(40,700,f'Opening body passage on page {n}.')
 for j,y in enumerate([640,570,500,430,360,290,220]):c.drawString(40,y,f'Body passage {j+1} on page {n} remains available for reading.')
 c.drawString(40,116,f'Bottom passage on page {n} must remain visible')
 c.drawString(40,98,'while the reader speaks this complete sentence.')
 c.setFont('Helvetica',9);c.drawString(40,59,f'Note {n}: This unique footnote remains readable.')
 c.setFont('Helvetica',10);c.drawString(40,23,'Running chapter title');c.drawRightString(572,23,str(n))
 c.showPage()
c.save();print(p)
