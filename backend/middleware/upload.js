import multer from 'multer';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'application/pdf',
]);

// Stay below Vercel 4.5MB serverless payload limit after multipart overhead
export const MAX_UPLOAD_BYTES = 3.5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error('Only JPEG, PNG, and PDF files are permitted.');
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

export const uploadProviderDocumentMiddleware = (req, res, next) => {
  const handler = upload.single('document');
  handler(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(413).json({
            success: false,
            message: 'File exceeds the 3.5 MB Vercel upload limit.',
          });
        }
        return res.status(400).json({
          success: false,
          message: err.message,
        });
      }
      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message || 'Invalid file upload.',
      });
    }
    return next();
  });
};
