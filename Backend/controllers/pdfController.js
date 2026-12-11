const mongoose = require('mongoose');
const PdfDocument = require('../models/PdfDocument');
const PdfChunk = require('../models/PdfChunk');
const PdfChatMessage = require('../models/PdfChatMessage');
const {
  PdfProcessingError,
  extractPagesFromPdf,
  chunkPages,
  savePdfFile,
  deletePdfFile,
} = require('../services/pdfService');
const {
  EMBEDDING_MODEL,
  EMBEDDING_DIMENSIONS,
  ensureVectorSearchIndex,
  generateEmbeddings,
  generateQueryEmbedding,
  retrieveRelevantChunks,
  generateRagAnswer,
} = require('../services/ragService');

const ensureDbConnected = (res) => {
  if (process.env.NODE_ENV !== 'test' && mongoose.connection.readyState !== 1) {
    res.status(503).json({
      success: false,
      message: 'Database is not connected. Please check your MongoDB Atlas IP whitelist and MONGO_URI.',
    });
    return false;
  }
  return true;
};

const uploadPdf = async (req, res) => {
  if (!ensureDbConnected(res)) return;
  let savedFile = null;
  let createdDoc = null;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please select a PDF file to upload.',
      });
    }

    const userId = req.user.id;
    const originalFilename = req.file.originalname;

    const { pageCount, pages } = await extractPagesFromPdf(req.file.buffer);
    const chunks = chunkPages(pages, originalFilename);

    if (chunks.length === 0) {
      return res.status(422).json({
        success: false,
        message: 'No text chunks could be generated from this PDF.',
      });
    }

    const embeddings = await generateEmbeddings(
      chunks.map((chunk) => chunk.text),
      EMBEDDING_MODEL
    );

    savedFile = savePdfFile(req.file.buffer, originalFilename);

    createdDoc = await PdfDocument.create({
      user: userId,
      originalFilename,
      storedFilename: savedFile.storedFilename,
      storagePath: savedFile.storagePath,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      pageCount,
      chunkCount: chunks.length,
      embeddingModel: EMBEDDING_MODEL,
      embeddingDimensions: EMBEDDING_DIMENSIONS,
      status: 'ready',
    });

    const chunkDocs = chunks.map((chunk, index) => ({
      userId,
      documentId: createdDoc._id,
      pdfFilename: originalFilename,
      text: chunk.text,
      embedding: embeddings[index],
      embeddingModel: EMBEDDING_MODEL,
      pageNumber: chunk.pageNumber,
      chunkIndex: chunk.chunkIndex,
      uploadedAt: createdDoc.createdAt,
    }));

    await PdfChunk.insertMany(chunkDocs);
    await ensureVectorSearchIndex();

    return res.status(201).json({
      success: true,
      message: 'PDF uploaded and processed successfully.',
      document: {
        _id: createdDoc._id,
        originalFilename: createdDoc.originalFilename,
        fileSize: createdDoc.fileSize,
        pageCount: createdDoc.pageCount,
        chunkCount: createdDoc.chunkCount,
        embeddingModel: createdDoc.embeddingModel,
        status: createdDoc.status,
        createdAt: createdDoc.createdAt,
      },
    });
  } catch (error) {
    if (createdDoc?._id) {
      await PdfChunk.deleteMany({ documentId: createdDoc._id }).catch(() => {});
      await PdfDocument.findByIdAndDelete(createdDoc._id).catch(() => {});
    }
    if (savedFile?.storagePath) {
      deletePdfFile(savedFile.storagePath);
    }

    if (error instanceof PdfProcessingError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error('PDF upload error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to process PDF upload. Please try again.',
    });
  }
};

const getDocuments = async (req, res) => {
  if (!ensureDbConnected(res)) return;
  try {
    const documents = await PdfDocument.find({ user: req.user.id })
      .select('-storagePath -storedFilename')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      documents,
    });
  } catch (error) {
    console.error('Get PDF documents error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch uploaded PDFs.',
    });
  }
};

const deleteDocument = async (req, res) => {
  if (!ensureDbConnected(res)) return;
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid PDF document ID.',
      });
    }

    const doc = await PdfDocument.findById(id);
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'PDF document not found.',
      });
    }

    if (doc.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized access to this PDF document.',
      });
    }

    await PdfChunk.deleteMany({ documentId: doc._id, userId: req.user.id });
    await PdfChatMessage.deleteMany({ documentId: doc._id, userId: req.user.id });
    await PdfDocument.findByIdAndDelete(doc._id);
    deletePdfFile(doc.storagePath);

    return res.status(200).json({
      success: true,
      message: 'PDF document and associated chunks deleted successfully.',
    });
  } catch (error) {
    console.error('Delete PDF document error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete PDF document.',
    });
  }
};

const chatWithPdf = async (req, res) => {
  if (!ensureDbConnected(res)) return;
  try {
    const { documentId } = req.params;
    const question = req.body?.question;

    if (!mongoose.Types.ObjectId.isValid(documentId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid PDF document ID.',
      });
    }

    if (typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Question is required.',
      });
    }

    if (question.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Question must be 2000 characters or fewer.',
      });
    }

    const doc = await PdfDocument.findById(documentId);
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'PDF document not found.',
      });
    }

    if (doc.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized access to this PDF document.',
      });
    }

    const cleanQuestion = question.trim();
    console.log(`[RAG] Incoming question for doc=${doc._id} (${doc.originalFilename}): "${cleanQuestion}"`);
    const queryEmbedding = await generateQueryEmbedding(
      cleanQuestion,
      doc.embeddingModel || EMBEDDING_MODEL
    );

    const relevantChunks = await retrieveRelevantChunks({
      userId: req.user.id,
      documentId: doc._id.toString(),
      queryEmbedding,
      limit: 5,
    });

    const { answer, sources } = await generateRagAnswer({
      question: cleanQuestion,
      chunks: relevantChunks,
      pdfFilename: doc.originalFilename,
    });

    await PdfChatMessage.create([
      {
        userId: req.user.id,
        documentId: doc._id,
        role: 'user',
        content: cleanQuestion,
        sources: [],
      },
      {
        userId: req.user.id,
        documentId: doc._id,
        role: 'assistant',
        content: answer,
        sources,
      },
    ]);

    return res.status(200).json({
      success: true,
      answer,
      sources,
      documentId: doc._id,
      pdfFilename: doc.originalFilename,
    });
  } catch (error) {
    console.error('PDF chat error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to answer question. Please check AI provider or database vector index configuration.',
    });
  }
};

const getChatHistory = async (req, res) => {
  if (!ensureDbConnected(res)) return;
  try {
    const { documentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(documentId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid PDF document ID.',
      });
    }

    const doc = await PdfDocument.findById(documentId);
    if (!doc) {
      return res.status(404).json({
        success: false,
        message: 'PDF document not found.',
      });
    }

    if (doc.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized access to this PDF document.',
      });
    }

    const messages = await PdfChatMessage.find({
      userId: req.user.id,
      documentId: doc._id,
    }).sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      messages,
    });
  } catch (error) {
    console.error('Get PDF chat history error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve chat history.',
    });
  }
};

module.exports = {
  uploadPdf,
  getDocuments,
  deleteDocument,
  chatWithPdf,
  getChatHistory,
};
