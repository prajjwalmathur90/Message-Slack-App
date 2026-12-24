import { StatusCodes } from "http-status-codes";

import { getChannelByIdService } from "../services/channel.service.js";

export async function getChannelByIdController(req, res) {
  const response = await getChannelByIdService(req.params.channelId, req.user);
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Channel fetched successfully",
    data: response,
  });
}
