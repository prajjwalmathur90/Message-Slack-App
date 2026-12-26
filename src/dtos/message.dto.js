import z from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid identifier format");

export const getMessagesParamSchema = z.object({
  channelId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid channelId"),
});

export const getMessagesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const messageIdParamSchema = z.object({
  messageId: objectIdSchema,
});

export const updateMessageSchema = z.object({
  body: z.string().trim().min(1, "Message body is required").max(4000),
});
