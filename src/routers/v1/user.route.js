import { Router } from "express";

const userRouter = Router();

userRouter.get("/", (_req, res) => {
  res.status(200).json({ message: "GET /users" });
});

export default userRouter;
