const fs = require('fs');
const path = require('path');
const Document = require('../models/Document');
const { saveFile, openDownload, removeFile } = require('../utils/gridfs');

const uploadsDir = path.join(__dirname, '..', 'uploads');

exports.upload = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const fileId = await saveFile(req.file);
    const doc = await Document.create({
      deal: req.deal._id,
      category: req.body.category,
      taxYear: req.body.taxYear,
      originalName: req.file.originalname,
      fileId,
      mimeType: req.file.mimetype,
      size: req.file.size,
      uploadedBy: req.user._id,
    });
    res.status(201).json(doc);
  } catch (err) { next(err); }
};

exports.list = async (req, res, next) => {
  try {
    const filter = { deal: req.deal._id };
    if (req.query.category) filter.category = req.query.category;
    if (req.query.taxYear) filter.taxYear = req.query.taxYear;
    res.json(await Document.find(filter).populate('uploadedBy', 'name').sort('-createdAt'));
  } catch (err) { next(err); }
};

// Files are served only through this route so deal access is always checked
exports.download = async (req, res, next) => {
  try {
    const doc = await Document.findOne({ _id: req.params.docId, deal: req.deal._id });
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    if (!doc.fileId) {
      // Older uploads were saved on the server disk
      const p = path.join(uploadsDir, doc.fileName || '');
      if (doc.fileName && fs.existsSync(p)) return res.download(p, doc.originalName);
      return res.status(404).json({ message: 'This file was stored on the old server disk and is no longer available. Please upload it again.' });
    }

    res.attachment(doc.originalName);
    if (doc.mimeType) res.type(doc.mimeType);
    const stream = openDownload(doc.fileId);
    stream.on('error', (err) => (res.headersSent ? res.end() : next(err)));
    stream.pipe(res);
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const doc = await Document.findOneAndDelete({ _id: req.params.docId, deal: req.deal._id });
    if (!doc) return res.status(404).json({ message: 'Document not found' });
    if (doc.fileId) await removeFile(doc.fileId);
    else if (doc.fileName) fs.unlink(path.join(uploadsDir, doc.fileName), () => {});
    res.json({ message: 'Document deleted' });
  } catch (err) { next(err); }
};
