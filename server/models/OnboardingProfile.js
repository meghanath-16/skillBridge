import mongoose from 'mongoose';

const skillSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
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

const onboardingProfileSchema = new mongoose.Schema(
  {
    clientId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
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
    name: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 120,
      default: '',
    },
    studentInfo: {
      degree: { type: String, trim: true, maxlength: 100, default: '' },
      graduationYear: { type: String, trim: true, maxlength: 12, default: '' },
    },
    professionalInfo: {
      currentRole: { type: String, trim: true, maxlength: 100, default: '' },
      yearsExperience: { type: String, trim: true, maxlength: 24, default: '' },
    },
    resume: {
      filename: { type: String, trim: true, maxlength: 160, default: '' },
      summary: { type: String, trim: true, maxlength: 2000, default: '' },
      updatedAt: { type: Date, default: null },
    },
    projects: {
      type: [
        new mongoose.Schema(
          {
            id: { type: String, required: true },
            title: { type: String, required: true, trim: true, maxlength: 120 },
            description: { type: String, trim: true, maxlength: 500, default: '' },
            techStack: { type: String, trim: true, maxlength: 180, default: '' },
            url: { type: String, trim: true, maxlength: 240, default: '' },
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
            title: { type: String, required: true, trim: true, maxlength: 140 },
            issuer: { type: String, trim: true, maxlength: 120, default: '' },
            year: { type: String, trim: true, maxlength: 12, default: '' },
            credentialUrl: { type: String, trim: true, maxlength: 240, default: '' },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    github: {
      username: { type: String, trim: true, maxlength: 80, default: '' },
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
      username: { type: String, trim: true, maxlength: 80, default: '' },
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
            title: { type: String, required: true, trim: true, maxlength: 160 },
            filename: { type: String, trim: true, maxlength: 160, default: '' },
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
            name: { type: String, required: true, trim: true },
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
    goal: {
      type: String,
      trim: true,
      default: '',
    },
    journeyStage: {
      type: String,
      trim: true,
      default: '',
    },
    skills: {
      type: [skillSchema],
      default: [],
    },
    idealFuture: {
      targetRoles: {
        type: [String],
        default: [],
      },
      careerGoals: {
        type: String,
        trim: true,
        maxlength: 800,
        default: '',
      },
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
    learningStyle: {
      type: String,
      trim: true,
      default: '',
    },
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
  },
  {
    timestamps: true,
  },
);

export const OnboardingProfile =
  mongoose.models.OnboardingProfile ||
  mongoose.model('OnboardingProfile', onboardingProfileSchema);
