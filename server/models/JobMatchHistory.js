import mongoose from 'mongoose';

const jobMatchHistorySchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true, index: true },
    roleTitle: { type: String, default: 'Target Role', trim: true, maxlength: 120 },
    company: { type: String, default: '', trim: true, maxlength: 120 },
    descriptionSnippet: { type: String, default: '', maxlength: 400 },
    strongMatches: [{ name: String, userLevel: String }],
    partialMatches: [{ name: String, userLevel: String, note: String }],
    missingSkills: [{ name: String, priority: String, rationale: String }],
    importantRequirements: [String],
    recommendations: [{ title: String, detail: String, actionPath: String }],
  },
  { timestamps: true },
);

export const JobMatchHistory =
  mongoose.models.JobMatchHistory ||
  mongoose.model('JobMatchHistory', jobMatchHistorySchema);
