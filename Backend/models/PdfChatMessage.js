const mongoose = require('mongoose');

const pdfSourceSchema = new mongoose.Schema(
  {
    pdfFilename: { type: String, required: true },
    pageNumber: { type: Number, required: true },
    chunkIndex: { type: Number, required: true },
    excerpt: { type: String, required: true },
    score: { type: Number, default: 0 },
  },
  { _id: false }
);

const pdfChatMessageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PdfDocument',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    sources: {
      type: [pdfSourceSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

pdfChatMessageSchema.index({ userId: 1, documentId: 1, createdAt: 1 });

module.exports = mongoose.model('PdfChatMessage', pdfChatMessageSchema);
