import z from "zod";

import { JOIN_REQUEST_STATUS } from "../schema/workspaceJoinRequest.js";
import { JOIN_CODE_REGEX } from "../utils/common/joinCode.js";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid identifier format");

export const joinCodeParamSchema = z.object({
  joinCode: z
    .string()
    .regex(JOIN_CODE_REGEX, "Join code must be exactly 6 numeric digits"),
});

export const workspaceIdParamSchema = z.object({
  workspaceId: objectIdSchema,
});

export const requestActionParamSchema = z.object({
  workspaceId: objectIdSchema,
  requestId: objectIdSchema,
});

export const listJoinRequestsQuerySchema = z.object({
  status: z
    .enum([
      JOIN_REQUEST_STATUS.PENDING,
      JOIN_REQUEST_STATUS.APPROVED,
      JOIN_REQUEST_STATUS.REJECTED,
    ])
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
