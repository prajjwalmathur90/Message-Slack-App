import { StatusCodes } from "http-status-codes";

import { signUpService } from "../services/user.service.js";

export async function signUpController(req, res) {
  const user = await signUpService(req.body);
  return res.status(StatusCodes.CREATED).json({
    success: true,
    message: "User created successfully",
    data: user,
  });
}
