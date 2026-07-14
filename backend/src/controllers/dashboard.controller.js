import * as dashboardService from '../services/dashboard.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/apiResponse.js';

export const summary = asyncHandler(async (req, res) => {
  ok(res, await dashboardService.getDashboard());
});
