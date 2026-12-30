import mongoose from 'mongoose';

const milestoneSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    kind: {
      type: String,
      enum: ['lesson', 'project', 'practice', 'reading'],
      default: 'lesson',
    },
    estimatedMinutes: { type: Number, default: 35 },
    skillFocus: { type: String, default: '' },
    status: {
      type: String,
      enum: ['completed', 'current', 'upcoming'],
      default: 'upcoming',
    },
    completedAt: { type: Date, default: null },
  },
  { _id: false },
);

const destinationSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    order: { type: Number, required: true },
    title: { type: String, required: true },
    shortLabel: { type: String, required: true },
    visualKey: { type: String, required: true },
    tagline: { type: String, required: true },
    description: { type: String, required: true },
    status: {
      type: String,
      enum: ['completed', 'current', 'upcoming'],
      default: 'upcoming',
    },
    requiredSkills: [{ type: String }],
    milestones: { type: [milestoneSchema], default: [] },
    assessment: {
      title: { type: String, required: true },
      description: { type: String, required: true },
      status: {
        type: String,
        enum: ['not_started', 'in_review', 'completed'],
        default: 'not_started',
      },
      outcome: { type: String, default: '' },
      completedAt: { type: Date, default: null },
    },
  },
  { _id: false },
);

const growthEventSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    date: { type: Date, default: Date.now },
    skillName: { type: String, required: true },
    fromLevel: { type: String, required: true },
    toLevel: { type: String, required: true },
    numericScore: { type: Number, required: true, min: 1, max: 4 },
    reason: { type: String, required: true },
  },
  { _id: false },
);

const achievementSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    date: { type: Date, default: Date.now },
    kind: {
      type: String,
      enum: ['atlas', 'milestone', 'destination', 'assessment'],
      default: 'milestone',
    },
    title: { type: String, required: true },
    detail: { type: String, required: true },
  },
  { _id: false },
);

const careerJourneySchema = new mongoose.Schema(
  {
    clientId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    targetCareer: { type: String, required: true },
    trackKey: { type: String, default: 'software' },
    destinations: { type: [destinationSchema], default: [] },
    growthHistory: { type: [growthEventSchema], default: [] },
    achievements: { type: [achievementSchema], default: [] },
    completedLearningItems: { type: [String], default: [] },
    learnedLog: {
      type: [
        new mongoose.Schema(
          {
            id: { type: String, required: true },
            topic: { type: String, required: true, trim: true, maxlength: 120 },
            note: { type: String, trim: true, maxlength: 500, default: '' },
            goalTag: { type: String, trim: true, maxlength: 80, default: '' },
            date: { type: Date, default: Date.now },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    lastUnlockedDestinationId: { type: String, default: null },
  },
  {
    timestamps: true,
  },
);

export const CareerJourney =
  mongoose.models.CareerJourney ||
  mongoose.model('CareerJourney', careerJourneySchema);
