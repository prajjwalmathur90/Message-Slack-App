import express from "express";
import { createServer } from "http";
import { StatusCodes } from "http-status-codes";
import { Server } from "socket.io";

import bullServerAdapter from "./config/bullBoard.config.js";
import connectDB from "./config/db.config.js";
import { PORT } from "./config/env.js";
import ChannelSocketHandlers from "./controllers/channelSocket.controller.js";
import MessageSocketHandlers from "./controllers/messageSocket.controller.js";
import errorHandler from "./middleware/errorHandler.middleware.js";
import notFound from "./middleware/notFound.middleware.js";
import apiRouter from "./routers/api.route.js";

const app = express();
const server = createServer(app);
const io = new Server(server);

app.set("io", io);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/ping", (_req, res) => {
  res.status(StatusCodes.OK).json({ message: "pong!" });
});

app.use("/ui", bullServerAdapter.getRouter());
app.use("/api", apiRouter);

io.on("connection", (socket) => {
  console.log("User connected: ", socket.id);
  MessageSocketHandlers(io, socket);
  ChannelSocketHandlers(io, socket);
});

app.use(notFound);
app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();
    server.listen(PORT, async () => {
      console.log(`Server is running on: ${PORT}`);
    });
  } catch (err) {
    console.log("Error : ", err);
  }
}

startServer();
