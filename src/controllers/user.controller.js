import { StatusCodes } from "http-status-codes";

import {
  getAllUsersService,
  getUserByIdService,
  signinService,
  signUpService,
} from "../services/user.service.js";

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

export async function getUserByIdController(req, res) {
  const response = await getUserByIdService(req.params.userId);
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "User fetched successfully",
    data: response,
  });
}

export async function getAllUsersController(_req, res) {
  const response = await getAllUsersService();
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Users fetched successfully",
    data: response,
  });
}
