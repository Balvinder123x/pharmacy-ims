import * as authService from '../services/auth.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, created } from '../utils/apiResponse.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  created(res, result, 'Account created');
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  ok(res, result, 'Signed in');
});

export const me = asyncHandler(async (req, res) => {
  const profile = await authService.getProfile(req.user.id);
  ok(res, profile);
});

export const createStaff = asyncHandler(async (req, res) => {
  const user = await authService.createStaff(req.body);
  created(res, user, 'Staff account created');
});
