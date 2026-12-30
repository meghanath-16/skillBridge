import mongoose from 'mongoose';
import {
  aiSourceField,
  clientIdField,
  defineModel,
  difficultyField,
  trackField,
} from './schemaHelpers.js';

export const EvaluationSession = defineModel('EvaluationSession', {
  sessionId: { type: String, required: true, unique: true, index: true },
  clientId: clientIdField(),
  track: trackField(),
  difficulty: difficultyField(),
  title: { type: String, required: true },
  aiSource: aiSourceField(),
  status: {
    type: String,
    enum: ['active', 'submitted'],
    default: 'active',
  },
  sourceRefs: { type: [mongoose.Schema.Types.Mixed], default: [] },
  /** Full canonical definition (answers/hidden tests stay strictly server-side) */
  canonical: { type: mongoose.Schema.Types.Mixed, required: true },
  /** Sanitized view safe to send to client */
  publicPayload: { type: mongoose.Schema.Types.Mixed, required: true },
});
