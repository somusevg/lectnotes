import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAudioUpload } from '../src/utils/audioValidation.js';

test('accepts common audio upload formats', () => {
  assert.equal(validateAudioUpload({ originalname: 'class.mp3', mimetype: 'audio/mpeg' }), true);
  assert.equal(validateAudioUpload({ originalname: 'class.m4a', mimetype: 'audio/x-m4a' }), true);
  assert.equal(validateAudioUpload({ originalname: 'class.mp4', mimetype: 'video/mp4' }), true);
});

test('rejects unsupported extensions and mismatched MIME types', () => {
  assert.throws(() => validateAudioUpload({ originalname: 'payload.exe', mimetype: 'application/octet-stream' }), (error) => error.status === 415);
  assert.throws(() => validateAudioUpload({ originalname: 'class.wav', mimetype: 'text/plain' }), (error) => error.status === 415);
});
