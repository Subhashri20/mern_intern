require('dotenv').config();
const request = require('supertest');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

jest.mock('pdf-parse', () => jest.fn());
jest.mock('../config/openRouter', () => ({
  embeddings: {
    create: jest.fn(),
  },
  chat: {
    completions: {
      create: jest.fn(),
    },
  },
}));

const pdfParse = require('pdf-parse');
const openrouter = require('../config/openRouter');
const PdfDocument = require('../models/PdfDocument');
const PdfChunk = require('../models/PdfChunk');
const PdfChatMessage = require('../models/PdfChatMessage');
const pdfService = require('../services/pdfService');
const app = require('../server');

const USER_A_ID = new mongoose.Types.ObjectId().toString();
const USER_B_ID = new mongoose.Types.ObjectId().toString();
const DOC_ID = new mongoose.Types.ObjectId().toString();

const tokenUserA = jwt.sign({ id: USER_A_ID }, process.env.JWT_SECRET);
const tokenUserB = jwt.sign({ id: USER_B_ID }, process.env.JWT_SECRET);

describe('AI PDF Chatbot RAG API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Authentication & Authorization', () => {
    test('should return 401 when accessing PDF endpoints without token', async () => {
      const uploadRes = await request(app).post('/api/pdf/upload');
      expect(uploadRes.statusCode).toBe(401);

      const docsRes = await request(app).get('/api/pdf/documents');
      expect(docsRes.statusCode).toBe(401);

      const chatRes = await request(app)
        .post(`/api/pdf/chat/${DOC_ID}`)
        .send({ question: 'What is in this PDF?' });
      expect(chatRes.statusCode).toBe(401);
    });

    test('should return 403 when another user tries to chat with a PDF they do not own', async () => {
      jest.spyOn(PdfDocument, 'findById').mockResolvedValueOnce({
        _id: DOC_ID,
        user: new mongoose.Types.ObjectId(USER_A_ID),
        originalFilename: 'private.pdf',
      });

      const res = await request(app)
        .post(`/api/pdf/chat/${DOC_ID}`)
        .set('Authorization', `Bearer ${tokenUserB}`)
        .send({ question: 'Tell me secrets' });

      expect(res.statusCode).toBe(403);
      expect(res.body.success).toBe(false);
    });

    test('should return 403 when another user tries to delete a PDF they do not own', async () => {
      jest.spyOn(PdfDocument, 'findById').mockResolvedValueOnce({
        _id: DOC_ID,
        user: new mongoose.Types.ObjectId(USER_A_ID),
        originalFilename: 'private.pdf',
      });

      const res = await request(app)
        .delete(`/api/pdf/documents/${DOC_ID}`)
        .set('Authorization', `Bearer ${tokenUserB}`);

      expect(res.statusCode).toBe(403);
    });
  });

  describe('PDF Upload, Extraction, Chunking & Embeddings', () => {
    test('should reject non-PDF file upload', async () => {
      const res = await request(app)
        .post('/api/pdf/upload')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .attach('file', Buffer.from('hello world'), {
          filename: 'notes.txt',
          contentType: 'text/plain',
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    test('should reject invalid/corrupted PDF without %PDF- header', async () => {
      const res = await request(app)
        .post('/api/pdf/upload')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .attach('file', Buffer.from('not-a-real-pdf-content'), {
          filename: 'fake.pdf',
          contentType: 'application/pdf',
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toMatch(/Invalid PDF file/i);
    });

    test('should handle empty or scanned PDFs with meaningful 422 message', async () => {
      pdfParse.mockImplementationOnce(async (_buffer, options) => {
        await options.pagerender({
          getTextContent: async () => ({ items: [] }),
        });
        return { numpages: 1 };
      });

      const res = await request(app)
        .post('/api/pdf/upload')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .attach('file', Buffer.from('%PDF-1.4\n%fake-scanned-pdf'), {
          filename: 'scanned.pdf',
          contentType: 'application/pdf',
        });

      expect(res.statusCode).toBe(422);
      expect(res.body.message).toMatch(/OCR is not supported/i);
    });

    test('should extract text page-by-page, chunk, embed, and store in MongoDB', async () => {
      pdfParse.mockImplementationOnce(async (_buffer, options) => {
        await options.pagerender({
          getTextContent: async () => ({
            items: [
              { str: 'Refund policy: ', transform: [1, 0, 0, 1, 0, 700] },
              { str: 'Full refunds are available within 30 days.', transform: [1, 0, 0, 1, 0, 700] },
            ],
          }),
        });
        await options.pagerender({
          getTextContent: async () => ({
            items: [
              { str: 'Support hours: Monday to Friday 9am-5pm.', transform: [1, 0, 0, 1, 0, 700] },
            ],
          }),
        });
        return { numpages: 2 };
      });

      const fakeEmbedding = Array(1536).fill(0.01);
      openrouter.embeddings.create.mockResolvedValueOnce({
        data: [
          { index: 0, embedding: fakeEmbedding },
          { index: 1, embedding: fakeEmbedding },
        ],
      });

      jest.spyOn(pdfService, 'savePdfFile').mockReturnValueOnce({
        storedFilename: '123-policy.pdf',
        storagePath: '/tmp/123-policy.pdf',
      });

      const createdAt = new Date();
      jest.spyOn(PdfDocument, 'create').mockResolvedValueOnce({
        _id: DOC_ID,
        originalFilename: 'policy.pdf',
        fileSize: 120,
        pageCount: 2,
        chunkCount: 2,
        embeddingModel: 'openai/text-embedding-3-small',
        status: 'ready',
        createdAt,
      });
      const insertManySpy = jest.spyOn(PdfChunk, 'insertMany').mockResolvedValueOnce([]);

      const res = await request(app)
        .post('/api/pdf/upload')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .attach('file', Buffer.from('%PDF-1.4\n%valid-pdf-bytes'), {
          filename: 'policy.pdf',
          contentType: 'application/pdf',
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.document.pageCount).toBe(2);
      expect(res.body.document.chunkCount).toBe(2);
      expect(insertManySpy).toHaveBeenCalledTimes(1);

      const insertedChunks = insertManySpy.mock.calls[0][0];
      expect(insertedChunks).toHaveLength(2);
      expect(insertedChunks[0].pageNumber).toBe(1);
      expect(insertedChunks[1].pageNumber).toBe(2);
      expect(insertedChunks[0].pdfFilename).toBe('policy.pdf');
      expect(insertedChunks[0].embedding).toHaveLength(1536);
    });
  });

  describe('Atlas Vector Search Retrieval & LLM Answer with Sources', () => {
    test('should retrieve relevant chunks via $vectorSearch and return grounded answer with page sources', async () => {
      jest.spyOn(PdfDocument, 'findById').mockResolvedValueOnce({
        _id: DOC_ID,
        user: new mongoose.Types.ObjectId(USER_A_ID),
        originalFilename: 'handbook.pdf',
        embeddingModel: 'openai/text-embedding-3-small',
      });

      const queryVector = Array(1536).fill(0.02);
      openrouter.embeddings.create.mockResolvedValueOnce({
        data: [{ index: 0, embedding: queryVector }],
      });

      const aggregateSpy = jest.spyOn(PdfChunk, 'aggregate').mockResolvedValueOnce([
        {
          _id: new mongoose.Types.ObjectId(),
          pdfFilename: 'handbook.pdf',
          text: 'Employees receive 20 days of paid vacation annually.',
          pageNumber: 4,
          chunkIndex: 6,
          score: 0.94,
        },
      ]);

      openrouter.chat.completions.create.mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: 'According to Page 4 of handbook.pdf, employees receive 20 days of paid vacation annually.',
            },
          },
        ],
      });

      jest.spyOn(PdfChatMessage, 'create').mockResolvedValueOnce([]);

      const res = await request(app)
        .post(`/api/pdf/chat/${DOC_ID}`)
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({ question: 'How many vacation days do employees get?' });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.answer).toContain('20 days');
      expect(res.body.sources).toHaveLength(1);
      expect(res.body.sources[0]).toMatchObject({
        pdfFilename: 'handbook.pdf',
        pageNumber: 4,
        chunkIndex: 6,
        score: 0.94,
      });

      const pipeline = aggregateSpy.mock.calls[0][0];
      expect(pipeline[0].$vectorSearch).toBeDefined();
      expect(pipeline[0].$vectorSearch.filter.userId.toString()).toBe(USER_A_ID);
      expect(pipeline[0].$vectorSearch.filter.documentId.toString()).toBe(DOC_ID);
    });

    test('should return 500 with meaningful error when LLM or database is unavailable', async () => {
      jest.spyOn(PdfDocument, 'findById').mockRejectedValueOnce(new Error('MongoDB unavailable'));

      const res = await request(app)
        .post(`/api/pdf/chat/${DOC_ID}`)
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({ question: 'Any question' });

      expect(res.statusCode).toBe(500);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/Failed to answer question/i);
    });
  });
});
