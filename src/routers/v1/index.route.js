import { Router } from "express";

import channelRouter from "./channel.route.js";
import userRouter from "./user.route.js";
import workspaceRouter from "./workspace.route.js";

const v1Router = Router();

v1Router.use("/channels", channelRouter);
v1Router.use("/users", userRouter);
v1Router.use("/workspaces", workspaceRouter);

export default v1Router;
