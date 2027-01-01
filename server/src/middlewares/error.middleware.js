const { ZodError } = require('zod');
const { logger } = require('../config/logger');

class ApiError extends Error {
  constructor(statusCode, code, message, field, details) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.field = field;
    this.details = details;
  }
}

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    data: null,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
    timestamp: new Date().toISOString(),
  });
}

function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected error occurred';
  let field = err.field;

  if (err instanceof ZodError || err?.name === 'ZodError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    const issues = Array.isArray(err.issues) ? err.issues : Array.isArray(err.errors) ? err.errors : [];
    const first = issues[0];
    message = first?.message || 'Invalid request payload';
    field = Array.isArray(first?.path) ? first.path.join('.') : undefined;
  } else if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_RESOURCE';
    const dupField = Object.keys(err.keyPattern || {})[0] || 'resource';
    message = `${dupField} already exists`;
    field = dupField;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Session expired or invalid token';
  } else if (err instanceof require('multer').MulterError) {
    statusCode = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    code = 'INVALID_UPLOAD';
    message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Image must be 5 MB or smaller.'
      : 'Upload a JPEG, PNG, WebP, or GIF image.';
  }

  if (statusCode >= 500) {
    logger.error(message, { path: req.originalUrl, stack: err.stack });
    message = 'An unexpected error occurred. Please try again.';
  }

  res.status(statusCode).json({
    success: false,
    data: null,
    error: {
      code,
      message,
      ...(field ? { field } : {}),
      ...(err.details ? { details: err.details } : {}),
    },
    timestamp: new Date().toISOString(),
  });
}

module.exports = { ApiError, asyncHandler, notFoundHandler, errorHandler };
