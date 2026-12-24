import { Router } from "express";

import {
  addChannelToWorkspaceController,
  addMemberToWorkspaceController,
  createWorkspaceController,
  deleteWorkspaceController,
  getWorkspaceByJoinCodeController,
  getWorkspaceController,
  getWorkspacesUserIsMemberOfController,
  updateWorkspaceController,
} from "../../controllers/workspace.controller.js";
import {
  addChannelToWorkspaceSchema,
  addMemberToWorkspaceSchema,
  updateWorkspaceSchema,
  workspaceSchema,
} from "../../dtos/workspace.dto.js";
import { isAuthenticated } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validator.middleware.js";

const workspaceRouter = Router();

workspaceRouter.post(
  "/",
  isAuthenticated,
  validate(workspaceSchema),
  createWorkspaceController,
);
workspaceRouter.get(
  "/",
  isAuthenticated,
  getWorkspacesUserIsMemberOfController,
);
workspaceRouter.get(
  "/join/:joinCode",
  isAuthenticated,
  getWorkspaceByJoinCodeController,
);
workspaceRouter.get("/:workspaceId", isAuthenticated, getWorkspaceController);
workspaceRouter.put(
  "/:workspaceId",
  isAuthenticated,
  validate(updateWorkspaceSchema),
  updateWorkspaceController,
);
workspaceRouter.delete(
  "/:workspaceId",
  isAuthenticated,
  deleteWorkspaceController,
);
workspaceRouter.put(
  "/:workspaceId/members",
  isAuthenticated,
  validate(addMemberToWorkspaceSchema),
  addMemberToWorkspaceController,
);
workspaceRouter.put(
  "/:workspaceId/channels",
  isAuthenticated,
  validate(addChannelToWorkspaceSchema),
  addChannelToWorkspaceController,
);

export default workspaceRouter;
