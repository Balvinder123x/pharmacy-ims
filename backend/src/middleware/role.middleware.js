import { ApiError } from '../utils/ApiError.js';

/**
 * Route-level authorisation. Must run AFTER `authenticate`.
 * Usage: router.post('/', authenticate, authorize(ROLES.ADMIN), handler)
 */
export const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!allowedRoles.includes(req.user.role)) {
    return next(ApiError.forbidden(`Requires role: ${allowedRoles.join(' or ')}`));
  }
  next();
};
