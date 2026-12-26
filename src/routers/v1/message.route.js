import { Router } from "express";

import {
  deleteMessageController,
  getMessagesController,
  updateMessageController,
} from "../../controllers/message.controller.js";
import {
  getMessagesParamSchema,
  getMessagesQuerySchema,
  messageIdParamSchema,
  updateMessageSchema,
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

messageRouter.put(
  "/:messageId",
  isAuthenticated,
  validate(messageIdParamSchema, "params"),
  validate(updateMessageSchema),
  updateMessageController,
);

messageRouter.delete(
  "/:messageId",
  isAuthenticated,
  validate(messageIdParamSchema, "params"),
  deleteMessageController,
);

export default messageRouter;
