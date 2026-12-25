import { Router } from "express";

import { isMemberPartOfWorkspaceController } from "../../controllers/member.controller.js";
import { isAuthenticated } from "../../middleware/auth.middleware.js";

const memberRouter = Router();

memberRouter.get(
  "/workspace/:workspaceId",
  isAuthenticated,
  isMemberPartOfWorkspaceController,
);

export default memberRouter;
