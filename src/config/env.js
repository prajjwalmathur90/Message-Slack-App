import dotenv from "dotenv";

dotenv.config();

export const PORT = process.env.PORT || 3000;
export const NODE_ENV = process.env.NODE_ENV || "development";
export const DEV_DB_URL = process.env.DEV_DB_URL;
export const PROD_DB_URL = process.env.PROD_DB_URL;
export const JWT_SECRET = process.env.JWT_SECRET || "slackappsecretkey";
export const JWT_TTL = process.env.JWT_TTL || "1d";
export const MAIL_PASSWORD = process.env.MAIL_PASSWORD;
export const MAIL_ID = process.env.MAIL_ID;
export const REDIS_HOST = process.env.REDIS_HOST || "127.0.0.1";
export const REDIS_PORT =
  Number(process.env.REDIS_PORT || process.env.REDIS_PROT) || 6379;
