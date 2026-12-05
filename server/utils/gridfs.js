const mongoose = require('mongoose');

let bucket;
const getBucket = () => {
  if (!bucket) bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'documents' });
  return bucket;
};

const openDownload = (id) => getBucket().openDownloadStream(new mongoose.Types.ObjectId(id));

exports.saveFile = (file) =>
  new Promise((resolve, reject) => {
    const up = getBucket().openUploadStream(file.originalname, { contentType: file.mimetype });
    up.on('error', reject);
    up.on('finish', () => resolve(up.id));
    up.end(file.buffer);
  });

exports.openDownload = openDownload;

exports.readFile = (id) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    openDownload(id)
      .on('data', (c) => chunks.push(c))
      .on('error', reject)
      .on('end', () => resolve(Buffer.concat(chunks)));
  });

exports.removeFile = async (id) => {
  try { await getBucket().delete(new mongoose.Types.ObjectId(id)); } catch { /* already gone */ }
};
