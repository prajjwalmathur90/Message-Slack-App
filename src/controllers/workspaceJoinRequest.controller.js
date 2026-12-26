import { StatusCodes } from "http-status-codes";

import {
  approveJoinRequestService,
  createJoinRequestService,
  discoverWorkspaceByJoinCodeService,
  listJoinRequestsService,
  rejectJoinRequestService,
} from "../services/workspaceJoinRequest.service.js";

export async function discoverWorkspaceByJoinCodeController(req, res) {
  const response = await discoverWorkspaceByJoinCodeService(
    req.params.joinCode,
  );
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Workspace found successfully",
    data: response,
  });
}

export async function createJoinRequestController(req, res) {
  // Requester ID is always derived strictly from req.user, never req.body
  const response = await createJoinRequestService(
    req.params.workspaceId,
    req.user,
  );
  return res.status(StatusCodes.CREATED).json({
    success: true,
    message: "Join request submitted successfully",
    data: response,
  });
}

export async function listJoinRequestsController(req, res) {
  const response = await listJoinRequestsService(
    req.params.workspaceId,
    {
      status: req.query.status,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
    },
    req.user,
  );
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Join requests fetched successfully",
    data: response.items,
    pagination: response.pagination,
  });
}

export async function approveJoinRequestController(req, res) {
  const response = await approveJoinRequestService(
    req.params.workspaceId,
    req.params.requestId,
    req.user,
  );
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Join request approved successfully",
    data: response,
  });
}

export async function rejectJoinRequestController(req, res) {
  const response = await rejectJoinRequestService(
    req.params.workspaceId,
    req.params.requestId,
    req.user,
  );
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Join request rejected successfully",
    data: response,
  });
}
