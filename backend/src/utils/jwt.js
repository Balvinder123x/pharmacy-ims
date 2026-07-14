import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/** Payload is intentionally small: never put anything secret inside a JWT. */
export const signToken = ({ id, role, name }) =>
  jwt.sign({ id, role, name }, env.jwt.secret, { expiresIn: env.jwt.expiry });

export const verifyToken = (token) => jwt.verify(token, env.jwt.secret);
