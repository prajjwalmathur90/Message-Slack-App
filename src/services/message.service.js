import { StatusCodes } from "http-status-codes";

import channelRepository from "../repositories/channel.repository.js";
import { MessageRepository } from "../repositories/message.repository.js";
import workspaceRepository from "../repositories/workspace.repository.js";
import ClientError from "../utils/errors/clientError.js";
import { isUserMemberOfWorkspace } from "./workspace.service.js";

export async function getMessagesService(messageParams, page, limit, user) {
  const channelDetails = await channelRepository.getChannelWithWorkspaceDetails(
    messageParams.channelId,
  );

  if (!channelDetails) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Channel not found",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  // Fallback for legacy channel documents created without workspaceId populated
  const workspace =
    channelDetails.workspaceId ||
    (await workspaceRepository.getWorkspaceByChannelId(
      messageParams.channelId,
    ));

  if (!workspace) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Channel not found",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  const isMember = isUserMemberOfWorkspace(workspace, user);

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

export async function updateMessageService(messageId, body, userId) {
  const message = await MessageRepository.getById(messageId);

  if (!message) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Message not found",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  const senderId = (message.senderId?._id ?? message.senderId)?.toString();
  if (senderId !== userId?.toString()) {
    throw new ClientError({
      explanation: "Only the message sender can edit this message",
      message: "Only the message sender can edit this message",
      statusCode: StatusCodes.FORBIDDEN,
    });
  }

  return await MessageRepository.updateByIdPopulated(messageId, {
    body,
    editedAt: new Date(),
  });
}

export async function deleteMessageService(messageId, userId) {
  const message = await MessageRepository.getById(messageId);

  if (!message) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Message not found",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  const senderId = (message.senderId?._id ?? message.senderId)?.toString();
  if (senderId !== userId?.toString()) {
    throw new ClientError({
      explanation: "Only the message sender can delete this message",
      message: "Only the message sender can delete this message",
      statusCode: StatusCodes.FORBIDDEN,
    });
  }

  await MessageRepository.delete(messageId);
  return {
    messageId: String(message._id),
    channelId: String(message.channelId),
  };
}
