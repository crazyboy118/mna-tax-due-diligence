const multer = require('multer');
const path = require('path');

const ALLOWED = ['.pdf', '.xls', '.xlsx', '.csv', '.doc', '.docx', '.png', '.jpg', '.jpeg'];


module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    ALLOWED.includes(ext) ? cb(null, true) : cb(new Error('File type not allowed'));
  },
});
