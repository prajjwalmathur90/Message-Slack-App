import { Router } from "express";

import { signUpController } from "../../controllers/user.controller.js";
import { userSignUpSchema } from "../../dtos/user.dto.js";
import { validate } from "../../middleware/validator.js";

const userRouter = Router();

userRouter.post("/", validate(userSignUpSchema), signUpController);

export default userRouter;
