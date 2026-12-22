import express from "express";
import { StatusCodes } from "http-status-codes";

import connectDB from "./config/db.config.js";
import { PORT } from "./config/env.js";
import errorHandler from "./middleware/errorHandler.middleware.js";
import notFound from "./middleware/notFound.middleware.js";
import apiRouter from "./routers/api.route.js";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/ping", (_req, res) => {
  res.status(StatusCodes.OK).json({ message: "pong!" });
});

app.use("/api", apiRouter);

app.use(notFound);
app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server is running on: ${PORT}`);
    });
  } catch (err) {
    console.log("Error : ", err);
  }
}

startServer();
