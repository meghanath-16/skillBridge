import mongoose from 'mongoose';

export const DIFFICULTY_LEVELS = ['foundational', 'intermediate', 'advanced'];
export const ASSESSMENT_TRACKS = ['knowledge', 'algorithm', 'development'];
export const AI_SOURCE_ENUM = ['gemini', 'source_analyzer', 'deterministic'];

export function clientIdField({ unique = false, trim = false } = {}) {
  const field = { type: String, required: true, index: true };
  if (unique) field.unique = true;
  if (trim) field.trim = true;
  return field;
}

export function difficultyField(defaultLevel) {
  if (defaultLevel !== undefined) {
    return { type: String, enum: DIFFICULTY_LEVELS, default: defaultLevel };
  }
  return { type: String, enum: DIFFICULTY_LEVELS, required: true };
}

export function trackField(defaultTrack) {
  if (defaultTrack !== undefined) {
    return { type: String, enum: ASSESSMENT_TRACKS, default: defaultTrack };
  }
  return { type: String, enum: ASSESSMENT_TRACKS, required: true };
}

export function aiSourceField(defaultSource = 'deterministic') {
  return { type: String, enum: AI_SOURCE_ENUM, default: defaultSource };
}

export function completedAtField() {
  return { type: Date, default: Date.now };
}

export function trimmedStringField({
  required = false,
  unique = false,
  index = false,
  lowercase = false,
  maxlength,
  defaultValue,
} = {}) {
  const field = { type: String, trim: true };
  if (required) field.required = true;
  if (unique) field.unique = true;
  if (index) field.index = true;
  if (lowercase) field.lowercase = true;
  if (maxlength !== undefined) field.maxlength = maxlength;
  if (defaultValue !== undefined) field.default = defaultValue;
  return field;
}

export function defineModel(name, definition, { configure, ...options } = {}) {
  const schema = new mongoose.Schema(definition, { timestamps: true, ...options });
  if (configure) configure(schema);
  return mongoose.models[name] || mongoose.model(name, schema);
}
