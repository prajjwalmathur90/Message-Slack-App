import { Router } from "express";

import {
  signinController,
  signUpController,
} from "../../controllers/user.controller.js";
import { userSignInSchema, userSignUpSchema } from "../../dtos/user.dto.js";
import { validate } from "../../middleware/validator.middleware.js";

const userRouter = Router();

userRouter.post("/signup", validate(userSignUpSchema), signUpController);
userRouter.post("/signin", validate(userSignInSchema), signinController);

export default userRouter;
