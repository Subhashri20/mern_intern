const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const ailimiter = require('../middleware/ratelimiter');
const pdfUploadMiddleware = require('../middleware/pdfUploadMiddleware');
const {
  uploadPdf,
  getDocuments,
  deleteDocument,
  chatWithPdf,
  getChatHistory,
} = require('../controllers/pdfController');

router.post('/upload', protect, pdfUploadMiddleware, uploadPdf);
router.get('/documents', protect, getDocuments);
router.delete('/documents/:id', protect, deleteDocument);
router.post('/chat/:documentId', protect, ailimiter, chatWithPdf);
router.get('/chat/:documentId/history', protect, getChatHistory);

module.exports = router;
