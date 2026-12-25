import { StatusCodes } from "http-status-codes";

import { userRepository } from "../repositories/user.repository.js";
import workspaceRepository from "../repositories/workspace.repository.js";
import ClientError from "../utils/errors/clientError.js";
import { isUserMemberOfWorkspace } from "./workspace.service.js";

export async function isMemberPartOfWorkspaceService(workspaceId, memberId) {
  const workspace = await workspaceRepository.getById(workspaceId);

  if (!workspace) {
    throw new ClientError({
      explanation: "Invalid data sent by user",
      message: "Workspace not found",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  const isUserAMember = isUserMemberOfWorkspace(workspace, memberId);

  if (!isUserAMember) {
    throw new ClientError({
      explanation: "User is not a member of the workspace",
      message: "User is not a member of the workspace",
      statusCode: StatusCodes.UNAUTHORIZED,
    });
  }

  const user = await userRepository.getById(memberId);

  return user;
}
