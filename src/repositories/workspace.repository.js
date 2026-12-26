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

async function pruneOrphanedMembers(workspace) {
  if (!workspace || !Array.isArray(workspace.members)) {
    return workspace;
  }

  const validMembers = workspace.members.filter(
    (member) => member?.memberId !== null && member?.memberId !== undefined,
  );

  if (validMembers.length !== workspace.members.length) {
    workspace.members = validMembers;
    await workspace.save();
  }

  return workspace;
}

const workspaceRepository = {
  ...crudRepository(Workspace),
  getAll: async function () {
    const workspaces = await Workspace.find().populate(WORKSPACE_POPULATE);
    return await Promise.all(workspaces.map(pruneOrphanedMembers));
  },
  getById: async function (id, options = {}) {
    const query = Workspace.findById(id).populate(WORKSPACE_POPULATE);
    if (options.session) {
      query.session(options.session);
    }
    const workspace = await query;
    return options.session ? workspace : await pruneOrphanedMembers(workspace);
  },
  getBasicByJoinCode: async function (joinCode) {
    return await Workspace.findOne({ joinCode }).select(
      "_id name description joinCode isActive",
    );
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
  /**
   * Atomically pushes a member onto workspace.members only if the workspace is
   * active and the user is not already present. Safe under transactions/concurrency.
   */
  addMemberAtomically: async function (
    workspaceId,
    memberId,
    role = "member",
    session = null,
  ) {
    const updateOpts = session ? { session } : {};
    const result = await Workspace.updateOne(
      {
        _id: workspaceId,
        isActive: { $ne: false },
        "members.memberId": { $ne: memberId },
      },
      {
        $push: {
          members: {
            memberId,
            role,
          },
        },
      },
      updateOpts,
    );

    if (result.modifiedCount === 0) {
      return null;
    }

    const query = Workspace.findById(workspaceId).populate(WORKSPACE_POPULATE);
    if (session) {
      query.session(session);
    }
    return await query;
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

    return await Promise.all(workspaces.map(pruneOrphanedMembers));
  },
  getWorkspaceByChannelId: async function (channelId) {
    return await Workspace.findOne({ channels: channelId }).populate(
      WORKSPACE_POPULATE,
    );
  },
  removeMemberFromWorkspace: async function (workspaceId, memberId) {
    const workspace = await Workspace.findById(workspaceId);

    if (!workspace) {
      throw new ClientError({
        explanation: "Invalid data sent by user",
        message: "Workspace not found",
        statusCode: StatusCodes.NOT_FOUND,
      });
    }

    const initialLength = workspace.members.length;
    workspace.members = workspace.members.filter(
      (member) =>
        (member.memberId?._id ?? member.memberId)?.toString() !==
        memberId?.toString(),
    );

    if (workspace.members.length === initialLength) {
      throw new ClientError({
        explanation: "Invalid data sent by user",
        message: "Member not found in the workspace",
        statusCode: StatusCodes.NOT_FOUND,
      });
    }

    await workspace.save();
    return await workspace.populate(WORKSPACE_POPULATE);
  },
  removeChannelFromWorkspace: async function (workspaceId, channelId) {
    const workspace = await Workspace.findById(workspaceId);

    if (!workspace) {
      throw new ClientError({
        explanation: "Invalid data sent by user",
        message: "Workspace not found",
        statusCode: StatusCodes.NOT_FOUND,
      });
    }

    const initialLength = workspace.channels.length;
    workspace.channels = workspace.channels.filter(
      (channel) => (channel?._id ?? channel)?.toString() !== channelId?.toString(),
    );

    if (workspace.channels.length === initialLength) {
      throw new ClientError({
        explanation: "Invalid data sent by user",
        message: "Channel not found in the workspace",
        statusCode: StatusCodes.NOT_FOUND,
      });
    }

    await workspace.save();
    await channelRepository.delete(channelId);
    return await workspace.populate(WORKSPACE_POPULATE);
  },
};

export default workspaceRepository;
