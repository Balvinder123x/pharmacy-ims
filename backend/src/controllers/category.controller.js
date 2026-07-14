import * as categoryService from '../services/category.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, created } from '../utils/apiResponse.js';

export const list = asyncHandler(async (req, res) => {
  ok(res, await categoryService.listCategories());
});

export const create = asyncHandler(async (req, res) => {
  created(res, await categoryService.createCategory(req.body), 'Category added');
});

export const update = asyncHandler(async (req, res) => {
  ok(res, await categoryService.updateCategory(req.params.id, req.body), 'Category updated');
});

export const remove = asyncHandler(async (req, res) => {
  await categoryService.deleteCategory(req.params.id);
  ok(res, null, 'Category deleted');
});
