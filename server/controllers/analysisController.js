const Document = require('../models/Document');
const { readFile } = require('../utils/gridfs');
const { extractText, analyze, aiSummary } = require('../utils/analyzer');

exports.analyzeDocument = async (req, res, next) => {
  try {
    const doc = await Document.findOne({ _id: req.params.docId, deal: req.deal._id });
    if (!doc) return res.status(404).json({ message: 'Document not found' });
    if (!doc.fileId) return res.status(400).json({ message: 'This older file is not stored in the database. Please upload it again to analyse it.' });

    const buffer = await readFile(doc.fileId);
    let result;
    try {
      const { text, method } = await extractText(buffer, doc.originalName, doc.mimeType);
      if (text.replace(/\s/g, '').length < 40) {
        result = { status: 'no_text', method, message: 'No readable text was found. If this is a scanned PDF, upload each page as a PNG or JPG so OCR can read it.' };
      } else {
        result = { status: 'done', method, ...analyze(text) };
        try { result.aiSummary = await aiSummary(text); } catch (e) { result.aiError = e.message; }
      }
    } catch (e) {
      return res.status(422).json({ message: e.message });
    }

    doc.analysis = { ...result, analyzedAt: new Date() };
    doc.markModified('analysis');
    await doc.save();
    res.json(doc);
  } catch (err) { next(err); }
};
