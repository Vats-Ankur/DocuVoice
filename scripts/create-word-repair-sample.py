"""Create a small synthetic PDF for narration and assistant regression checks."""
from pathlib import Path
from reportlab.pdfgen import canvas
out=Path(__file__).resolve().parents[1]/'samples/Word_repair.pdf'
c=canvas.Canvas(str(out),pagesize=(612,792),invariant=1)
c.setTitle('Word repair examples')
c.saveState();t=c.beginText(54,720);t.setFont('Helvetica-Bold',18);t.setCharSpace(1.5);t.textLine('DEFENDER’S TIP');c.drawText(t);c.restoreState()
c.setFont('Helvetica',14)
for y,line in [(660,'It can be hard to detect their activ-'),(640,'ity when requests appear legitimate.'),(590,'Use a fact-check before trusting a claim.')]:c.drawString(54,y,line)
c.showPage();c.setFont('Helvetica-Bold',18);c.drawString(54,720,'Activity reference')
c.setFont('Helvetica',14);c.drawString(54,660,'Activity monitoring adds context to the document.')
c.showPage();c.save();print(out)
