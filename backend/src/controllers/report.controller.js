import * as reportService from '../services/report.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/apiResponse.js';
import { sendCsv } from '../utils/csv.js';

export const sales = asyncHandler(async (req, res) => {
  ok(res, await reportService.getSalesReport(req.query));
});

export const inventory = asyncHandler(async (req, res) => {
  ok(res, await reportService.getInventoryReport());
});

export const salesCsv = asyncHandler(async (req, res) => {
  const { filename, csv } = await reportService.buildSalesCsv(req.query);
  sendCsv(res, filename, csv);
});

export const inventoryCsv = asyncHandler(async (req, res) => {
  const { filename, csv } = await reportService.buildInventoryCsv();
  sendCsv(res, filename, csv);
});
