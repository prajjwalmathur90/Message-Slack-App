import { StatusCodes } from "http-status-codes";
import { v4 as uuidv4 } from "uuid";

import channelRepository from "../repositories/channel.repository.js";
import workspaceRepository from "../repositories/workspace.repository.js";
import ClientError from "../utils/errors/clientError.js";
import { addEmailToMailQueue } from "../producers/mailQueue.producer.js";
import { MAIL_ID } from "../config/env.js";

export function getMemberIdString(member) {
  return (member.memberId?._id ?? member.memberId)?.toString();
}

export function isUserMemberOfWorkspace(workspace, userId) {
  return workspace.members.some(
    (member) => getMemberIdString(member) === userId?.toString(),
  );
}

function isUserAdminOfWorkspace(workspace, userId) {
  return workspace.members.some(
    (member) =>
      getMemberIdString(member) === userId?.toString() &&
      member.role === "admin",
  );
}

export async function createWorkspaceService(workspaceData) {
  const joinCode = uuidv4().substring(0, 6).toUpperCase();

  const response = await workspaceRepository.create({
    name: workspaceData.name,
    description: workspaceData.description,
    joinCode,
  });

  await workspaceRepository.addMemberToWorkspace(
    response._id,
    workspaceData.owner,
    "admin",
  );

  const updatedResponse = await workspaceRepository.addChannelToWorkSpace(
    response._id,
    "general",
  );

  return updatedResponse;
}

export async function getWorkspacesUserIsMemberOfService(userId) {
  const response =
    await workspaceRepository.fetchAllWorkspaceByMemberId(userId);
  return response;
}

export async function deleteWorkspaceService(workspaceId, userId) {
  const workspace = await workspaceRepository.getById(workspaceId);

  if (!workspace) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Workspace not found",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  const isAllowed = isUserAdminOfWorkspace(workspace, userId);

  if (isAllowed) {
    await channelRepository.deleteMany(
      workspace.channels.map((channel) => channel._id ?? channel),
    );
    return await workspaceRepository.delete(workspaceId);
  } else {
    throw new ClientError({
      explanation: "User is either not a member or not admin of the workspace",
      message: "User is not allowed to delete the workspace",
      statusCode: StatusCodes.UNAUTHORIZED,
    });
  }
}

export async function getWorkspaceService(workspaceId, userId) {
  const workspace = await workspaceRepository.getById(workspaceId);

  if (!workspace) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Workspace not found",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  const isMember = isUserMemberOfWorkspace(workspace, userId);

  if (!isMember) {
    throw new ClientError({
      explanation: "User is not a member of the workspace",
      message: "User is not a member of the workspace",
      statusCode: StatusCodes.UNAUTHORIZED,
    });
  }

  return workspace;
}

export async function getWorkspaceByJoinCodeService(joinCode) {
  const workspace = await workspaceRepository.getWorkspaceByJoinCode(joinCode);
  return workspace;
}

export async function updateWorkspaceService(
  workspaceId,
  workspaceData,
  userId,
) {
  const workspace = await workspaceRepository.getById(workspaceId);

  if (!workspace) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Workspace not found",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  const isAdmin = isUserAdminOfWorkspace(workspace, userId);

  if (!isAdmin) {
    throw new ClientError({
      explanation: "User is either not a member or not admin of the workspace",
      message: "User is not allowed to update the workspace",
      statusCode: StatusCodes.UNAUTHORIZED,
    });
  }

  return await workspaceRepository.update(workspaceId, workspaceData);
}

export async function addMemberToWorkspaceService(
  workspaceId,
  memberId,
  role,
  userId,
) {
  const workspace = await workspaceRepository.getById(workspaceId);

  if (!workspace) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Workspace not found",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  const isAdmin = isUserAdminOfWorkspace(workspace, userId);

  if (!isAdmin) {
    throw new ClientError({
      explanation: "User is either not a member or not admin of the workspace",
      message: "User is not allowed to add member to the workspace",
      statusCode: StatusCodes.UNAUTHORIZED,
    });
  }

  const response = await workspaceRepository.addMemberToWorkspace(
    workspaceId,
    memberId,
    role,
  );

  const addedMember = response.members.find(
    (member) => getMemberIdString(member) === memberId?.toString(),
  );

  await addEmailToMailQueue({
    from: MAIL_ID,
    to: addedMember?.memberId?.email,
    subject: "User added to workspace",
    text: `Congratulations!!! Your are added to the workspace ${workspace.name}`,
  });

  return response;
}

export async function addChannelToWorkspaceService(
  workspaceId,
  channelName,
  userId,
) {
  const workspace = await workspaceRepository.getById(workspaceId);

  if (!workspace) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Workspace not found",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  const isAdmin = isUserAdminOfWorkspace(workspace, userId);

  if (!isAdmin) {
    throw new ClientError({
      explanation: "User is either not a member or not admin of the workspace",
      message: "User is not allowed to add channel to the workspace",
      statusCode: StatusCodes.UNAUTHORIZED,
    });
  }

  return await workspaceRepository.addChannelToWorkSpace(
    workspaceId,
    channelName,
  );
}
