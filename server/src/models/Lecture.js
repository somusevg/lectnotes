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
  flashcards: { type: [flashcardSchema], default: [] },
  quiz: { type: [quizSchema], default: [] },
}, { timestamps: true });

lectureSchema.index({ user: 1, createdAt: -1 });
export const Lecture = mongoose.model('Lecture', lectureSchema);
