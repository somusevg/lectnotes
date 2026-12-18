import mongoose from 'mongoose';

const termSchema = new mongoose.Schema({
  term: { type: String, required: true, trim: true },
  definition: { type: String, required: true, trim: true },
}, { _id: false });

const flashcardSchema = new mongoose.Schema({
  question: { type: String, required: true, trim: true },
  answer: { type: String, required: true, trim: true },
}, { _id: false });

const quizSchema = new mongoose.Schema({
  question: { type: String, required: true, trim: true },
  options: { type: [String], required: true },
  answerIndex: { type: Number, required: true, min: 0 },
  explanation: { type: String, default: '' },
}, { _id: false });

const visualNodeSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true },
  relation: { type: String, default: '', trim: true },
  detail: { type: String, required: true, trim: true },
}, { _id: false });

const visualSchema = new mongoose.Schema({
  title: { type: String, default: '' },
  core: { type: String, default: '' },
  nodes: { type: [visualNodeSchema], default: [] },
}, { _id: false });

const processingProgressSchema = new mongoose.Schema({
  stage: { type: String, enum: ['queued', 'preparing', 'transcribing', 'summarizing', 'saving', 'ready', 'failed'], default: 'queued' },
  completed: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  startedAt: { type: Date, default: Date.now },
  stageStartedAt: { type: Date, default: Date.now },
  lastUpdatedAt: { type: Date, default: Date.now },
}, { _id: false });

const lectureSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  source: { type: String, enum: ['audio', 'text'], required: true },
  language: { type: String, default: 'auto', maxlength: 12 },
  transcript: { type: String, default: '' },
  status: { type: String, enum: ['processing', 'ready', 'failed'], default: 'ready' },
  error: { type: String, default: '' },
  summary: {
    overview: { type: String, default: '' },
    keyPoints: { type: [String], default: [] },
    takeaways: { type: [String], default: [] },
  },
  importantTerms: { type: [termSchema], default: [] },
  visual: { type: visualSchema, default: () => ({}) },
  flashcards: { type: [flashcardSchema], default: [] },
  quiz: { type: [quizSchema], default: [] },
  processingProgress: { type: processingProgressSchema, default: () => ({}) },
}, { timestamps: true });

lectureSchema.index({ user: 1, createdAt: -1 });
export const Lecture = mongoose.model('Lecture', lectureSchema);
