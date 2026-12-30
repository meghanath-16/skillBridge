import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    mode: { type: String, enum: ['explain', 'socratic', 'repo', 'debug'], default: 'explain' },
    depth: { type: String, enum: ['simple', 'standard', 'deep'], default: 'standard' },
    citations: {
      type: [
        new mongoose.Schema(
          {
            kind: String,
            label: String,
            pageNumber: Number,
            section: String,
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    exercisePrompt: { type: String, default: '' },
    resources: {
      type: [
        new mongoose.Schema(
          {
            title: String,
            kind: { type: String, enum: ['docs', 'guide', 'video'], default: 'docs' },
            provider: String,
            url: String,
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const tutorSessionSchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true, index: true },
    title: { type: String, default: 'New tutoring session', maxlength: 140 },
    mode: { type: String, enum: ['explain', 'socratic', 'repo', 'debug'], default: 'explain' },
    depth: { type: String, enum: ['simple', 'standard', 'deep'], default: 'standard' },
    messages: { type: [messageSchema], default: [] },
    understoodTopics: { type: [String], default: [] },
    revisionTopics: { type: [String], default: [] },
    aiSource: { type: String, default: 'gemini' },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const TutorSession =
  mongoose.models.TutorSession ||
  mongoose.model('TutorSession', tutorSessionSchema);
