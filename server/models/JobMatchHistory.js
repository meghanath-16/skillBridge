import { clientIdField, defineModel, trimmedStringField } from './schemaHelpers.js';

export const JobMatchHistory = defineModel('JobMatchHistory', {
  clientId: clientIdField(),
  roleTitle: trimmedStringField({ maxlength: 120, defaultValue: 'Target Role' }),
  company: trimmedStringField({ maxlength: 120, defaultValue: '' }),
  descriptionSnippet: { type: String, default: '', maxlength: 400 },
  strongMatches: [{ name: String, userLevel: String }],
  partialMatches: [{ name: String, userLevel: String, note: String }],
  missingSkills: [{ name: String, priority: String, rationale: String }],
  importantRequirements: [String],
  recommendations: [{ title: String, detail: String, actionPath: String }],
});
