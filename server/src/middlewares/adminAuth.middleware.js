import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError, asyncHandler } from './error.middleware.js';

const requireAdmin = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Admin Bearer token required');
  }

  const token = header.slice(7).trim();
  let payload;
  try {
    payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
  } catch {
    throw new ApiError(401, 'UNAUTHORIZED', 'Invalid or expired admin token');
  }

  if (payload.type !== 'admin_access') {
    throw new ApiError(403, 'FORBIDDEN', 'Admin access required');
  }

  req.admin = {
    id: payload.adminId,
    email: payload.email,
    role: payload.role || 'Super admin',
  };
  next();
});

export { requireAdmin };