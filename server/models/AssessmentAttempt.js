import mongoose from 'mongoose';

const testResultSchema = new mongoose.Schema(
  {
    name: String,
    input: mongoose.Schema.Types.Mixed,
    expected: mongoose.Schema.Types.Mixed,
    actual: mongoose.Schema.Types.Mixed,
    passed: Boolean,
    isEdgeCase: { type: Boolean, default: false },
    durationMs: { type: Number, default: 0 },
    error: { type: String, default: '' },
  },
  { _id: false },
);

const assessmentAttemptSchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true, index: true },
    sessionId: { type: String, default: '', index: true },
    assessmentId: { type: String, required: true },
    track: {
      type: String,
      enum: ['knowledge', 'algorithm', 'development'],
      default: 'knowledge',
    },
    difficulty: {
      type: String,
      enum: ['foundational', 'intermediate', 'advanced'],
      default: 'foundational',
    },
    title: { type: String, required: true },
    score: { type: Number, required: true },
    total: { type: Number, required: true },
    percent: { type: Number, required: true },
    aiSource: {
      type: String,
      enum: ['gemini', 'source_analyzer', 'deterministic'],
      default: 'deterministic',
    },
    sourceRefs: [
      new mongoose.Schema(
        {
          kind: String,
          label: String,
          repo: String,
          path: String,
        },
        { _id: false },
      ),
    ],
    competencyScores: {
      conceptual: { type: Number, default: null },
      codeComprehension: { type: Number, default: null },
      dsa: { type: Number, default: null },
      implementation: { type: Number, default: null },
      debugging: { type: Number, default: null },
      architecture: { type: Number, default: null },
    },
    breakdownByType: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    evaluationDimensions: {
      functionality: { type: Number, default: null },
      errorHandling: { type: Number, default: null },
      codeQuality: { type: Number, default: null },
      independentImplementation: { type: Number, default: null },
    },
    complexityReport: {
      estimatedTime: { type: String, default: '' },
      estimatedSpace: { type: String, default: '' },
      runtimeMs: { type: Number, default: 0 },
      notes: { type: String, default: '' },
    },
    submissionCode: { type: String, default: '' },
    testResults: { type: [testResultSchema], default: [] },
    results: [
      new mongoose.Schema(
        {
          questionId: String,
          type: String,
          skill: String,
          correct: Boolean,
          feedback: String,
          sourceRef: mongoose.Schema.Types.Mixed,
        },
        { _id: false },
      ),
    ],
    weaknesses: { type: [String], default: [] },
    feedbackSummary: { type: String, default: '' },
    isBigTest: { type: Boolean, default: false },
    diagnosticOutcome: { type: mongoose.Schema.Types.Mixed, default: null },
    completedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const AssessmentAttempt =
  mongoose.models.AssessmentAttempt ||
  mongoose.model('AssessmentAttempt', assessmentAttemptSchema);
