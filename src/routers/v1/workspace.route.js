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

workspaceRouter.use(isAuthenticated);

workspaceRouter.post("/", validate(workspaceSchema), createWorkspaceController);

workspaceRouter.get("/", getWorkspacesUserIsMemberOfController);

workspaceRouter.get("/join/:joinCode", getWorkspaceByJoinCodeController);

workspaceRouter.get("/:workspaceId", getWorkspaceController);

workspaceRouter.put(
  "/:workspaceId",
  validate(updateWorkspaceSchema),
  updateWorkspaceController,
);

workspaceRouter.delete("/:workspaceId", deleteWorkspaceController);

workspaceRouter.put(
  "/:workspaceId/members",
  validate(addMemberToWorkspaceSchema),
  addMemberToWorkspaceController,
);

workspaceRouter.put(
  "/:workspaceId/channels",
  validate(addChannelToWorkspaceSchema),
  addChannelToWorkspaceController,
);

export default workspaceRouter;
