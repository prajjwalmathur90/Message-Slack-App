import { StatusCodes } from "http-status-codes";

import Channel from "../schema/channel.js";
import User from "../schema/user.js";
import Workspace from "../schema/workspace.js";
import ClientError from "../utils/errors/clientError.js";
import crudRepository from "./crud.repository.js";
import channelRepository from "./channel.repository.js";

const workspaceRepository = {
  ...crudRepository(Workspace),
  getWorkspaceByName: async function (workspaceName) {
    const workspace = await Workspace.findOne({ name: workspaceName });

    if (!workspace) {
      throw new ClientError({
        explanation: "Invalid data sent by user",
        message: "Workspace not found",
        statusCode: StatusCodes.NOT_FOUND,
      });
    }

    return workspace;
  },
  getWorkspaceByJoinCode: async function (joinCode) {
    const workspace = await Workspace.findOne({ joinCode });

    if (!workspace) {
      throw new ClientError({
        explanation: "Invalid data sent by user",
        message: "Workspace not found",
        statusCode: StatusCodes.NOT_FOUND,
      });
    }

    return workspace;
  },
  addMemberToWorkspace: async function (workspaceId, memberId, role) {
    const workspace = await Workspace.findById(workspaceId);

    if (!workspace) {
      throw new ClientError({
        explanation: "Invalid data sent by user",
        message: "Workspace not found",
        statusCode: StatusCodes.NOT_FOUND,
      });
    }

    const isValidMember = await User.findById(memberId);
    if (!isValidMember) {
      throw new ClientError({
        explanation: "Invalid data sent by user",
        message: "User not found",
        statusCode: StatusCodes.NOT_FOUND,
      });
    }

    const existingMember = workspace.members.find(
      (member) => member.memberId?.toString() === memberId?.toString(),
    );

    if (existingMember) {
      throw new ClientError({
        explanation: "Invalid Data",
        message: "User already exist in the workspace",
        statusCode: StatusCodes.FORBIDDEN,
      });
    }

    workspace.members.push({
      memberId,
      role,
    });

    return await workspace.save();
  },
  addChannelToWorkSpace: async function (workspaceId, channelName) {
    const workspace =
      await Workspace.findById(workspaceId).populate("channels");

    if (!workspace) {
      throw new ClientError({
        explanation: "Invalid data sent by user",
        message: "Workspace not found",
        statusCode: StatusCodes.NOT_FOUND,
      });
    }

    const existingChannel = workspace.channels.find(
      (channel) => channel.name === channelName,
    );

    if (existingChannel) {
      throw new ClientError({
        explanation: "Invalid Data",
        message: "Channel already exists in the workspace",
        statusCode: StatusCodes.FORBIDDEN,
      });
    }

    const channel = await channelRepository.create({ name: channelName });
    workspace.channels.push(channel._id);

    return await workspace.save();
  },
  fetchAllWorkspaceByMemberId: async function (memberId) {
    const workspaces = await Workspace.find({
      "members.memberId": memberId,
    }).populate("members.memberId", "username email avatar");

    return workspaces;
  },
};

export default workspaceRepository;
