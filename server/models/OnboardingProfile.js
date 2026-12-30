import mongoose from 'mongoose';
import { clientIdField, defineModel, trimmedStringField } from './schemaHelpers.js';

const skillSchema = new mongoose.Schema(
  {
    name: trimmedStringField({ required: true, maxlength: 60 }),
    proficiency: {
      type: String,
      required: true,
      enum: ['familiar', 'working', 'proficient', 'advanced'],
      default: 'working',
    },
  },
  { _id: false },
);

const startingProfileSchema = new mongoose.Schema(
  {
    archetypeTitle: { type: String, required: true },
    headline: { type: String, required: true },
    horizonLabel: { type: String, required: true },
    nextStepTitle: { type: String, required: true },
    nextStepDescription: { type: String, required: true },
    estimatedMinutes: { type: Number, required: true },
    focusAreas: [{ type: String }],
    paceNote: { type: String, required: true },
    styleNote: { type: String, required: true },
    generatedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

export const OnboardingProfile = defineModel('OnboardingProfile', {
  clientId: clientIdField({ unique: true, trim: true }),
  status: {
    type: String,
    enum: ['draft', 'completed'],
    default: 'draft',
  },
  currentStep: {
    type: Number,
    min: 1,
    max: 6,
    default: 1,
  },
  profileType: {
    type: String,
    enum: ['student', 'professional'],
    default: 'student',
  },
  name: trimmedStringField({ maxlength: 80, defaultValue: '' }),
  email: trimmedStringField({ lowercase: true, maxlength: 120, defaultValue: '' }),
  studentInfo: {
    degree: trimmedStringField({ maxlength: 100, defaultValue: '' }),
    graduationYear: trimmedStringField({ maxlength: 12, defaultValue: '' }),
  },
  professionalInfo: {
    currentRole: trimmedStringField({ maxlength: 100, defaultValue: '' }),
    yearsExperience: trimmedStringField({ maxlength: 24, defaultValue: '' }),
  },
  resume: {
    filename: trimmedStringField({ maxlength: 160, defaultValue: '' }),
    summary: trimmedStringField({ maxlength: 2000, defaultValue: '' }),
    updatedAt: { type: Date, default: null },
  },
  projects: {
    type: [
      new mongoose.Schema(
        {
          id: { type: String, required: true },
          title: trimmedStringField({ required: true, maxlength: 120 }),
          description: trimmedStringField({ maxlength: 500, defaultValue: '' }),
          techStack: trimmedStringField({ maxlength: 180, defaultValue: '' }),
          url: trimmedStringField({ maxlength: 240, defaultValue: '' }),
        },
        { _id: false },
      ),
    ],
    default: [],
  },
  certifications: {
    type: [
      new mongoose.Schema(
        {
          id: { type: String, required: true },
          title: trimmedStringField({ required: true, maxlength: 140 }),
          issuer: trimmedStringField({ maxlength: 120, defaultValue: '' }),
          year: trimmedStringField({ maxlength: 12, defaultValue: '' }),
          credentialUrl: trimmedStringField({ maxlength: 240, defaultValue: '' }),
        },
        { _id: false },
      ),
    ],
    default: [],
  },
  github: {
    username: trimmedStringField({ maxlength: 80, defaultValue: '' }),
    encryptedToken: { type: String, default: '', select: false },
    tokenConnected: { type: Boolean, default: false },
    lastSyncedAt: { type: Date, default: null },
    publicReposCount: { type: Number, default: 0 },
    recentContributionsCount: { type: Number, default: 0 },
    detectedLanguages: { type: [String], default: [] },
    repositories: {
      type: [
        new mongoose.Schema(
          {
            name: String,
            fullName: String,
            description: String,
            language: String,
            htmlUrl: String,
            stars: Number,
            defaultBranch: String,
            detectedTech: [String],
            files: [
              new mongoose.Schema(
                {
                  path: String,
                  language: String,
                  excerpt: String,
                  size: Number,
                },
                { _id: false },
              ),
            ],
          },
          { _id: false },
        ),
      ],
      default: [],
    },
  },
  platformConnections: {
    linkedin: {
      status: { type: String, enum: ['disconnected', 'connected', 'manual', 'restricted'], default: 'disconnected' },
      profileUrl: { type: String, default: '' },
      headline: { type: String, default: '' },
      experience: [{ role: String, company: String, duration: String }],
      education: [{ school: String, degree: String, year: String }],
      claimedSkills: { type: [String], default: [] },
      note: { type: String, default: '' },
      lastSyncedAt: { type: Date, default: null },
    },
    hackerrank: {
      status: { type: String, enum: ['disconnected', 'connected', 'manual', 'restricted', 'error'], default: 'disconnected' },
      username: { type: String, default: '' },
      badges: [{ name: String, stars: Number }],
      verifiedSkills: { type: [String], default: [] },
      note: { type: String, default: '' },
      lastSyncedAt: { type: Date, default: null },
    },
    kaggle: {
      status: { type: String, enum: ['disconnected', 'connected', 'manual', 'restricted', 'error'], default: 'disconnected' },
      username: { type: String, default: '' },
      datasetsCount: { type: Number, default: null },
      notebooksCount: { type: Number, default: null },
      competitionsCount: { type: Number, default: null },
      highlightedWork: { type: [String], default: [] },
      note: { type: String, default: '' },
      lastSyncedAt: { type: Date, default: null },
    },
  },
  leetcode: {
    username: trimmedStringField({ maxlength: 80, defaultValue: '' }),
    lastSyncedAt: { type: Date, default: null },
    totalSolved: { type: Number, default: 0 },
    easySolved: { type: Number, default: 0 },
    mediumSolved: { type: Number, default: 0 },
    hardSolved: { type: Number, default: 0 },
    ranking: { type: Number, default: null },
    strongTopics: { type: [String], default: [] },
    weakTopics: { type: [String], default: [] },
  },
  learningMaterials: {
    type: [
      new mongoose.Schema(
        {
          id: { type: String, required: true },
          title: trimmedStringField({ required: true, maxlength: 160 }),
          filename: trimmedStringField({ maxlength: 160, defaultValue: '' }),
          content: { type: String, required: true, maxlength: 12000 },
          detectedTopics: { type: [String], default: [] },
          uploadedAt: { type: Date, default: Date.now },
        },
        { _id: false },
      ),
    ],
    default: [],
  },
  evidenceSkills: {
    type: [
      new mongoose.Schema(
        {
          name: trimmedStringField({ required: true }),
          tier: {
            type: String,
            enum: ['detected', 'demonstrated', 'verified'],
            default: 'detected',
          },
          sources: { type: [String], default: [] },
          lastScore: { type: Number, default: null },
          lastUpdatedAt: { type: Date, default: Date.now },
        },
        { _id: false },
      ),
    ],
    default: [],
  },
  goal: trimmedStringField({ defaultValue: '' }),
  journeyStage: trimmedStringField({ defaultValue: '' }),
  skills: {
    type: [skillSchema],
    default: [],
  },
  idealFuture: {
    targetRoles: {
      type: [String],
      default: [],
    },
    careerGoals: trimmedStringField({ maxlength: 800, defaultValue: '' }),
  },
  timeAvailability: {
    mode: {
      type: String,
      enum: ['daily', 'weekly'],
      default: 'weekly',
    },
    amount: {
      type: Number,
      default: 6,
    },
    unit: {
      type: String,
      enum: ['minutes', 'hours'],
      default: 'hours',
    },
    rhythm: {
      type: String,
      enum: ['mornings', 'evenings', 'weekends', 'flexible'],
      default: 'flexible',
    },
  },
  learningStyle: trimmedStringField({ defaultValue: '' }),
  startingProfile: {
    type: startingProfileSchema,
    default: undefined,
  },
  notificationPreferences: {
    dailyRecommendations: { type: Boolean, default: true },
    assessmentReminders: { type: Boolean, default: true },
    revisionReminders: { type: Boolean, default: true },
    repoEvidenceAlerts: { type: Boolean, default: true },
    completionAlerts: { type: Boolean, default: true },
    weeklySummaries: { type: Boolean, default: true },
    maxPerDay: { type: Number, min: 1, max: 10, default: 4 },
  },
  learningGoal: {
    weeklySessionsTarget: { type: Number, min: 1, max: 14, default: 4 },
    dailyMinutesTarget: { type: Number, min: 10, max: 240, default: 35 },
  },
  completedAt: {
    type: Date,
    default: undefined,
  },
});
