const mongoose = require('mongoose');
const openrouter = require('../config/openRouter');
const PdfChunk = require('../models/PdfChunk');

const EMBEDDING_MODEL = process.env.OPENROUTER_EMBEDDING_MODEL || 'openai/text-embedding-3-small';
const EMBEDDING_DIMENSIONS = Number(process.env.OPENROUTER_EMBEDDING_DIMENSIONS) || 1536;
const CHAT_MODEL = process.env.OPENROUTER_PDF_CHAT_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b:free';
const ATLAS_VECTOR_INDEX_NAME = process.env.ATLAS_VECTOR_INDEX_NAME || 'pdf_vector_index';

let indexEnsureAttempted = false;

const ensureVectorSearchIndex = async () => {
  if (indexEnsureAttempted || process.env.NODE_ENV === 'test') return;
  indexEnsureAttempted = true;

  try {
    const collection = PdfChunk.collection;
    if (!collection || typeof collection.listSearchIndexes !== 'function') return;

    const existing = await collection.listSearchIndexes(ATLAS_VECTOR_INDEX_NAME).toArray();
    if (existing.length === 0) {
      await collection.createSearchIndex({
        name: ATLAS_VECTOR_INDEX_NAME,
        type: 'vectorSearch',
        definition: {
          fields: [
            {
              type: 'vector',
              path: 'embedding',
              numDimensions: EMBEDDING_DIMENSIONS,
              similarity: 'cosine',
            },
            { type: 'filter', path: 'userId' },
            { type: 'filter', path: 'documentId' },
          ],
        },
      });
      console.log(`[RAG] Created Atlas Vector Search index "${ATLAS_VECTOR_INDEX_NAME}" on pdfchunks.`);
    }
  } catch (error) {
    console.warn(`[RAG] Could not auto-create Atlas Vector Search index "${ATLAS_VECTOR_INDEX_NAME}": ${error.message}`);
  }
};

const generateEmbeddings = async (texts, model = EMBEDDING_MODEL) => {
  if (!Array.isArray(texts) || texts.length === 0) {
    return [];
  }

  const batchSize = 20;
  const embeddings = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const response = await openrouter.embeddings.create({
      model,
      input: batch,
    });

    if (!response?.data || response.data.length !== batch.length) {
      throw new Error('Embedding provider returned an unexpected response.');
    }

    const sorted = [...response.data].sort((a, b) => a.index - b.index);
    for (const item of sorted) {
      embeddings.push(item.embedding);
    }
  }

  return embeddings;
};

const generateQueryEmbedding = async (query, model = EMBEDDING_MODEL) => {
  const [embedding] = await generateEmbeddings([query], model);
  return embedding;
};

const cosineSimilarity = (vecA, vecB) => {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length !== vecB.length || vecA.length === 0) {
    return 0;
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i += 1) {
    const a = vecA[i];
    const b = vecB[i];
    dot += a * b;
    normA += a * a;
    normB += b * b;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
};

const logRetrievedChunks = (method, chunks) => {
  console.log(`[RAG] Retrieval (${method}) returned ${chunks.length} chunk(s).`);
  chunks.forEach((chunk, idx) => {
    const excerpt = (chunk.text || '').replace(/\s+/g, ' ').trim().slice(0, 100);
    console.log(
      `[RAG]   #${idx + 1} page=${chunk.pageNumber} chunkIndex=${chunk.chunkIndex} score=${typeof chunk.score === 'number' ? chunk.score.toFixed(4) : 'n/a'} text="${excerpt}..."`
    );
  });
};

const retrieveRelevantChunks = async ({ userId, documentId, queryEmbedding, limit = 5 }) => {
  await ensureVectorSearchIndex();

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const documentObjectId = new mongoose.Types.ObjectId(documentId);

  console.log(
    `[RAG] Searching chunks for documentId=${documentId}, userId=${userId}, queryEmbeddingDim=${queryEmbedding?.length || 0}`
  );

  const pipeline = [
    {
      $vectorSearch: {
        index: ATLAS_VECTOR_INDEX_NAME,
        path: 'embedding',
        queryVector: queryEmbedding,
        numCandidates: Math.max(limit * 10, 50),
        limit,
        filter: {
          userId: userObjectId,
          documentId: documentObjectId,
        },
      },
    },
    {
      $project: {
        _id: 1,
        pdfFilename: 1,
        text: 1,
        pageNumber: 1,
        chunkIndex: 1,
        embeddingModel: 1,
        score: { $meta: 'vectorSearchScore' },
      },
    },
  ];

  let results = [];
  try {
    results = await PdfChunk.aggregate(pipeline);
  } catch (vectorError) {
    console.warn(`[RAG] $vectorSearch failed (${vectorError.message}); attempting cosine fallback.`);
  }

  if (results && results.length > 0) {
    logRetrievedChunks('atlas_vector_search', results);
    return results;
  }

  // Fallback when Atlas Vector Search index is missing or still building
  if (process.env.NODE_ENV === 'test') {
    return [];
  }

  const storedChunks = await PdfChunk.find({
    userId: userObjectId,
    documentId: documentObjectId,
  }).lean();

  if (!storedChunks || storedChunks.length === 0) {
    console.log(`[RAG] No chunks found in MongoDB for documentId=${documentId}.`);
    return [];
  }

  console.warn(
    `[RAG] Atlas $vectorSearch returned 0 results (index "${ATLAS_VECTOR_INDEX_NAME}" missing or still building). Using cosine similarity fallback over ${storedChunks.length} stored chunks.`
  );

  const ranked = storedChunks
    .map((chunk) => ({
      _id: chunk._id,
      pdfFilename: chunk.pdfFilename,
      text: chunk.text,
      pageNumber: chunk.pageNumber,
      chunkIndex: chunk.chunkIndex,
      embeddingModel: chunk.embeddingModel,
      score: cosineSimilarity(queryEmbedding, chunk.embedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  logRetrievedChunks('cosine_fallback', ranked);
  return ranked;
};

const buildExcerpt = (text, maxLength = 240) => {
  const normalized = (text || '').replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength).trim()}...`;
};

const generateRagAnswer = async ({ question, chunks, pdfFilename }) => {
  if (!chunks || chunks.length === 0) {
    return {
      answer: `I could not find relevant information in "${pdfFilename}" to answer that question.`,
      sources: [],
    };
  }

  const contextBlocks = chunks
    .map(
      (chunk, idx) =>
        `[Source ${idx + 1} | File: ${chunk.pdfFilename} | Page: ${chunk.pageNumber}]\n${chunk.text}`
    )
    .join('\n\n---\n\n');

  const systemPrompt = [
    'You are a helpful AI PDF assistant.',
    'Answer the user question STRICTLY using only the provided PDF excerpts below.',
    'Do not use outside knowledge or invent facts.',
    'If the answer is not present in the provided excerpts, clearly state: "I could not find the answer to that question in the uploaded PDF."',
    'When answering, reference the supporting page numbers clearly (e.g., Page 2).',
  ].join(' ');

  const userPrompt = `PDF Document: ${pdfFilename}\n\nRetrieved Excerpts:\n${contextBlocks}\n\nQuestion: ${question}`;

  const response = await openrouter.chat.completions.create({
    model: CHAT_MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    max_tokens: 1000,
    temperature: 0.2,
  });

  const answer =
    response?.choices?.[0]?.message?.content?.trim() ||
    'I could not generate a response from the AI provider.';

  const sources = chunks.map((chunk) => ({
    pdfFilename: chunk.pdfFilename || pdfFilename,
    pageNumber: chunk.pageNumber,
    chunkIndex: chunk.chunkIndex,
    excerpt: buildExcerpt(chunk.text),
    score: typeof chunk.score === 'number' ? Number(chunk.score.toFixed(4)) : 0,
  }));

  return { answer, sources };
};

module.exports = {
  EMBEDDING_MODEL,
  EMBEDDING_DIMENSIONS,
  CHAT_MODEL,
  ATLAS_VECTOR_INDEX_NAME,
  ensureVectorSearchIndex,
  cosineSimilarity,
  generateEmbeddings,
  generateQueryEmbedding,
  retrieveRelevantChunks,
  generateRagAnswer,
};
