import { ApiError } from '../utils/ApiError.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Tiny hand-rolled validator. A library (zod/joi) would be the production
 * choice; this keeps the dependency list short and the behaviour explainable.
 *
 * rules: { field: { required, type, min, max, email, enum } }
 */
export const validateBody = (rules) => (req, res, next) => {
  const errors = [];

  for (const [field, rule] of Object.entries(rules)) {
    const value = req.body[field];
    const isEmpty = value === undefined || value === null || value === '';

    if (rule.required && isEmpty) {
      errors.push(`${field} is required`);
      continue;
    }
    if (isEmpty) continue;

    if (rule.type === 'number' && Number.isNaN(Number(value))) {
      errors.push(`${field} must be a number`);
      continue;
    }
    if (rule.type === 'number') {
      const numeric = Number(value);
      if (rule.min !== undefined && numeric < rule.min) errors.push(`${field} must be at least ${rule.min}`);
      if (rule.max !== undefined && numeric > rule.max) errors.push(`${field} must be at most ${rule.max}`);
    }
    if (rule.type === 'string' || rule.type === undefined) {
      const text = String(value);
      if (rule.min !== undefined && text.length < rule.min) errors.push(`${field} must be at least ${rule.min} characters`);
      if (rule.max !== undefined && text.length > rule.max) errors.push(`${field} must be at most ${rule.max} characters`);
    }
    if (rule.email && !EMAIL_PATTERN.test(String(value))) errors.push(`${field} must be a valid email`);
    if (rule.enum && !rule.enum.includes(value)) errors.push(`${field} must be one of: ${rule.enum.join(', ')}`);
  }

  if (errors.length) return next(ApiError.badRequest(errors.join('. ')));
  next();
};
