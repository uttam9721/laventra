const User = require('../models/User.model');
const { verifyAccessToken } = require('../services/token.service');
const { ApiError, asyncHandler } = require('./error.middleware');

const requireAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Authorization Bearer token required');
  }

  const token = header.slice(7).trim();
  const payload = verifyAccessToken(token);
  if (payload.type !== 'access' || typeof payload.sub !== 'string') {
    throw new ApiError(401, 'UNAUTHORIZED', 'Access token is invalid');
  }
  const user = await User.findById(payload.sub);
  if (!user) {
    throw new ApiError(401, 'UNAUTHORIZED', 'User account not found');
  }

  req.user = user;
  next();
});

module.exports = { requireAuth };
