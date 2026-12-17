import multer from 'multer';
import { ZodError } from 'zod';
import { HttpError } from '../utils/httpError.js';

export function notFound(_req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'The requested endpoint was not found.' } });
}

export function errorHandler(error, _req, res, _next) {
  if (res.headersSent) return;

  if (error instanceof ZodError) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: error.issues?.[0]?.message || 'Please check the submitted information.',
        details: error.issues?.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
      },
    });
  }

  if (error instanceof multer.MulterError) {
    const isLarge = error.code === 'LIMIT_FILE_SIZE';
    return res.status(isLarge ? 413 : 400).json({
      error: {
        code: isLarge ? 'AUDIO_TOO_LARGE' : 'UPLOAD_ERROR',
        message: isLarge ? 'The audio file exceeds the upload size limit.' : error.message,
      },
    });
  }

  if (error instanceof HttpError || Number.isInteger(error.status)) {
    return res.status(error.status || 500).json({
      error: { code: error.code || 'REQUEST_FAILED', message: error.message || 'The request could not be completed.' },
    });
  }

  if (error?.name === 'CastError') {
    return res.status(400).json({ error: { code: 'INVALID_ID', message: 'The requested record ID is invalid.' } });
  }

  if (error?.code === 11000) {
    return res.status(409).json({ error: { code: 'DUPLICATE_RESOURCE', message: 'An account with this email already exists.' } });
  }

  console.error('[api:error]', error);
  return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' } });
}
