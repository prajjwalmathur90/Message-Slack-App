import { StatusCodes } from "http-status-codes";

import { isMemberPartOfWorkspaceService } from "../services/member.service.js";

export async function isMemberPartOfWorkspaceController(req, res) {
  const response = await isMemberPartOfWorkspaceService(
    req.params.workspaceId,
    req.user,
  );
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "User is a member of the workspace",
    data: response,
  });
}
