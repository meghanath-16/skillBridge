import mongoose from 'mongoose';
import { clientIdField, defineModel, trimmedStringField } from './schemaHelpers.js';

export const Notification = defineModel(
  'Notification',
  {
    clientId: clientIdField(),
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
    title: trimmedStringField({ required: true, maxlength: 140 }),
    body: trimmedStringField({ required: true, maxlength: 420 }),
    actionLabel: { type: String, default: 'Open', maxlength: 48 },
    actionPath: { type: String, default: '/dashboard', maxlength: 160 },
    read: { type: Boolean, default: false },
    dismissed: { type: Boolean, default: false },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    configure(schema) {
      schema.index({ clientId: 1, dismissed: 1, createdAt: -1 });
      schema.index(
        { clientId: 1, dedupeKey: 1 },
        { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string', $gt: '' } } },
      );
    },
  },
);
