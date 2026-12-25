import { StatusCodes } from "http-status-codes";

import { getMessagesService } from "../services/message.service.js";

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
