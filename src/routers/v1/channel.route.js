import { Router } from "express";

import { getChannelByIdController } from "../../controllers/channel.controller.js";
import { isAuthenticated } from "../../middleware/auth.middleware.js";

const channelRouter = Router();

channelRouter.get("/:channelId", isAuthenticated, getChannelByIdController);

export default channelRouter;
