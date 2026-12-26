import { Router } from "express";

import {
  addChannelToWorkspaceController,
  addMemberToWorkspaceController,
  createWorkspaceController,
  deleteChannelFromWorkspaceController,
  deleteWorkspaceController,
  getWorkspaceByJoinCodeController,
  getWorkspaceController,
  getWorkspacesUserIsMemberOfController,
  removeMemberFromWorkspaceController,
  updateChannelNameController,
  updateWorkspaceController,
} from "../../controllers/workspace.controller.js";
import {
  approveJoinRequestController,
  createJoinRequestController,
  discoverWorkspaceByJoinCodeController,
  listJoinRequestsController,
  rejectJoinRequestController,
} from "../../controllers/workspaceJoinRequest.controller.js";
import {
  addChannelToWorkspaceSchema,
  addMemberToWorkspaceSchema,
  channelActionParamSchema,
  memberActionParamSchema,
  updateChannelSchema,
  updateWorkspaceSchema,
  workspaceSchema,
} from "../../dtos/workspace.dto.js";
import {
  joinCodeParamSchema,
  listJoinRequestsQuerySchema,
  requestActionParamSchema,
  workspaceIdParamSchema,
} from "../../dtos/workspaceJoinRequest.dto.js";
import { isAuthenticated } from "../../middleware/auth.middleware.js";
import { createRateLimiter } from "../../middleware/rateLimit.middleware.js";
import { validate } from "../../middleware/validator.middleware.js";

const workspaceRouter = Router();

const joinCodeDiscoveryLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 20,
  message:
    "Too many workspace join code searches. Please wait a minute and try again.",
});

workspaceRouter.use(isAuthenticated);

workspaceRouter.post("/", validate(workspaceSchema), createWorkspaceController);

workspaceRouter.get("/", getWorkspacesUserIsMemberOfController);

// Rate-limited safe discovery endpoint (returns basic public workspace info only)
workspaceRouter.get(
  "/join-code/:joinCode",
  joinCodeDiscoveryLimiter,
  validate(joinCodeParamSchema, "params"),
  discoverWorkspaceByJoinCodeController,
);

// Legacy endpoint kept for backward compatibility
workspaceRouter.get("/join/:joinCode", getWorkspaceByJoinCodeController);

workspaceRouter.get("/:workspaceId", getWorkspaceController);

workspaceRouter.put(
  "/:workspaceId",
  validate(updateWorkspaceSchema),
  updateWorkspaceController,
);

workspaceRouter.delete("/:workspaceId", deleteWorkspaceController);

workspaceRouter.post(
  "/:workspaceId/join-requests",
  validate(workspaceIdParamSchema, "params"),
  createJoinRequestController,
);

workspaceRouter.get(
  "/:workspaceId/join-requests",
  validate(workspaceIdParamSchema, "params"),
  validate(listJoinRequestsQuerySchema, "query"),
  listJoinRequestsController,
);

workspaceRouter.patch(
  "/:workspaceId/join-requests/:requestId/approve",
  validate(requestActionParamSchema, "params"),
  approveJoinRequestController,
);

workspaceRouter.patch(
  "/:workspaceId/join-requests/:requestId/reject",
  validate(requestActionParamSchema, "params"),
  rejectJoinRequestController,
);

workspaceRouter.put(
  "/:workspaceId/members",
  validate(addMemberToWorkspaceSchema),
  addMemberToWorkspaceController,
);

workspaceRouter.delete(
  "/:workspaceId/members/:memberId",
  validate(memberActionParamSchema, "params"),
  removeMemberFromWorkspaceController,
);

workspaceRouter.put(
  "/:workspaceId/channels",
  validate(addChannelToWorkspaceSchema),
  addChannelToWorkspaceController,
);

workspaceRouter.put(
  "/:workspaceId/channels/:channelId",
  validate(channelActionParamSchema, "params"),
  validate(updateChannelSchema),
  updateChannelNameController,
);

workspaceRouter.delete(
  "/:workspaceId/channels/:channelId",
  validate(channelActionParamSchema, "params"),
  deleteChannelFromWorkspaceController,
);

export default workspaceRouter;
