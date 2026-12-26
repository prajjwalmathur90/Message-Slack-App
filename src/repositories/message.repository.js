import Message from "../schema/message.js";
import crudRepository from "./crud.repository.js";

export const MessageRepository = {
  ...crudRepository(Message),
  getPaginatedMessages: async function (messageParams, page, limit) {
    const messages = await Message.find(messageParams)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("senderId", "username email avatar");

    return messages;
  },
  updateByIdPopulated: async function (id, data) {
    return await Message.findByIdAndUpdate(id, data, {
      returnDocument: "after",
    }).populate("senderId", "username email avatar");
  },
  deleteByChannelId: async function (channelId) {
    return await Message.deleteMany({ channelId });
  },
  deleteByWorkspaceAndChannels: async function (workspaceId, channelIds = []) {
    const conditions = [{ workspaceId }];
    if (channelIds.length > 0) {
      conditions.push({ channelId: { $in: channelIds } });
    }
    return await Message.deleteMany({ $or: conditions });
  },
};
