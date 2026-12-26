import bcrypt from "bcrypt";
import { StatusCodes } from "http-status-codes";

import { userRepository } from "../repositories/user.repository.js";
import { createJWT } from "../utils/common/auth.js";
import ClientError from "../utils/errors/clientError.js";

export async function signUpService(data) {
  const newUser = await userRepository.create(data);
  return {
    username: newUser.username,
    email: newUser.email,
    avatar: newUser.avatar,
    id: newUser._id,
    token: createJWT({ id: newUser._id, email: newUser.email }),
  };
}

export async function signinService(data) {
  const user = await userRepository.getByEmail(data.email);

  if (!user) {
    throw new ClientError({
      message: "User not found with this email",
      explanation: " Invalid data sent by client",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  const isMatch = bcrypt.compareSync(data.password, user.password);

  if (!isMatch) {
    throw new ClientError({
      message: "Invalid Password",
      explanation: "password is not matching for given credentials",
      statusCode: StatusCodes.UNAUTHORIZED,
    });
  }

  return {
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    id: user._id,
    token: createJWT({ id: user._id, email: user.email }),
  };
}

export async function getUserByIdService(id) {
  const user = await userRepository.getById(id);

  if (!user) {
    throw new ClientError({
      message: "User not found",
      explanation: "Invalid data sent by client",
      statusCode: StatusCodes.NOT_FOUND,
    });
  }

  return user;
}

export async function getAllUsersService() {
  return await userRepository.getAll();
}
