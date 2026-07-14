import * as categoryModel from '../models/category.model.js';
import { ApiError } from '../utils/ApiError.js';

export const listCategories = () => categoryModel.findAll();

export const createCategory = async (data) => {
  const id = await categoryModel.insert(data);
  return { id, ...data };
};

export const updateCategory = async (id, data) => {
  const affected = await categoryModel.update(id, data);
  if (!affected) throw ApiError.notFound('Category not found');
  return { id: Number(id), ...data };
};

export const deleteCategory = async (id) => {
  const affected = await categoryModel.remove(id);
  if (!affected) throw ApiError.notFound('Category not found');
};
