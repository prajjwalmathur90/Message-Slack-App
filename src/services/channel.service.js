import { StatusCodes } from "http-status-codes";

import channelRepository from "../repositories/channel.repository.js";
import { MessageRepository } from "../repositories/message.repository.js";
import ClientError from "../utils/errors/clientError.js";
import { isUserMemberOfWorkspace } from "./workspace.service.js";

export async function getChannelByIdService(channelId, userId) {
  const channel =
    await channelRepository.getChannelWithWorkspaceDetails(channelId);

  if (!channel || !channel.workspaceId) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Channel not found",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  const isMember = isUserMemberOfWorkspace(channel.workspaceId, userId);

  if (!isMember) {
    throw new ClientError({
      explanation: "User is not a member of the workspace",
      message: "User is not a member of the workspace",
      statusCode: StatusCodes.UNAUTHORIZED,
    });
  }

  const messages = await MessageRepository.getPaginatedMessages(
    { channelId },
    1,
    20,
  );

  return {
    ...channel.toObject(),
    messages,
  };
}
