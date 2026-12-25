import { Router } from "express";

import { getMessagesController } from "../../controllers/message.controller.js";
import {
  getMessagesParamSchema,
  getMessagesQuerySchema,
} from "../../dtos/message.dto.js";
import { isAuthenticated } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validator.middleware.js";

const messageRouter = Router();

messageRouter.get(
  "/:channelId",
  isAuthenticated,
  validate(getMessagesParamSchema, "params"),
  validate(getMessagesQuerySchema, "query"),
  getMessagesController,
);

export default messageRouter;
