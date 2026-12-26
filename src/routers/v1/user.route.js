import { Router } from "express";

import {
  getAllUsersController,
  getMeController,
  getUserByIdController,
  logoutController,
  signinController,
  signUpController,
} from "../../controllers/user.controller.js";
import { userSignInSchema, userSignUpSchema } from "../../dtos/user.dto.js";
import { isAuthenticated } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validator.middleware.js";

const userRouter = Router();

userRouter.post("/signup", validate(userSignUpSchema), signUpController);
userRouter.post("/signin", validate(userSignInSchema), signinController);
userRouter.post("/logout", logoutController);
userRouter.get("/", isAuthenticated, getAllUsersController);
userRouter.get("/me", isAuthenticated, getMeController);
userRouter.get("/:userId", isAuthenticated, getUserByIdController);

export default userRouter;
