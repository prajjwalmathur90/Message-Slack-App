import express from "express";
import { PORT } from "../config/env.js";

const app = express();

app.get("/ping", (_req, res) => {
  res.status(200).json({ message: "pong!" });
});

async function startServer() {
  try {
    app.listen(PORT, () => {
      console.log(`Server is running on: ${PORT}`);
    });
  } catch (err) {
    console.log("Error : ", err);
  }
}

startServer();
