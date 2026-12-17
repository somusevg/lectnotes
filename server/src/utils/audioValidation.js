import path from 'node:path';
import { HttpError } from './httpError.js';

export const allowedAudioExtensions = new Set([
  '.wav', '.mp3', '.ogg', '.opus', '.flac', '.aac', '.mp4', '.m4a', '.mkv', '.webm', '.avi', '.mov',
]);

export const allowedAudioMimeTypes = new Set([
  'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/m4a', 'audio/aac',
  'audio/wav', 'audio/x-wav', 'audio/webm', 'audio/ogg', 'audio/opus', 'audio/flac',
  'video/mp4', 'video/webm', 'video/x-matroska', 'video/x-msvideo', 'video/quicktime',
  'application/ogg', 'application/octet-stream',
]);

export function validateAudioUpload(file) {
  const extension = path.extname(file?.originalname || '').toLowerCase();
  if (!allowedAudioExtensions.has(extension) || !allowedAudioMimeTypes.has(file?.mimetype)) {
    throw new HttpError(415, 'Unsupported file type. Use WAV, MP3, OGG, Opus, FLAC, AAC, MP4, M4A, MKV, WebM, AVI, or MOV.', 'UNSUPPORTED_AUDIO_TYPE');
  }
  return true;
}
