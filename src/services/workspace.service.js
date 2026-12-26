import { StatusCodes } from "http-status-codes";

import { MAIL_ID } from "../config/env.js";
import { addEmailToMailQueue } from "../producers/mailQueue.producer.js";
import channelRepository from "../repositories/channel.repository.js";
import { MessageRepository } from "../repositories/message.repository.js";
import workspaceRepository from "../repositories/workspace.repository.js";
import { generateJoinCode } from "../utils/common/joinCode.js";
import ClientError from "../utils/errors/clientError.js";

export function getMemberIdString(member) {
  return (member.memberId?._id ?? member.memberId)?.toString();
}

export function isUserMemberOfWorkspace(workspace, userId) {
  return workspace.members.some(
    (member) => getMemberIdString(member) === userId?.toString(),
  );
}

export function isUserAdminOfWorkspace(workspace, userId) {
  return workspace.members.some(
    (member) =>
      getMemberIdString(member) === userId?.toString() &&
      member.role === "admin",
  );
}

const MAX_JOIN_CODE_RETRIES = 15;

async function createWorkspaceWithUniqueJoinCode(workspaceData) {
  for (let attempt = 0; attempt < MAX_JOIN_CODE_RETRIES; attempt += 1) {
    const joinCode = generateJoinCode();
    try {
      return await workspaceRepository.create({
        name: workspaceData.name,
        description: workspaceData.description,
        joinCode,
        isActive: true,
      });
    } catch (error) {
      if (error?.code === 11000 && error?.keyPattern?.joinCode) {
        continue;
      }
      throw error;
    }
  }

  throw new ClientError({
    explanation: "Could not allocate a unique 6-digit workspace join code",
    message: "Failed to generate unique join code. Please retry.",
    statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
  });
}

export async function createWorkspaceService(workspaceData) {
  const response = await createWorkspaceWithUniqueJoinCode(workspaceData);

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
    const channelIds = workspace.channels.map(
      (channel) => channel._id ?? channel,
    );
    await MessageRepository.deleteByWorkspaceAndChannels(
      workspaceId,
      channelIds,
    );
    await channelRepository.deleteMany(channelIds);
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

  const recipientEmail = addedMember?.memberId?.email;
  const recipientName = addedMember?.memberId?.username || "there";
  const assignedRole = addedMember?.role || role || "member";
  const escapeHtml = (value) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const safeWorkspaceName = escapeHtml(workspace.name);
  const safeRecipientName = escapeHtml(recipientName);
  const safeRole = escapeHtml(assignedRole);

  if (recipientEmail && MAIL_ID) {
    await addEmailToMailQueue({
      from: MAIL_ID,
      to: recipientEmail,
      subject: `Welcome to ${workspace.name}`,
      text: `Hi ${recipientName},\n\nWelcome to the "${workspace.name}" workspace. You have been added as a ${assignedRole}.\n\nSign in to Relay to explore the workspace channels and start messaging your team.`,
      html: `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1c221e;line-height:1.55;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e6e2;border-radius:8px;background:#ffffff;">
        <h2 style="margin:0 0 12px;font-size:20px;color:#176b4a;">Welcome to ${safeWorkspaceName}</h2>
        <p style="margin:0 0 12px;">Hi ${safeRecipientName},</p>
        <p style="margin:0 0 12px;">You have been added to the <strong>${safeWorkspaceName}</strong> workspace as a <strong>${safeRole}</strong>.</p>
        <p style="margin:0;color:#566059;font-size:14px;">Sign in to Relay to view the workspace channels and start messaging your team.</p>
      </div>`,
    });
  } else {
    console.warn(
      "Skipping welcome email: missing recipient email or MAIL_ID env var",
    );
  }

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

export async function deleteChannelFromWorkspaceService(
  workspaceId,
  channelId,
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
      explanation: "Only workspace admins can delete channels",
      message: "Only workspace admins can delete channels",
      statusCode: StatusCodes.FORBIDDEN,
    });
  }

  const belongsToWorkspace = workspace.channels.some(
    (channel) => (channel?._id ?? channel)?.toString() === channelId?.toString(),
  );

  if (!belongsToWorkspace) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Channel not found in the workspace",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  await MessageRepository.deleteByChannelId(channelId);
  return await workspaceRepository.removeChannelFromWorkspace(
    workspaceId,
    channelId,
  );
}

export async function updateChannelNameService(
  workspaceId,
  channelId,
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
      explanation: "Only workspace admins can update channels",
      message: "Only workspace admins can update channels",
      statusCode: StatusCodes.FORBIDDEN,
    });
  }

  const targetChannel = workspace.channels.find(
    (channel) => (channel?._id ?? channel)?.toString() === channelId?.toString(),
  );

  if (!targetChannel) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Channel not found in the workspace",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  const duplicate = workspace.channels.some(
    (channel) =>
      channel.name === channelName &&
      (channel?._id ?? channel)?.toString() !== channelId?.toString(),
  );

  if (duplicate) {
    throw new ClientError({
      explanation: "Invalid Data",
      message: "Channel already exists in the workspace",
      statusCode: StatusCodes.FORBIDDEN,
    });
  }

  await channelRepository.update(channelId, { name: channelName });
  return await workspaceRepository.getById(workspaceId);
}

export async function removeMemberFromWorkspaceService(
  workspaceId,
  memberId,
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
      explanation: "Only workspace admins can remove members",
      message: "Only workspace admins can remove members",
      statusCode: StatusCodes.FORBIDDEN,
    });
  }

  const targetMember = workspace.members.find(
    (member) => getMemberIdString(member) === memberId?.toString(),
  );

  if (!targetMember) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Member not found in the workspace",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  if (targetMember.role === "admin") {
    const adminCount = workspace.members.filter(
      (member) => member.role === "admin",
    ).length;

    if (adminCount <= 1) {
      throw new ClientError({
        explanation: "A workspace must keep at least one admin",
        message: "Cannot remove the last workspace admin",
        statusCode: StatusCodes.BAD_REQUEST,
      });
    }
  }

  return await workspaceRepository.removeMemberFromWorkspace(
    workspaceId,
    memberId,
  );
}
