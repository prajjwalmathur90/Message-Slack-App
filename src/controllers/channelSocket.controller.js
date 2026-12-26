import { JOIN_CHANNEL_EVENT } from "../utils/common/eventConstants.js";

export default function messageHandler(io, socket) {
  socket.on(JOIN_CHANNEL_EVENT, async function joinChannelHandler(data, cb) {
    const roomId = data.channelId;
    socket.join(roomId);

    cb({
      success: true,
      message: "User joined the channel successfully",
      data: roomId,
    });
  });
}
