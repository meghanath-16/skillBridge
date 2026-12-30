import mongoose from 'mongoose';

const fileAnalysisSchema = new mongoose.Schema(
  {
    path: { type: String, required: true },
    sha: { type: String, default: '' },
    size: { type: Number, default: 0 },
    language: { type: String, default: '' },
    layer: {
      type: String,
      enum: ['frontend', 'backend', 'database', 'auth', 'service', 'config', 'test', 'other'],
      default: 'other',
    },
    imports: { type: [String], default: [] },
    exports: { type: [String], default: [] },
    functions: { type: [String], default: [] },
    concepts: { type: [String], default: [] },
    complexity: {
      type: String,
      enum: ['simple', 'moderate', 'complex'],
      default: 'simple',
    },
    excerpt: { type: String, default: '' },
    lastAnalyzedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const repoQuestionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    category: {
      type: String,
      enum: [
        'purpose',
        'function_explain',
        'api_flow',
        'approach_rationale',
        'failure_mode',
        'optimization',
      ],
      required: true,
    },
    prompt: { type: String, required: true },
    filePath: { type: String, required: true },
    codeRef: { type: String, default: '' },
    focusConcepts: { type: [String], default: [] },
  },
  { _id: false },
);

const skillEvidenceItemSchema = new mongoose.Schema(
  {
    skill: { type: String, required: true },
    evidenceState: {
      type: String,
      enum: [
        'detected',
        'implemented',
        'comprehension_verified',
        'independently_verified',
      ],
      default: 'detected',
    },
    complexity: {
      type: String,
      enum: ['simple', 'moderate', 'complex'],
      default: 'simple',
    },
    references: [
      new mongoose.Schema(
        {
          filePath: String,
          detail: String,
        },
        { _id: false },
      ),
    ],
  },
  { _id: false },
);

const repositoryAnalysisSchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true, index: true },
    repoFullName: { type: String, required: true, index: true },
    repoName: { type: String, required: true },
    defaultBranch: { type: String, default: 'main' },
    htmlUrl: { type: String, default: '' },
    description: { type: String, default: '' },
    structureSummary: {
      totalFiles: { type: Number, default: 0 },
      folders: { type: [String], default: [] },
      frontendComponents: { type: [String], default: [] },
      routingFiles: { type: [String], default: [] },
      backendRoutes: { type: [String], default: [] },
      controllers: { type: [String], default: [] },
      middleware: { type: [String], default: [] },
      services: { type: [String], default: [] },
      databaseSchemas: { type: [String], default: [] },
      authModules: { type: [String], default: [] },
      apiClients: { type: [String], default: [] },
      errorHandlers: { type: [String], default: [] },
    },
    languages: { type: [String], default: [] },
    frameworks: { type: [String], default: [] },
    dependencies: { type: [String], default: [] },
    architecturalPatterns: { type: [String], default: [] },
    relationships: {
      type: [
        new mongoose.Schema(
          {
            from: String,
            to: String,
            kind: String,
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    files: { type: [fileAnalysisSchema], default: [] },
    skillEvidence: { type: [skillEvidenceItemSchema], default: [] },
    questions: { type: [repoQuestionSchema], default: [] },
    aiSummary: { type: String, default: '' },
    aiSource: {
      type: String,
      enum: ['gemini', 'static_analyzer'],
      default: 'static_analyzer',
    },
    attributionNote: {
      type: String,
      default:
        'Detected code indicates repository contents only — it does not prove personal authorship or deep understanding until verified through assessment.',
    },
    incrementalStats: {
      analyzedFiles: { type: Number, default: 0 },
      skippedUnchangedFiles: { type: Number, default: 0 },
    },
    rateLimitRemaining: { type: Number, default: null },
    rateLimitResetAt: { type: Date, default: null },
    analyzedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

repositoryAnalysisSchema.index({ clientId: 1, repoFullName: 1 }, { unique: true });

export const RepositoryAnalysis =
  mongoose.models.RepositoryAnalysis ||
  mongoose.model('RepositoryAnalysis', repositoryAnalysisSchema);
