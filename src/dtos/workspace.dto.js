import z from "zod";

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
