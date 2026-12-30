import { clientIdField, defineModel, trimmedStringField } from './schemaHelpers.js';

export const VaultDocument = defineModel(
  'VaultDocument',
  {
    clientId: clientIdField(),
    title: trimmedStringField({ required: true, maxlength: 180 }),
    filename: trimmedStringField({ required: true, maxlength: 200 }),
    fileType: {
      type: String,
      enum: ['pdf', 'docx', 'txt', 'md', 'code'],
      default: 'txt',
    },
    collectionName: trimmedStringField({ maxlength: 80, defaultValue: 'General' }),
    subject: trimmedStringField({ maxlength: 80, defaultValue: 'Core Engineering' }),
    folderPath: trimmedStringField({ maxlength: 240, defaultValue: '' }),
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
  {
    configure(schema) {
      schema.index({ clientId: 1, collectionName: 1 });
    },
  },
);
