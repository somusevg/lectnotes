import { Router } from 'express';
import os from 'node:os';
import multer from 'multer';
import {
  deleteLecture,
  getLecture,
  getLectureProgress,
  listLectures,
  processAudio,
  processText,
  renameLecture,
  retryLecture,
  uploadConfig,
} from '../controllers/lectureController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validateAudioUpload } from '../utils/audioValidation.js';

const router = Router();
const upload = multer({
  dest: os.tmpdir(),
  ...uploadConfig,
  fileFilter(_req, file, callback) {
    try {
      validateAudioUpload(file);
      callback(null, true);
    } catch (error) {
      callback(error);
    }
  },
});

router.use(requireDatabase, requireAuth);
router.get('/', asyncHandler(listLectures));
router.post('/process', upload.single('audio'), asyncHandler(processAudio));
router.post('/from-text', asyncHandler(processText));
router.post('/:id/retry', asyncHandler(retryLecture));
router.get('/:id/progress', asyncHandler(getLectureProgress));
router.get('/:id', asyncHandler(getLecture));
router.patch('/:id', asyncHandler(renameLecture));
router.delete('/:id', asyncHandler(deleteLecture));

export default router;
