const PDFDocument = require('pdfkit');
const Liability = require('../models/Liability');
const ChecklistItem = require('../models/ChecklistItem');
const Document = require('../models/Document');
const Deal = require('../models/Deal');

const INK = '#17283b', TEAL = '#0e7c7b', MUTE = '#5e6b7a', LINE = '#dde1e7', PALE = '#eef1f5';
const SEV = { High: 0, Medium: 1, Low: 2 };
const money = (n) => 'Rs. ' + Number(n || 0).toLocaleString('en-IN');
const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

exports.dealReport = async (req, res, next) => {
  try {
    const deal = await Deal.findById(req.deal._id).populate('team', 'name').populate('createdBy', 'name');
    const [liabilities, checklist, documents] = await Promise.all([
      Liability.find({ deal: deal._id }),
      ChecklistItem.find({ deal: deal._id }).sort('category createdAt'),
      Document.find({ deal: deal._id }).sort('category taxYear'),
    ]);
    liabilities.sort((a, b) => SEV[a.severity] - SEV[b.severity] || b.amount - a.amount);
    const open = liabilities.filter((l) => l.status !== 'Resolved');
    const exposure = open.reduce((s, l) => s + l.amount, 0);
    const done = checklist.filter((c) => c.status === 'Completed').length;
    const pct = checklist.length ? Math.round((done / checklist.length) * 100) : 0;

    const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true, info: { Title: `Due diligence report - ${deal.name}` } });
    const safe = deal.name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'deal';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="due-diligence-${safe}.pdf"`);
    doc.pipe(res);

    const L = 50, W = doc.page.width - 100;
    const need = (h) => { if (doc.y + h > doc.page.height - 70) doc.addPage(); };
    const heading = (t) => {
      need(70);
      doc.y += 14;
      doc.font('Helvetica-Bold').fontSize(13).fillColor(TEAL).text(t, L, doc.y, { width: W });
      doc.moveTo(L, doc.y + 3).lineTo(L + W, doc.y + 3).lineWidth(0.5).strokeColor(LINE).stroke();
      doc.y += 10;
    };
    const row = (cols, widths, o = {}) => {
      doc.font(o.bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9);
      const h = Math.max(...cols.map((c, i) => doc.heightOfString(String(c), { width: widths[i] - 8 }))) + 10;
      need(h);
      const y = doc.y;
      if (o.bg) doc.rect(L, y, W, h).fill(o.bg);
      let x = L;
      cols.forEach((c, i) => { doc.fillColor(o.color || INK).text(String(c), x + 4, y + 5, { width: widths[i] - 8 }); x += widths[i]; });
      doc.moveTo(L, y + h).lineTo(L + W, y + h).lineWidth(0.5).strokeColor(LINE).stroke();
      doc.x = L; doc.y = y + h;
    };
    const note = (t) => doc.font('Helvetica-Oblique').fontSize(9).fillColor(MUTE).text(t, L, doc.y + 4, { width: W });

    // Title band
    doc.rect(0, 0, doc.page.width, 96).fill(INK);
    doc.font('Helvetica').fontSize(9).fillColor('#7fd1cf').text('M&A TAX DUE DILIGENCE REPORT', L, 28, { characterSpacing: 1 });
    doc.font('Helvetica-Bold').fontSize(20).fillColor('#ffffff').text(deal.name, L, 44, { width: W });
    doc.font('Helvetica').fontSize(10).fillColor('#b9c6d4').text(`${deal.buyerCompany} acquiring ${deal.targetCompany}  |  Generated ${fmt(new Date())}`, L, 72, { width: W });
    doc.y = 116;

    heading('1. Deal overview');
    [
      ['Target company', deal.targetCompany], ['Buyer', deal.buyerCompany],
      ['Deal value', money(deal.dealValue)], ['Deadline', fmt(deal.deadline)], ['Status', deal.status],
      ['Created by', deal.createdBy?.name || '-'], ['Team', deal.team.length ? deal.team.map((t) => t.name).join(', ') : 'No members yet'],
    ].forEach(([k, v]) => row([k, v], [130, W - 130]));
    if (deal.description) note(deal.description);

    heading('2. Executive summary');
    doc.font('Helvetica').fontSize(9).fillColor(MUTE).text('Open tax exposure (unresolved liabilities)', L, doc.y, { width: W });
    doc.font('Helvetica-Bold').fontSize(24).fillColor(TEAL).text(money(exposure), L, doc.y + 2, { width: W });
    doc.font('Helvetica').fontSize(10).fillColor(INK).text(`${open.length} unresolved liabilities. Checklist: ${done} of ${checklist.length} items completed (${pct}%).`, L, doc.y + 4, { width: W });
    doc.y += 10;
    row(['Severity', 'Open items', 'Amount'], [165, 165, 165], { bold: true, bg: PALE });
    ['High', 'Medium', 'Low'].forEach((s) => {
      const items = open.filter((l) => l.severity === s);
      row([s, items.length, money(items.reduce((t, l) => t + l.amount, 0))], [165, 165, 165]);
    });

    heading('3. Liability register');
    if (!liabilities.length) note('No liabilities have been logged for this deal.');
    else {
      const w = [150, 70, 60, 85, 60, 70];
      row(['Issue', 'Tax type', 'Year', 'Amount', 'Severity', 'Status'], w, { bold: true, bg: PALE });
      liabilities.forEach((l) => row([l.title + (l.description ? `\n${l.description}` : ''), l.taxType, l.assessmentYear || '-', money(l.amount), l.severity, l.status], w, { color: l.status === 'Resolved' ? MUTE : INK }));
    }

    heading('4. Due diligence checklist');
    if (!checklist.length) note('No checklist items.');
    else {
      const groups = checklist.reduce((g, c) => ((g[c.category] = g[c.category] || []).push(c), g), {});
      Object.entries(groups).forEach(([cat, items]) => {
        need(60);
        row([cat, 'Status', 'Remarks'], [250, 90, 155], { bold: true, bg: PALE });
        items.forEach((c) => row([c.title, c.status, c.remarks || '-'], [250, 90, 155]));
        doc.y += 8;
      });
    }

    heading('5. Documents received');
    if (!documents.length) note('No documents have been uploaded.');
    else {
      const w = [215, 110, 80, 90];
      row(['File', 'Category', 'Tax year', 'Uploaded'], w, { bold: true, bg: PALE });
      documents.forEach((d) => row([d.originalName, d.category, d.taxYear || '-', fmt(d.createdAt)], w));
    }

    doc.y += 16;
    note('This report summarises information entered by the review team in the platform. It is a working document and not legal or tax advice.');

    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i++) {
      doc.switchToPage(i);
      doc.page.margins.bottom = 0;
      doc.font('Helvetica').fontSize(8).fillColor(MUTE).text(`${deal.name}  |  Confidential  |  Page ${i + 1} of ${range.count}`, L, doc.page.height - 36, { width: W, align: 'center' });
    }
    doc.end();
  } catch (err) { next(err); }
};