const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const pdfParse = require('pdf-parse');

const PDF_UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'pdfs');

class PdfProcessingError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'PdfProcessingError';
    this.statusCode = statusCode;
  }
}

const ensureUploadDir = () => {
  if (!fs.existsSync(PDF_UPLOAD_DIR)) {
    fs.mkdirSync(PDF_UPLOAD_DIR, { recursive: true });
  }
};

const validatePdfBuffer = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new PdfProcessingError('Uploaded file is empty.', 400);
  }

  const headerSlice = buffer.subarray(0, Math.min(buffer.length, 1024)).toString('latin1');
  if (!headerSlice.includes('%PDF-')) {
    throw new PdfProcessingError('Invalid PDF file. File signature does not match PDF format.', 400);
  }
};

const normalizePageText = (rawText) => {
  return rawText
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

const extractPagesFromPdf = async (buffer) => {
  validatePdfBuffer(buffer);

  const pages = [];
  let currentPageNumber = 0;

  const options = {
    pagerender: async (pageData) => {
      currentPageNumber += 1;
      const pageNum = currentPageNumber;
      const textContent = await pageData.getTextContent();

      let lastY;
      let text = '';
      for (const item of textContent.items) {
        if (lastY === item.transform[5] || lastY === undefined) {
          text += item.str;
        } else {
          text += `\n${item.str}`;
        }
        lastY = item.transform[5];
      }

      const cleaned = normalizePageText(text);
      pages.push({
        pageNumber: pageNum,
        text: cleaned,
      });

      return cleaned;
    },
  };

  let parsed;
  try {
    parsed = await pdfParse(buffer, options);
  } catch (err) {
    throw new PdfProcessingError(
      `Unable to parse PDF file. The file may be corrupted or password-protected. (${err.message})`,
      400
    );
  }

  const nonEmptyPages = pages.filter((p) => p.text.length > 0);
  if (nonEmptyPages.length === 0) {
    throw new PdfProcessingError(
      'No readable text could be extracted from this PDF. It appears to be empty or a scanned/image-only PDF (OCR is not supported).',
      422
    );
  }

  return {
    pageCount: parsed.numpages || pages.length,
    pages: nonEmptyPages,
  };
};

const splitTextIntoChunks = (text, chunkSize = 800, chunkOverlap = 150) => {
  if (!text || !text.trim()) return [];
  const safeOverlap = Math.min(chunkOverlap, Math.floor(chunkSize / 2));
  const chunks = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + chunkSize, text.length);

    if (end < text.length) {
      const slice = text.slice(start, end);
      const lastPeriod = slice.lastIndexOf('. ');
      const lastNewline = slice.lastIndexOf('\n');
      const lastSpace = slice.lastIndexOf(' ');
      const boundary = Math.max(lastPeriod, lastNewline, lastSpace);

      if (boundary > Math.floor(chunkSize * 0.4)) {
        end = start + boundary + 1;
      }
    }

    const chunk = text.slice(start, end).trim();
    if (chunk.length > 0) {
      chunks.push(chunk);
    }

    if (end >= text.length) break;
    const nextStart = end - safeOverlap;
    start = nextStart > start ? nextStart : end;
  }

  return chunks;
};

const chunkPages = (pages, pdfFilename, options = {}) => {
  const chunkSize = options.chunkSize || 800;
  const chunkOverlap = options.chunkOverlap || 150;
  const allChunks = [];
  let chunkIndex = 0;

  for (const page of pages) {
    const pageChunks = splitTextIntoChunks(page.text, chunkSize, chunkOverlap);
    for (const text of pageChunks) {
      allChunks.push({
        pdfFilename,
        pageNumber: page.pageNumber,
        chunkIndex,
        text,
      });
      chunkIndex += 1;
    }
  }

  return allChunks;
};

const savePdfFile = (buffer, originalFilename) => {
  ensureUploadDir();
  const safeBaseName = path
    .basename(originalFilename, path.extname(originalFilename))
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 80);
  const uniquePrefix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  const storedFilename = `${uniquePrefix}-${safeBaseName || 'document'}.pdf`;
  const storagePath = path.join(PDF_UPLOAD_DIR, storedFilename);

  fs.writeFileSync(storagePath, buffer);
  return { storedFilename, storagePath };
};

const deletePdfFile = (storagePath) => {
  if (storagePath && fs.existsSync(storagePath)) {
    fs.unlinkSync(storagePath);
  }
};

module.exports = {
  PdfProcessingError,
  validatePdfBuffer,
  extractPagesFromPdf,
  splitTextIntoChunks,
  chunkPages,
  savePdfFile,
  deletePdfFile,
};
