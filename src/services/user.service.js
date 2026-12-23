import { userRepository } from "../repositories/user.repository.js";

export async function signUpService(data) {
  const newUser = await userRepository.create(data);
  return newUser;
}
