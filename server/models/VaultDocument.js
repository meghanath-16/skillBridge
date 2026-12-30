import mongoose from 'mongoose';

const vaultDocumentSchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    filename: { type: String, required: true, trim: true, maxlength: 200 },
    fileType: {
      type: String,
      enum: ['pdf', 'docx', 'txt', 'md', 'code'],
      default: 'txt',
    },
    collectionName: { type: String, trim: true, maxlength: 80, default: 'General' },
    subject: { type: String, trim: true, maxlength: 80, default: 'Core Engineering' },
    folderPath: { type: String, trim: true, maxlength: 240, default: '' },
    pageCount: { type: Number, default: 1 },
    chunkCount: { type: Number, default: 0 },
    byteSize: { type: Number, default: 0 },
    topics: { type: [String], default: [] },
    embeddingModel: { type: String, default: 'none' },
    indexStatus: {
      type: String,
      enum: ['indexed', 'lexical_only', 'needs_reindex'],
      default: 'indexed',
    },
    rawText: { type: String, default: '' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

vaultDocumentSchema.index({ clientId: 1, collectionName: 1 });

export const VaultDocument =
  mongoose.models.VaultDocument ||
  mongoose.model('VaultDocument', vaultDocumentSchema);
