import { StatusCodes } from "http-status-codes";

import {
  addChannelToWorkspaceService,
  addMemberToWorkspaceService,
  createWorkspaceService,
  deleteWorkspaceService,
  getWorkspaceByJoinCodeService,
  getWorkspaceService,
  getWorkspacesUserIsMemberOfService,
  updateWorkspaceService,
} from "../services/workspace.service.js";

export async function createWorkspaceController(req, res) {
  const response = await createWorkspaceService({
    ...req.body,
    owner: req.user,
  });

  return res.status(StatusCodes.CREATED).json({
    success: true,
    message: "Workspace created successfully",
    data: response,
  });
}

export async function getWorkspacesUserIsMemberOfController(req, res) {
  const response = await getWorkspacesUserIsMemberOfService(req.user);
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Workspace fetched successfully",
    data: response,
  });
}

export async function deleteWorkspaceController(req, res) {
  const response = await deleteWorkspaceService(
    req.params.workspaceId,
    req.user,
  );
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Workspace deleted successfully",
    data: response,
  });
}

export async function getWorkspaceController(req, res) {
  const response = await getWorkspaceService(req.params.workspaceId, req.user);
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Workspace fetched successfully",
    data: response,
  });
}

export async function getWorkspaceByJoinCodeController(req, res) {
  const response = await getWorkspaceByJoinCodeService(req.params.joinCode);
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Workspace fetched successfully",
    data: response,
  });
}

export async function updateWorkspaceController(req, res) {
  const response = await updateWorkspaceService(
    req.params.workspaceId,
    req.body,
    req.user,
  );
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Workspace updated successfully",
    data: response,
  });
}

export async function addMemberToWorkspaceController(req, res) {
  const response = await addMemberToWorkspaceService(
    req.params.workspaceId,
    req.body.memberId,
    req.body.role,
    req.user,
  );
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Member added to workspace successfully",
    data: response,
  });
}

export async function addChannelToWorkspaceController(req, res) {
  const response = await addChannelToWorkspaceService(
    req.params.workspaceId,
    req.body.channelName,
    req.user,
  );
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Channel added to workspace successfully",
    data: response,
  });
}
