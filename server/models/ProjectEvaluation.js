import mongoose from 'mongoose';

const projectEvaluationSchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true, index: true },
    taskId: { type: String, required: true },
    title: { type: String, required: true },
    difficulty: { type: String, enum: ['foundation', 'intermediate', 'advanced'], required: true },
    submissionCode: { type: String, required: true },
    explanation: { type: String, default: '' },
    iteration: { type: Number, default: 1 },
    testResults: { type: [mongoose.Schema.Types.Mixed], default: [] },
    dimensions: {
      correctness: { type: Number, default: 0 },
      codeOrganisation: { type: Number, default: 0 },
      maintainability: { type: Number, default: 0 },
      errorHandling: { type: Number, default: 0 },
      security: { type: Number, default: 0 },
      performance: { type: Number, default: 0 },
      architecture: { type: Number, default: 0 },
      explanationAlignment: { type: Number, default: 0 },
    },
    overallScore: { type: Number, default: 0 },
    complexityReport: { type: mongoose.Schema.Types.Mixed, default: {} },
    securityFindings: { type: [String], default: [] },
    understandingGaps: { type: [String], default: [] },
    feedbackSummary: { type: String, default: '' },
    completedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const ProjectEvaluation =
  mongoose.models.ProjectEvaluation ||
  mongoose.model('ProjectEvaluation', projectEvaluationSchema);
