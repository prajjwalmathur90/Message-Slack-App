import z from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid identifier format");

export const workspaceSchema = z.object({
  name: z.string().min(3).max(50),
  description: z.string().optional(),
});

export const updateWorkspaceSchema = z
  .object({
    name: z.string().min(3).max(50).optional(),
    description: z.string().optional(),
  })
  .refine(
    (data) => data.name !== undefined || data.description !== undefined,
    { message: "At least one field (name or description) must be provided" },
  );

export const addMemberToWorkspaceSchema = z.object({
  memberId: z.string().min(1),
  role: z.enum(["admin", "member"]).optional(),
});

export const addChannelToWorkspaceSchema = z.object({
  channelName: z.string().min(1),
});

export const updateChannelSchema = z.object({
  channelName: z.string().trim().min(1, "Channel name is required").max(60),
});

export const channelActionParamSchema = z.object({
  workspaceId: objectIdSchema,
  channelId: objectIdSchema,
});

export const memberActionParamSchema = z.object({
  workspaceId: objectIdSchema,
  memberId: objectIdSchema,
});
