import { clientIdField, defineModel, trimmedStringField } from './schemaHelpers.js';

export const User = defineModel('User', {
  name: trimmedStringField({ required: true, maxlength: 80 }),
  email: trimmedStringField({
    required: true,
    unique: true,
    lowercase: true,
    index: true,
  }),
  passwordHash: { type: String, required: true },
  clientId: clientIdField({ unique: true }),
  profileType: {
    type: String,
    enum: ['student', 'professional'],
    default: 'student',
  },
});
