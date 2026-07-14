import { verifyToken } from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';

/** Verifies the Bearer token and attaches { id, role, name } to req.user. */
export const authenticate = (req, res, next) => {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) {
    return next(ApiError.unauthorized('Missing authentication token'));
  }

  try {
    req.user = verifyToken(header.slice(7));
    next();
  } catch {
    next(ApiError.unauthorized('Token is invalid or has expired'));
  }
};
