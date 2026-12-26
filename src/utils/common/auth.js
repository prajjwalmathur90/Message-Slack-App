import jwt from "jsonwebtoken";

import { JWT_SECRET, JWT_TTL, NODE_ENV } from "../../config/env.js";

export const AUTH_COOKIE_NAME = "token";

function parseTtlToMs(ttl) {
  if (typeof ttl === "number" && Number.isFinite(ttl)) {
    return ttl * 1000;
  }

  const match = String(ttl || "")
    .trim()
    .match(/^(\d+)\s*(ms|s|m|h|d)?$/i);

  if (!match) {
    return 24 * 60 * 60 * 1000;
  }

  const value = Number(match[1]);
  const unit = (match[2] || "s").toLowerCase();
  const multipliers = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return value * multipliers[unit];
}

export function createJWT(payload) {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_TTL,
  });
}

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: NODE_ENV === "production",
    sameSite: "lax",
    maxAge: parseTtlToMs(JWT_TTL),
  };
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
}

export function clearAuthCookie(res) {
  const { httpOnly, secure, sameSite } = getAuthCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, { httpOnly, secure, sameSite });
}

export function getTokenFromCookieHeader(cookieHeader, name = AUTH_COOKIE_NAME) {
  if (!cookieHeader) {
    return null;
  }

  const cookies = cookieHeader.split(";");
  for (const cookie of cookies) {
    const [key, ...valueParts] = cookie.trim().split("=");
    if (key === name) {
      return decodeURIComponent(valueParts.join("="));
    }
  }

  return null;
}
