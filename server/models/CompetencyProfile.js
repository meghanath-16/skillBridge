import mongoose from 'mongoose';
import { clientIdField, defineModel, difficultyField } from './schemaHelpers.js';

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

export const CompetencyProfile = defineModel('CompetencyProfile', {
  clientId: clientIdField({ unique: true }),
  competencies: {
    conceptual: { type: competencyScoreSchema, default: () => ({}) },
    codeComprehension: { type: competencyScoreSchema, default: () => ({}) },
    dsa: { type: competencyScoreSchema, default: () => ({}) },
    implementation: { type: competencyScoreSchema, default: () => ({}) },
    debugging: { type: competencyScoreSchema, default: () => ({}) },
    architecture: { type: competencyScoreSchema, default: () => ({}) },
  },
  adaptiveDifficulty: {
    knowledge: difficultyField('foundational'),
    algorithm: difficultyField('foundational'),
    development: difficultyField('foundational'),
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
});
