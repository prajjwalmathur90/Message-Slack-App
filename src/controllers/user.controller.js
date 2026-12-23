import { StatusCodes } from "http-status-codes";

import { signinService, signUpService } from "../services/user.service.js";

export async function signUpController(req, res) {
  const user = await signUpService(req.body);
  return res.status(StatusCodes.CREATED).json({
    success: true,
    message: "User created successfully",
    data: user,
  });
}

export async function signinController(req, res) {
  const response = await signinService(req.body);
  res.status(StatusCodes.OK).json({
    success: true,
    message: "User signed in successfully",
    data: response,
  });
}
