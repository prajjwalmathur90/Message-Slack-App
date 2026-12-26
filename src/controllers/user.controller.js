import { StatusCodes } from "http-status-codes";

import {
  getAllUsersService,
  getUserByIdService,
  signinService,
  signUpService,
} from "../services/user.service.js";
import { clearAuthCookie, setAuthCookie } from "../utils/common/auth.js";

export async function signUpController(req, res) {
  const user = await signUpService(req.body);
  setAuthCookie(res, user.token);
  return res.status(StatusCodes.CREATED).json({
    success: true,
    message: "User created successfully",
    data: user,
  });
}

export async function signinController(req, res) {
  const response = await signinService(req.body);
  setAuthCookie(res, response.token);
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "User signed in successfully",
    data: response,
  });
}

export function logoutController(_req, res) {
  clearAuthCookie(res);
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "User logged out successfully",
    data: {},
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
