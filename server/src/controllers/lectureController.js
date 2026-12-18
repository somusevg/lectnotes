import path from 'node:path';
import { z } from 'zod';
import { env } from '../config/env.js';
import { Lecture } from '../models/Lecture.js';
import { rm } from 'node:fs/promises';
import { User } from '../models/User.js';
import { transcribeLong, studyLong } from '../services/pipeline.js';
import { HttpError } from '../utils/httpError.js';

const languageSchema = z.enum(['auto', 'en', 'hi', 'mr']).default('auto');
const titleSchema = z.string().trim().min(1).max(120);
const textSchema = z.object({
  title: z.string().trim().max(120).optional(),
  language: languageSchema,
  transcript: z.string().trim().min(20, 'Paste at least 20 characters of lecture notes or transcript.').max(100_000),
});
const updateSchema = z.object({ title: titleSchema });

const languageNames = { auto: 'auto', en: 'English', hi: 'Hindi', mr: 'Marathi' };

function safeTitle(value) {
  const cleaned = String(value || 'Untitled lecture').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
  return (cleaned || 'Untitled lecture').slice(0, 120);
}

function mapLecture(lecture, includeTranscript = false) {
  const data = lecture.toObject ? lecture.toObject() : lecture;
  return {
    id: String(data._id || data.id),
    title: data.title,
    source: data.source,
    status: data.status,
    error: data.error,
    language: data.language,
    summary: data.summary,
    importantTerms: data.importantTerms,
    visual: data.visual,
    flashcards: data.flashcards,
    quiz: data.quiz,
    processingProgress: data.processingProgress,
    ...(includeTranscript ? { transcript: data.transcript } : {}),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

const active = new Set();

async function reserve(userId) {
  if (active.has(userId) || active.size >= 2) throw new HttpError(429, 'A lecture is already processing. Try again shortly.', 'BUSY');
  active.add(userId);
  const day = new Date().toISOString().slice(0, 10);
  await User.updateOne({ _id: userId, quotaDay: { $ne: day } }, { quotaDay: day, quotaCount: 0 });
  const used = await User.updateOne({ _id: userId, quotaCount: { $lt: env.dailyQuota } }, { $inc: { quotaCount: 1 } });
  if (!used.modifiedCount) {
    active.delete(userId);
    throw new HttpError(429, 'Daily lecture limit reached. Try again tomorrow.', 'QUOTA');
  }
}

async function runJob(lecture, userId, audio) {
  const reportProgress = async ({ stage, completed = 0, total = 0 }) => {
    const now = new Date();
    const previous = lecture.processingProgress?.toObject?.() || lecture.processingProgress || {};
    lecture.processingProgress = {
      stage,
      completed,
      total,
      startedAt: previous.startedAt || lecture.createdAt || now,
      stageStartedAt: previous.stage === stage ? previous.stageStartedAt || now : now,
      lastUpdatedAt: now,
    };
    await lecture.save();
  };

  try {
    if (audio) {
      const out = await transcribeLong(audio.path, audio.language, audio.noiseFilter, reportProgress);
      lecture.transcript = out.transcript;
      if (audio.language === 'auto' && out.detected) lecture.language = out.detected.slice(0, 12);
      await lecture.save();
    }
    const code = lecture.language.toLowerCase().split('-')[0];
    const pack = await studyLong(lecture.transcript, languageNames[code] || 'auto', reportProgress);
    await reportProgress({ stage: 'saving', completed: 0, total: 0 });
    Object.assign(lecture, pack, { status: 'ready', error: '' });
    lecture.processingProgress = { ...lecture.processingProgress.toObject(), stage: 'ready', completed: 1, total: 1, lastUpdatedAt: new Date() };
    await lecture.save();
  } catch (error) {
    console.error('[job]', lecture.id, error.message);
    await Lecture.updateOne({ _id: lecture._id, user: userId }, {
      status: 'failed',
      error: error.status ? error.message : 'Processing failed. Please retry.',
      'processingProgress.stage': 'failed',
      'processingProgress.lastUpdatedAt': new Date(),
    });
  } finally {
    active.delete(userId);
    if (audio) await rm(audio.path, { force: true });
  }
}

async function start(req, res, fields, audio) {
  await reserve(req.user.id);
  let lecture;
  try {
    const now = new Date();
    lecture = await Lecture.create({
      ...fields,
      user: req.user.id,
      title: safeTitle(fields.title),
      status: 'processing',
      processingProgress: {
        stage: audio ? 'preparing' : 'summarizing',
        completed: 0,
        total: 0,
        startedAt: now,
        stageStartedAt: now,
        lastUpdatedAt: now,
      },
    });
  } catch (error) {
    active.delete(req.user.id);
    throw error;
  }
  runJob(lecture, req.user.id, audio).catch((error) => console.error('[job]', error));
  res.status(202).json({ lecture: mapLecture(lecture, true) });
}

export async function processAudio(req, res) {
  if (!req.file) throw new HttpError(400, 'Choose an audio file before starting.', 'AUDIO_REQUIRED');
  try {
    const language = languageSchema.parse(req.body.language || 'auto');
    const name = req.file.originalname;
    const title = req.body.title ? titleSchema.parse(req.body.title) : path.basename(name, path.extname(name));
    await start(req, res, { title, source: 'audio', language }, { path: req.file.path, language, noiseFilter: req.body.noiseFilter === 'true' });
  } catch (error) {
    await rm(req.file.path, { force: true });
    throw error;
  }
}

export async function processText(req, res) {
  const data = textSchema.parse(req.body);
  await start(req, res, { title: data.title || 'Pasted lecture notes', source: 'text', language: data.language, transcript: data.transcript });
}

export async function retryLecture(req, res) {
  const lecture = await Lecture.findOne({ _id: req.params.id, user: req.user.id, status: 'failed' });
  if (!lecture?.transcript) throw new HttpError(409, 'Nothing to retry. Upload the recording again.', 'NO_RETRY');
  await reserve(req.user.id);
  lecture.status = 'processing';
  const now = new Date();
  lecture.processingProgress = { stage: 'summarizing', completed: 0, total: 0, startedAt: now, stageStartedAt: now, lastUpdatedAt: now };
  await lecture.save().catch((error) => { active.delete(req.user.id); throw error; });
  runJob(lecture, req.user.id).catch((error) => console.error('[job]', error));
  res.status(202).json({ lecture: mapLecture(lecture, true) });
}

export async function listLectures(req, res) {
  const page = Math.max(Math.floor(Number(req.query.page)) || 1, 1);
  const found = await Lecture.find({ user: req.user.id }).sort({ createdAt: -1 }).skip((page - 1) * 30).limit(31);
  res.json({
    hasMore: found.length > 30,
    lectures: found.slice(0, 30).map((l) => ({ id: l.id, title: l.title, source: l.source, language: l.language, overview: l.status === 'ready' ? l.summary?.overview : l.status, flashcardCount: l.flashcards.length, createdAt: l.createdAt, updatedAt: l.updatedAt })),
  });
}

export async function getLecture(req, res) {
  const lecture = await Lecture.findOne({ _id: req.params.id, user: req.user.id });
  if (!lecture) throw new HttpError(404, 'Lecture not found.', 'LECTURE_NOT_FOUND');
  res.json({ lecture: mapLecture(lecture, true) });
}

export async function getLectureProgress(req, res) {
  const lecture = await Lecture.findOne({ _id: req.params.id, user: req.user.id })
    .select('title source status error processingProgress createdAt');
  if (!lecture) throw new HttpError(404, 'Lecture not found.', 'LECTURE_NOT_FOUND');
  res.json({
    lecture: {
      id: String(lecture._id),
      title: lecture.title,
      source: lecture.source,
      status: lecture.status,
      error: lecture.error,
      processingProgress: lecture.processingProgress,
      createdAt: lecture.createdAt,
    },
  });
}

export async function renameLecture(req, res) {
  const { title } = updateSchema.parse(req.body);
  const lecture = await Lecture.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: { title: safeTitle(title) } },
    { new: true, runValidators: true },
  );
  if (!lecture) throw new HttpError(404, 'Lecture not found.', 'LECTURE_NOT_FOUND');
  res.json({ lecture: mapLecture(lecture, true) });
}

export async function deleteLecture(req, res) {
  const lecture = await Lecture.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!lecture) throw new HttpError(404, 'Lecture not found.', 'LECTURE_NOT_FOUND');
  res.json({ message: 'Lecture deleted.' });
}

export const uploadConfig = {
  limits: { fileSize: env.maxAudioMb * 1024 * 1024, files: 1 },
};
