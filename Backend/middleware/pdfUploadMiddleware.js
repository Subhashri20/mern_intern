const path = require('path');
const multer = require('multer');

const MAX_FILE_SIZE_MB = Number(process.env.PDF_MAX_FILE_SIZE_MB) || 10;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = ext === '.pdf';

  if (!isPdfMime || !isPdfExt) {
    return cb(new Error('Only PDF files (.pdf) are allowed.'), false);
  }

  cb(null, true);
};

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
  fileFilter,
});

const pdfUploadMiddleware = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: `PDF file size exceeds the ${MAX_FILE_SIZE_MB}MB limit.`,
        });
      }
      return res.status(400).json({
        success: false,
        message: err.message || 'Invalid PDF upload.',
      });
    }
    next();
  });
};

module.exports = pdfUploadMiddleware;
