import z from "zod";

export const getMessagesParamSchema = z.object({
  channelId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid channelId"),
});

export const getMessagesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
