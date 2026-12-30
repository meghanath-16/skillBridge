import mongoose from 'mongoose';

const systemDesignAttemptSchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true, index: true },
    scenarioId: { type: String, required: true },
    title: { type: String, required: true },
    design: {
      requirements: { type: String, default: '' },
      apiDesign: { type: String, default: '' },
      dataAndIndexing: { type: String, default: '' },
      cachingAndQueues: { type: String, default: '' },
      scalingAndReliability: { type: String, default: '' },
      authAndObservability: { type: String, default: '' },
      tradeoffs: { type: String, default: '' },
    },
    scores: {
      requirements: { type: Number, default: 0 },
      tradeoffs: { type: Number, default: 0 },
      bottlenecks: { type: Number, default: 0 },
      scalability: { type: Number, default: 0 },
      reliability: { type: Number, default: 0 },
    },
    overallScore: { type: Number, default: 0 },
    coveredDomains: { type: [String], default: [] },
    missingDomains: { type: [String], default: [] },
    followUpQuestions: { type: [String], default: [] },
    feedbackSummary: { type: String, default: '' },
    aiSource: { type: String, enum: ['gemini', 'rubric_analyzer'], default: 'rubric_analyzer' },
    completedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const SystemDesignAttempt =
  mongoose.models.SystemDesignAttempt ||
  mongoose.model('SystemDesignAttempt', systemDesignAttemptSchema);
