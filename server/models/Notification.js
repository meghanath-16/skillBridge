import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true, index: true },
    type: {
      type: String,
      enum: [
        'daily_recommendation',
        'assessment_reminder',
        'revision_reminder',
        'repo_evidence',
        'analysis_complete',
        'assessment_complete',
        'weekly_summary',
        'goal_milestone',
      ],
      required: true,
    },
    dedupeKey: { type: String, default: '' },
    priority: {
      type: String,
      enum: ['low', 'normal', 'high'],
      default: 'normal',
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    body: { type: String, required: true, trim: true, maxlength: 420 },
    actionLabel: { type: String, default: 'Open', maxlength: 48 },
    actionPath: { type: String, default: '/dashboard', maxlength: 160 },
    read: { type: Boolean, default: false },
    dismissed: { type: Boolean, default: false },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

notificationSchema.index({ clientId: 1, dismissed: 1, createdAt: -1 });
notificationSchema.index(
  { clientId: 1, dedupeKey: 1 },
  { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string', $gt: '' } } },
);

export const Notification =
  mongoose.models.Notification ||
  mongoose.model('Notification', notificationSchema);
