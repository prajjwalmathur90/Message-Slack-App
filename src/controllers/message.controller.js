import { StatusCodes } from "http-status-codes";

import {
  deleteMessageService,
  getMessagesService,
  updateMessageService,
} from "../services/message.service.js";
import {
  MESSAGE_DELETED_EVENT,
  MESSAGE_UPDATED_EVENT,
} from "../utils/common/eventConstants.js";

export async function getMessagesController(req, res) {
  const response = await getMessagesService(
    {
      channelId: req.params.channelId,
    },
    Number(req.query.page) || 1,
    Number(req.query.limit) || 20,
    req.user,
  );

  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Messages fetched successfully",
    data: response,
  });
}

export async function updateMessageController(req, res) {
  const response = await updateMessageService(
    req.params.messageId,
    req.body.body,
    req.user,
  );

  const io = req.app.get("io");
  if (io && response?.channelId) {
    io.to(String(response.channelId)).emit(MESSAGE_UPDATED_EVENT, response);
  }

  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Message updated successfully",
    data: response,
  });
}

export async function deleteMessageController(req, res) {
  const response = await deleteMessageService(req.params.messageId, req.user);

  const io = req.app.get("io");
  if (io && response?.channelId) {
    io.to(response.channelId).emit(MESSAGE_DELETED_EVENT, response);
  }

  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Message deleted successfully",
    data: response,
  });
}
