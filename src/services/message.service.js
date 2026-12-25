import { StatusCodes } from "http-status-codes";

import channelRepository from "../repositories/channel.repository.js";
import { MessageRepository } from "../repositories/message.repository.js";
import ClientError from "../utils/errors/clientError.js";
import { isUserMemberOfWorkspace } from "./workspace.service.js";

export async function getMessagesService(messageParams, page, limit, user) {
  const channelDetails = await channelRepository.getChannelWithWorkspaceDetails(
    messageParams.channelId,
  );

  if (!channelDetails || !channelDetails.workspaceId) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Channel not found",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  const isMember = isUserMemberOfWorkspace(channelDetails.workspaceId, user);

  if (!isMember) {
    throw new ClientError({
      explanation: "User is not a member of the workspace",
      message: "User is not a member of the workspace",
      statusCode: StatusCodes.UNAUTHORIZED,
    });
  }

  return await MessageRepository.getPaginatedMessages(
    messageParams,
    page,
    limit,
  );
}

export async function createMessageService(message) {
  const newMessage = await MessageRepository.create(message);
  return newMessage;
}
