import mongoose from 'mongoose';
import { clientIdField, defineModel } from './schemaHelpers.js';

/**
 * MongoDB Atlas Vector Search compatible chunk schema.
 * Create an Atlas Vector Search index on `vaultchunks` targeting `embedding` (768 dims, cosine)
 * with filter field `clientId` for strict user-level isolation.
 */
export const VaultChunk = defineModel(
  'VaultChunk',
  {
    clientId: clientIdField(),
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VaultDocument',
      required: true,
      index: true,
    },
    documentTitle: { type: String, required: true },
    filename: { type: String, required: true },
    collectionName: { type: String, default: 'General' },
    subject: { type: String, default: 'Core Engineering' },
    chunkIndex: { type: Number, required: true },
    pageNumber: { type: Number, default: 1 },
    sectionHeading: { type: String, default: '' },
    content: { type: String, required: true },
    embedding: { type: [Number], default: [] },
    tokensEstimate: { type: Number, default: 0 },
  },
  {
    configure(schema) {
      schema.index({ clientId: 1, documentId: 1, chunkIndex: 1 });
    },
  },
);
