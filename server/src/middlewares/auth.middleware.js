const User = require('../models/User.model');
const { verifyAccessToken } = require('../services/token.service');
const { ApiError, asyncHandler } = require('./error.middleware');

const AUTH_CACHE_TTL_MS = 3000;
const authUserCache = new Map();

function invalidateAuthCache(userId) {
  if (userId) authUserCache.delete(String(userId));
}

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

  const cacheKey = payload.sub;
  const cached = authUserCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    req.user = cached.user;
    return next();
  }

  const user = await User.findById(payload.sub)
    .select('-subscriptionUsage.history -fcmTokens')
    .lean();
  if (!user) {
    throw new ApiError(401, 'UNAUTHORIZED', 'User account not found');
  }

  if (authUserCache.size > 500) authUserCache.clear();
  authUserCache.set(cacheKey, { user, expiresAt: Date.now() + AUTH_CACHE_TTL_MS });

  req.user = user;
  next();
});

module.exports = { requireAuth, invalidateAuthCache };
