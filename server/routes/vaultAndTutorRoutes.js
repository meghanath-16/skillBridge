import { Router } from 'express';
import { apiLimiter } from '../middleware/rateLimiters.js';
import mongoose from 'mongoose';
import { VaultDocument } from '../models/VaultDocument.js';
import { VaultChunk } from '../models/VaultChunk.js';
import { TutorSession } from '../models/TutorSession.js';
import { OnboardingProfile } from '../models/OnboardingProfile.js';
import {
  answerGroundedVaultQuestion,
  compareSyllabusWithSkills,
  generateQuizFromVaultChunks,
  indexVaultDocument,
  retrieveVaultChunks,
} from '../services/vaultService.js';
import { assembleTutorContext, generateTutorReply } from '../services/tutorService.js';
import { cacheInvalidateClient } from '../services/redisClient.js';
import { sanitizeString } from '../validation/validateOnboarding.js';

const router = Router();
router.use(apiLimiter);

function ensureDb(res) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({ error: 'MongoDB is not connected right now.', code: 'DB_UNAVAILABLE' });
    return false;
  }
  return true;
}

// ---------- PROMPT 4: PERSONAL KNOWLEDGE VAULT & RAG ----------

router.get('/vault/:clientId/documents', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const docs = await VaultDocument.find({ clientId })
      .select('-rawText')
      .sort({ uploadedAt: -1 })
      .lean();
    const profile = await OnboardingProfile.findOne({ clientId }).lean();
    const syllabusComparison = compareSyllabusWithSkills(docs, profile?.skills || []);
    res.json({ documents: docs, syllabusComparison });
  } catch (err) {
    console.error('GET /vault/documents error:', err);
    res.status(500).json({ error: 'Failed to load Knowledge Vault documents.' });
  }
});

// Multi-file & folder upload (strict clientId scoping)
router.post('/vault/:clientId/documents', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const incomingFiles = Array.isArray(req.body?.files) ? req.body.files.slice(0, 10) : [];
    if (incomingFiles.length === 0) {
      res.status(400).json({ error: 'Provide at least one file or pasted note to index.' });
      return;
    }

    const created = [];
    for (const file of incomingFiles) {
      const doc = await indexVaultDocument({
        clientId,
        title: sanitizeString(file.title || file.filename, 180),
        filename: sanitizeString(file.filename || 'notes.txt', 200),
        collectionName: sanitizeString(file.collectionName || req.body?.collectionName || 'General', 80),
        subject: sanitizeString(file.subject || req.body?.subject || 'Core Engineering', 80),
        folderPath: sanitizeString(file.folderPath || '', 240),
        base64Content: typeof file.base64Content === 'string' ? file.base64Content : '',
        plainText: typeof file.plainText === 'string' ? file.plainText : '',
      });
      delete doc.rawText;
      created.push(doc);
    }

    await cacheInvalidateClient(clientId);
    res.status(201).json({ documents: created });
  } catch (err) {
    console.error('POST /vault/documents error:', err);
    res.status(400).json({ error: err.message || 'Failed to index document(s).' });
  }
});

// Replace / re-index a document strictly belonging to clientId
router.put('/vault/:clientId/documents/:docId/reindex', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const docId = sanitizeString(req.params.docId, 80);
    if (!mongoose.isValidObjectId(docId)) {
      res.status(400).json({ error: 'Invalid document ID.' });
      return;
    }
    const existing = await VaultDocument.findOne({ _id: docId, clientId }).lean();
    if (!existing) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }
    const updated = await indexVaultDocument({
      clientId,
      existingDocId: existing._id,
      title: sanitizeString(req.body?.title || existing.title, 180),
      filename: sanitizeString(req.body?.filename || existing.filename, 200),
      collectionName: sanitizeString(req.body?.collectionName || existing.collectionName, 80),
      subject: sanitizeString(req.body?.subject || existing.subject, 80),
      base64Content: typeof req.body?.base64Content === 'string' ? req.body.base64Content : '',
      plainText: typeof req.body?.plainText === 'string' ? req.body.plainText : existing.rawText || '',
    });
    delete updated.rawText;
    await cacheInvalidateClient(clientId);
    res.json({ document: updated });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to re-index document.' });
  }
});

router.delete('/vault/:clientId/documents/:docId', async (req, res) => {
  if (!ensureDb(res)) return;
  const clientId = sanitizeString(req.params.clientId, 120);
  const docId = sanitizeString(req.params.docId, 80);
  if (!mongoose.isValidObjectId(docId)) {
    res.status(400).json({ error: 'Invalid document ID.' });
    return;
  }
  const deleted = await VaultDocument.findOneAndDelete({ _id: docId, clientId });
  if (!deleted) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  await VaultChunk.deleteMany({ clientId, documentId: deleted._id });
  await cacheInvalidateClient(clientId);
  res.json({ deletedId: docId });
});

// Grounded semantic RAG Q&A with citations
router.post('/vault/:clientId/ask', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const query = sanitizeString(req.body?.query, 600);
    const documentIds = Array.isArray(req.body?.documentIds) ? req.body.documentIds : [];
    if (query.length < 4) {
      res.status(400).json({ error: 'Enter a clear question about your uploaded materials.' });
      return;
    }

    const retrieval = await retrieveVaultChunks({ clientId, query, documentIds, limit: 5 });
    const answer = await answerGroundedVaultQuestion({ query, matches: retrieval.matches });
    res.json({ ...answer, retrievalMode: retrieval.retrievalMode, cached: retrieval.cached });
  } catch (err) {
    console.error('POST /vault/ask error:', err);
    res.status(500).json({ error: 'RAG retrieval failed.' });
  }
});

// Generate quiz / conceptual / code-comprehension prompts from selected Vault documents
router.post('/vault/:clientId/generate-practice', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const documentIds = Array.isArray(req.body?.documentIds) ? req.body.documentIds : [];
    const kind = ['quiz', 'conceptual', 'code_comprehension'].includes(req.body?.kind)
      ? req.body.kind
      : 'quiz';
    const filter = { clientId };
    if (documentIds.length > 0) filter.documentId = { $in: documentIds };
    const chunks = await VaultChunk.find(filter).limit(12).lean();
    if (chunks.length === 0) {
      res.status(404).json({ error: 'Upload at least one document first.' });
      return;
    }
    res.json({ items: generateQuizFromVaultChunks(chunks, kind), kind });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate practice items.' });
  }
});

// ---------- PROMPT 5: PERSONALISED AI TUTORING SYSTEM ----------

router.get('/tutor/:clientId/sessions', async (req, res) => {
  if (!ensureDb(res)) return;
  const clientId = sanitizeString(req.params.clientId, 120);
  const sessions = await TutorSession.find({ clientId })
    .sort({ lastMessageAt: -1 })
    .limit(15)
    .lean();
  res.json({ sessions });
});

router.post('/tutor/:clientId/message', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const message = sanitizeString(req.body?.message, 2000);
    const mode = ['explain', 'socratic', 'repo', 'debug'].includes(req.body?.mode) ? req.body.mode : 'explain';
    const depth = ['simple', 'standard', 'deep'].includes(req.body?.depth) ? req.body.depth : 'standard';
    const sessionId = sanitizeString(req.body?.sessionId, 80);

    if (!message) {
      res.status(400).json({ error: 'Enter a question or prompt for your tutor.' });
      return;
    }

    let session = sessionId && mongoose.isValidObjectId(sessionId)
      ? await TutorSession.findOne({ _id: sessionId, clientId })
      : null;

    if (!session) {
      session = await TutorSession.create({
        clientId,
        title: message.slice(0, 64),
        mode,
        depth,
        messages: [],
      });
    }

    session.mode = mode;
    session.depth = depth;
    session.messages.push({ role: 'user', content: message, mode, depth });

    const context = await assembleTutorContext({ clientId, message, mode });
    const reply = await generateTutorReply({
      context,
      history: session.messages,
      message,
      mode,
      depth,
    });

    session.messages.push({
      role: 'assistant',
      content: reply.content,
      mode,
      depth,
      citations: reply.citations,
      exercisePrompt: reply.exercisePrompt,
      resources: reply.resources || [],
    });
    session.aiSource = reply.aiSource;
    session.lastMessageAt = new Date();
    await session.save();

    res.json({ session: session.toObject(), aiSource: reply.aiSource });
  } catch (err) {
    console.error('POST /tutor/message error:', err);
    res.status(500).json({ error: 'Tutor failed to respond.' });
  }
});

router.post('/tutor/:clientId/sessions/:sessionId/topics', async (req, res) => {
  if (!ensureDb(res)) return;
  const clientId = sanitizeString(req.params.clientId, 120);
  const sessionId = sanitizeString(req.params.sessionId, 80);
  if (!mongoose.isValidObjectId(sessionId)) {
    res.status(400).json({ error: 'Invalid session ID.' });
    return;
  }
  const topic = sanitizeString(req.body?.topic, 100);
  const bucket = req.body?.bucket === 'understood' ? 'understood' : 'revision';

  const session = await TutorSession.findOne({ _id: sessionId, clientId });
  if (!session) {
    res.status(404).json({ error: 'Session not found.' });
    return;
  }
  if (topic) {
    session.understoodTopics = (session.understoodTopics || []).filter((t) => t !== topic);
    session.revisionTopics = (session.revisionTopics || []).filter((t) => t !== topic);
    if (bucket === 'understood') session.understoodTopics.push(topic);
    else session.revisionTopics.push(topic);
    await session.save();
  }
  res.json({ session: session.toObject() });
});

export default router;
