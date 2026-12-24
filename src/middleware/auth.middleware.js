import { StatusCodes } from "http-status-codes";
import jwt from "jsonwebtoken";

import { JWT_SECRET } from "../config/env.js";
import { userRepository } from "../repositories/user.repository.js";

export async function isAuthenticated(req, res, next) {
  try {
    const token = req.headers["x-access-token"];

    if (!token) {
      return res.status(StatusCodes.FORBIDDEN).json({
        success: false,
        message: "Auth Token not provided",
      });
    }

    const response = jwt.verify(token, JWT_SECRET);

    if (!response) {
      return res.status(StatusCodes.FORBIDDEN).json({
        success: false,
        message: "Invalid token",
      });
    }

    const user = await userRepository.getById(response.id);
    if (!user) {
      return res.status(StatusCodes.FORBIDDEN).json({
        success: false,
        message: "User not found",
      });
    }

    req.user = user.id;

    next();
  } catch (error) {
    console.log("Auth middleware error", error);

    if (error.name === "JsonWebTokenError") {
      return res.status(StatusCodes.FORBIDDEN).json({
        success: false,
        message: "Invalid token",
      });
    }

    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Something went wrong!",
    });
  }
}
