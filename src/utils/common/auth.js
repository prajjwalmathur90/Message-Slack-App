import jwt from "jsonwebtoken";

import { JWT_SECRET, JWT_TTL } from "../../config/env.js";

export function createJWT(payload) {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_TTL,
  });
}
