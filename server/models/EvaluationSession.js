import mongoose from 'mongoose';

const evaluationSessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    clientId: { type: String, required: true, index: true },
    track: {
      type: String,
      enum: ['knowledge', 'algorithm', 'development'],
      required: true,
    },
    difficulty: {
      type: String,
      enum: ['foundational', 'intermediate', 'advanced'],
      required: true,
    },
    title: { type: String, required: true },
    aiSource: {
      type: String,
      enum: ['gemini', 'source_analyzer', 'deterministic'],
      default: 'deterministic',
    },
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
  },
  { timestamps: true },
);

export const EvaluationSession =
  mongoose.models.EvaluationSession ||
  mongoose.model('EvaluationSession', evaluationSessionSchema);
