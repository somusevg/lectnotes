import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import ffmpeg from 'ffmpeg-static';
import { transcribeAudio, generateStudyPack } from './aiService.js';
import { normalizeStudyPack } from '../utils/studyPack.js';

const run = promisify(execFile);

export async function transcribeLong(file, language, noiseFilter) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'ln-'));
  try {
    await run(ffmpeg, ['-i', file, '-vn', '-ac', '1', '-ar', '16000', '-b:a', '48k', '-f', 'segment', '-segment_time', '600', path.join(dir, '%04d.mp3')], { maxBuffer: 20e6 });
    const parts = [];
    let detected = null;
    for (const name of (await readdir(dir)).sort()) {
      try {
        const out = await transcribeAudio({ buffer: await readFile(path.join(dir, name)), mimeType: 'audio/mpeg', filename: name, language, noiseFilter });
        parts.push(out.transcript);
        detected ||= out.detectedLanguage;
      } catch (error) {
        if (error.code !== 'EMPTY_TRANSCRIPT') throw error;
      }
    }
    if (!parts.length) throw new Error('No speech was detected.');
    return { transcript: parts.join(' '), detected };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export const splitText = (text, size = 60000) =>
  (text.match(new RegExp(`[\\s\\S]{1,${size}}(?=\\s|$)|[\\s\\S]{1,${size}}`, 'g')) || []).filter((c) => c.trim().length >= 20);

const mix = (lists) => Array.from({ length: Math.max(0, ...lists.map((l) => l.length)) }, (_, i) => lists.map((l) => l[i]).filter(Boolean)).flat();

export async function studyLong(text, language) {
  const packs = [];
  for (const chunk of splitText(text)) packs.push(await generateStudyPack(chunk, language));
  if (packs.length === 1) return packs[0];
  return normalizeStudyPack({
    summary: {
      overview: packs.map((p) => p.summary.overview).join(' '),
      keyPoints: mix(packs.map((p) => p.summary.keyPoints)),
      takeaways: mix(packs.map((p) => p.summary.takeaways)),
    },
    importantTerms: mix(packs.map((p) => p.importantTerms)),
    flashcards: mix(packs.map((p) => p.flashcards)),
    quiz: mix(packs.map((p) => p.quiz)),
  });
}
