import mongoose from 'mongoose';

const competencyScoreSchema = new mongoose.Schema(
  {
    score: { type: Number, default: null },
    attemptsCount: { type: Number, default: 0 },
    lastEvidenceAt: { type: Date, default: null },
    trend: {
      type: String,
      enum: ['improving', 'steady', 'needs_focus', 'unassessed'],
      default: 'unassessed',
    },
  },
  { _id: false },
);

const competencyProfileSchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true, unique: true, index: true },
    competencies: {
      conceptual: { type: competencyScoreSchema, default: () => ({}) },
      codeComprehension: { type: competencyScoreSchema, default: () => ({}) },
      dsa: { type: competencyScoreSchema, default: () => ({}) },
      implementation: { type: competencyScoreSchema, default: () => ({}) },
      debugging: { type: competencyScoreSchema, default: () => ({}) },
      architecture: { type: competencyScoreSchema, default: () => ({}) },
    },
    adaptiveDifficulty: {
      knowledge: {
        type: String,
        enum: ['foundational', 'intermediate', 'advanced'],
        default: 'foundational',
      },
      algorithm: {
        type: String,
        enum: ['foundational', 'intermediate', 'advanced'],
        default: 'foundational',
      },
      development: {
        type: String,
        enum: ['foundational', 'intermediate', 'advanced'],
        default: 'foundational',
      },
    },
    weaknesses: {
      type: [
        new mongoose.Schema(
          {
            label: String,
            competency: String,
            source: String,
            detectedAt: { type: Date, default: Date.now },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    totalEvaluations: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const CompetencyProfile =
  mongoose.models.CompetencyProfile ||
  mongoose.model('CompetencyProfile', competencyProfileSchema);
