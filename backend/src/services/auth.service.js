import bcrypt from 'bcryptjs';
import * as userModel from '../models/user.model.js';
import { withTransaction } from '../config/db.js';
import { signToken } from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';
import { ROLES } from '../config/constants.js';

const SALT_ROUNDS = 10;

const toPublicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});

/**
 * Public sign-up always creates a CUSTOMER. Staff accounts are created by an
 * admin through /api/auth/staff, so a stranger cannot self-promote by sending
 * `{ "role": "ADMIN" }` in the request body.
 */
export const register = async ({ name, email, password, phone, address }) => {
  if (await userModel.findByEmail(email)) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const userId = await withTransaction(async (conn) => {
    const roleId = await userModel.findRoleIdByName(ROLES.CUSTOMER, conn);
    const id = await userModel.insertUser({ name, email, passwordHash, roleId }, conn);
    await userModel.insertCustomerProfile({ userId: id, phone, address }, conn);
    return id;
  });

  const user = await userModel.findById(userId);
  return { user: toPublicUser(user), token: signToken({ id: user.id, role: user.role, name: user.name }) };
};

/** Admin-only: create a PHARMACIST or another ADMIN. */
export const createStaff = async ({ name, email, password, role }) => {
  if (![ROLES.ADMIN, ROLES.PHARMACIST].includes(role)) {
    throw ApiError.badRequest('Role must be ADMIN or PHARMACIST');
  }
  if (await userModel.findByEmail(email)) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const roleId = await userModel.findRoleIdByName(role);
  const userId = await userModel.insertUser({ name, email, passwordHash, roleId });

  return toPublicUser(await userModel.findById(userId));
};

export const login = async ({ email, password }) => {
  const user = await userModel.findByEmail(email);

  // Same message for "no such user" and "wrong password" so the endpoint cannot
  // be used to discover which emails are registered.
  const passwordMatches = user && (await bcrypt.compare(password, user.password_hash));
  if (!passwordMatches) throw ApiError.unauthorized('Incorrect email or password');
  if (!user.is_active) throw ApiError.forbidden('This account has been deactivated');

  return { user: toPublicUser(user), token: signToken({ id: user.id, role: user.role, name: user.name }) };
};

export const getProfile = async (userId) => {
  const user = await userModel.findById(userId);
  if (!user) throw ApiError.notFound('User not found');

  const profile = toPublicUser(user);
  if (user.role === ROLES.CUSTOMER) {
    const customer = await userModel.findCustomerByUserId(userId);
    profile.customerId = customer?.id ?? null;
    profile.phone = customer?.phone ?? null;
    profile.address = customer?.address ?? null;
  }
  return profile;
};
