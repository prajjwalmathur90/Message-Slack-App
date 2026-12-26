import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";

import { MAIL_ID } from "../config/env.js";
import { addEmailToMailQueue } from "../producers/mailQueue.producer.js";
import workspaceRepository from "../repositories/workspace.repository.js";
import workspaceJoinRequestRepository from "../repositories/workspaceJoinRequest.repository.js";
import { JOIN_REQUEST_STATUS } from "../schema/workspaceJoinRequest.js";
import ClientError from "../utils/errors/clientError.js";
import {
  isUserAdminOfWorkspace,
  isUserMemberOfWorkspace,
} from "./workspace.service.js";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function serializeJoinRequest(request) {
  const userDoc =
    request.userId && typeof request.userId === "object" ? request.userId : null;
  const reviewerDoc =
    request.reviewedBy && typeof request.reviewedBy === "object"
      ? request.reviewedBy
      : null;

  return {
    id: String(request._id),
    workspaceId: String(request.workspaceId),
    status: request.status,
    requestedAt: request.requestedAt,
    reviewedAt: request.reviewedAt || null,
    reviewedBy: reviewerDoc
      ? {
          id: String(reviewerDoc._id),
          name: reviewerDoc.username,
          email: reviewerDoc.email,
        }
      : request.reviewedBy
        ? String(request.reviewedBy)
        : null,
    user: userDoc
      ? {
          id: String(userDoc._id),
          name: userDoc.username,
          email: userDoc.email,
          avatar: userDoc.avatar || "",
        }
      : {
          id: String(request.userId),
          name: null,
          email: null,
          avatar: "",
        },
  };
}

function ensureActiveWorkspace(workspace) {
  if (!workspace) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Workspace not found",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  if (workspace.isActive === false) {
    throw new ClientError({
      explanation: "This workspace is no longer accepting requests",
      message: "Workspace is inactive or unavailable",
      statusCode: StatusCodes.GONE,
    });
  }
}

export async function discoverWorkspaceByJoinCodeService(joinCode) {
  const workspace = await workspaceRepository.getBasicByJoinCode(joinCode);
  ensureActiveWorkspace(workspace);

  return {
    id: String(workspace._id),
    name: workspace.name,
    description: workspace.description || "",
    joinCode: workspace.joinCode,
  };
}

export async function createJoinRequestService(workspaceId, userId) {
  const workspace = await workspaceRepository.getById(workspaceId);
  ensureActiveWorkspace(workspace);

  if (isUserMemberOfWorkspace(workspace, userId)) {
    throw new ClientError({
      explanation: "User already belongs to this workspace",
      message: "You are already a member of this workspace",
      statusCode: StatusCodes.CONFLICT,
    });
  }

  const existingPending = await workspaceJoinRequestRepository.findPending(
    workspaceId,
    userId,
  );
  if (existingPending) {
    throw new ClientError({
      explanation: "Duplicate pending join request",
      message: "You already have a pending join request for this workspace",
      statusCode: StatusCodes.CONFLICT,
    });
  }

  try {
    const created = await workspaceJoinRequestRepository.create({
      workspaceId,
      userId,
      status: JOIN_REQUEST_STATUS.PENDING,
      requestedAt: new Date(),
    });
    const populated = await created.populate(
      "userId",
      "username email avatar",
    );
    return serializeJoinRequest(populated);
  } catch (error) {
    // Handle concurrent duplicate pending request caught by partial unique index
    if (error?.code === 11000) {
      throw new ClientError({
        explanation: "Duplicate pending join request",
        message: "You already have a pending join request for this workspace",
        statusCode: StatusCodes.CONFLICT,
      });
    }
    throw error;
  }
}

export async function listJoinRequestsService(workspaceId, query, userId) {
  const workspace = await workspaceRepository.getById(workspaceId);
  if (!workspace) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Workspace not found",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  if (!isUserAdminOfWorkspace(workspace, userId)) {
    throw new ClientError({
      explanation: "Only workspace admins can view join requests",
      message: "Only workspace admins can view join requests",
      statusCode: StatusCodes.FORBIDDEN,
    });
  }

  const result = await workspaceJoinRequestRepository.getPaginatedByWorkspace(
    workspaceId,
    query,
  );

  return {
    items: result.items.map(serializeJoinRequest),
    pagination: {
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: Math.max(1, Math.ceil(result.total / result.limit)),
    },
  };
}

export async function approveJoinRequestService(
  workspaceId,
  requestId,
  adminUserId,
) {
  const session = await mongoose.startSession();
  let approvedRequest = null;
  let updatedWorkspace = null;

  try {
    await session.withTransaction(async () => {
      const workspace = await workspaceRepository.getById(workspaceId, {
        session,
      });
      ensureActiveWorkspace(workspace);

      if (!isUserAdminOfWorkspace(workspace, adminUserId)) {
        throw new ClientError({
          explanation: "Only workspace admins can approve join requests",
          message: "Only workspace admins can approve join requests",
          statusCode: StatusCodes.FORBIDDEN,
        });
      }

      const existingRequest =
        await workspaceJoinRequestRepository.findByIdInWorkspace(
          requestId,
          workspaceId,
          session,
        );

      if (!existingRequest) {
        throw new ClientError({
          explanation: "Join request not found in this workspace",
          message: "Join request not found",
          statusCode: StatusCodes.NOT_FOUND,
        });
      }

      if (existingRequest.status !== JOIN_REQUEST_STATUS.PENDING) {
        throw new ClientError({
          explanation: `Join request is already ${existingRequest.status}`,
          message: `Join request has already been ${existingRequest.status.toLowerCase()}`,
          statusCode: StatusCodes.CONFLICT,
        });
      }

      if (isUserMemberOfWorkspace(workspace, existingRequest.userId)) {
        throw new ClientError({
          explanation: "Requester is already a workspace member",
          message: "User is already a member of this workspace",
          statusCode: StatusCodes.CONFLICT,
        });
      }

      const transitioned =
        await workspaceJoinRequestRepository.atomicTransitionFromPending({
          requestId,
          workspaceId,
          toStatus: JOIN_REQUEST_STATUS.APPROVED,
          reviewedBy: adminUserId,
          session,
        });

      if (!transitioned) {
        throw new ClientError({
          explanation: "Concurrent review or invalid request status",
          message: "Join request has already been reviewed",
          statusCode: StatusCodes.CONFLICT,
        });
      }

      const workspaceWithMember = await workspaceRepository.addMemberAtomically(
        workspaceId,
        existingRequest.userId,
        "member",
        session,
      );

      if (!workspaceWithMember) {
        throw new ClientError({
          explanation: "Duplicate membership prevented or workspace inactive",
          message:
            "User is already a member of this workspace or workspace is unavailable",
          statusCode: StatusCodes.CONFLICT,
        });
      }

      approvedRequest = transitioned;
      updatedWorkspace = workspaceWithMember;
    });
  } finally {
    await session.endSession();
  }

  // Enqueue welcome email only after the transaction has committed
  const recipientEmail = approvedRequest?.userId?.email;
  const recipientName = approvedRequest?.userId?.username || "there";
  if (recipientEmail && MAIL_ID && updatedWorkspace) {
    const safeWorkspaceName = escapeHtml(updatedWorkspace.name);
    const safeRecipientName = escapeHtml(recipientName);
    await addEmailToMailQueue({
      from: MAIL_ID,
      to: recipientEmail,
      subject: `Welcome to ${updatedWorkspace.name}`,
      text: `Hi ${recipientName},\n\nYour request to join the "${updatedWorkspace.name}" workspace has been approved. You have been added as a member.\n\nSign in to Relay to view the workspace channels and start messaging your team.`,
      html: `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1c221e;line-height:1.55;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e6e2;border-radius:8px;background:#ffffff;">
        <h2 style="margin:0 0 12px;font-size:20px;color:#176b4a;">Welcome to ${safeWorkspaceName}</h2>
        <p style="margin:0 0 12px;">Hi ${safeRecipientName},</p>
        <p style="margin:0 0 12px;">Your request to join the <strong>${safeWorkspaceName}</strong> workspace has been approved and you have been added as a <strong>member</strong>.</p>
        <p style="margin:0;color:#566059;font-size:14px;">Sign in to Relay to view the workspace channels and start messaging your team.</p>
      </div>`,
    });
  }

  return {
    request: serializeJoinRequest(approvedRequest),
    workspace: updatedWorkspace,
  };
}

export async function rejectJoinRequestService(
  workspaceId,
  requestId,
  adminUserId,
) {
  const workspace = await workspaceRepository.getById(workspaceId);
  if (!workspace) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Workspace not found",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  if (!isUserAdminOfWorkspace(workspace, adminUserId)) {
    throw new ClientError({
      explanation: "Only workspace admins can reject join requests",
      message: "Only workspace admins can reject join requests",
      statusCode: StatusCodes.FORBIDDEN,
    });
  }

  const existingRequest =
    await workspaceJoinRequestRepository.findByIdInWorkspace(
      requestId,
      workspaceId,
    );

  if (!existingRequest) {
    throw new ClientError({
      explanation: "Join request not found in this workspace",
      message: "Join request not found",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  if (existingRequest.status !== JOIN_REQUEST_STATUS.PENDING) {
    throw new ClientError({
      explanation: `Join request is already ${existingRequest.status}`,
      message: `Join request has already been ${existingRequest.status.toLowerCase()}`,
      statusCode: StatusCodes.CONFLICT,
    });
  }

  const rejected =
    await workspaceJoinRequestRepository.atomicTransitionFromPending({
      requestId,
      workspaceId,
      toStatus: JOIN_REQUEST_STATUS.REJECTED,
      reviewedBy: adminUserId,
    });

  if (!rejected) {
    throw new ClientError({
      explanation: "Concurrent review or invalid request status",
      message: "Join request has already been reviewed",
      statusCode: StatusCodes.CONFLICT,
    });
  }

  return {
    request: serializeJoinRequest(rejected),
  };
}
