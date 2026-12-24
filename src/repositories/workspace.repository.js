import { StatusCodes } from "http-status-codes";

import User from "../schema/user.js";
import Workspace from "../schema/workspace.js";
import ClientError from "../utils/errors/clientError.js";
import channelRepository from "./channel.repository.js";
import crudRepository from "./crud.repository.js";

const WORKSPACE_POPULATE = [
  { path: "members.memberId", select: "username email avatar" },
  { path: "channels", select: "_id name" },
];

const workspaceRepository = {
  ...crudRepository(Workspace),
  getAll: async function () {
    return await Workspace.find().populate(WORKSPACE_POPULATE);
  },
  getById: async function (id) {
    return await Workspace.findById(id).populate(WORKSPACE_POPULATE);
  },
  update: async function (id, data) {
    return await Workspace.findByIdAndUpdate(id, data, {
      returnDocument: "after",
    }).populate(WORKSPACE_POPULATE);
  },
  delete: async function (id) {
    return await Workspace.findByIdAndDelete(id).populate(WORKSPACE_POPULATE);
  },
  getWorkspaceByName: async function (workspaceName) {
    const workspace = await Workspace.findOne({ name: workspaceName }).populate(
      WORKSPACE_POPULATE,
    );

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
    const workspace = await Workspace.findOne({ joinCode }).populate(
      WORKSPACE_POPULATE,
    );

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
      (member) =>
        (member.memberId?._id ?? member.memberId)?.toString() ===
        memberId?.toString(),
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

    await workspace.save();
    return await workspace.populate(WORKSPACE_POPULATE);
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

    const channel = await channelRepository.create({
      name: channelName,
      workspaceId: workspaceId,
    });
    workspace.channels.push(channel._id);

    await workspace.save();
    return await workspace.populate(WORKSPACE_POPULATE);
  },
  fetchAllWorkspaceByMemberId: async function (memberId) {
    const workspaces = await Workspace.find({
      "members.memberId": memberId,
    }).populate(WORKSPACE_POPULATE);

    return workspaces;
  },
};

export default workspaceRepository;
