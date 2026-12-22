import User from "../schema/user.js";
import crudRepository from "./crud.repository.js";

export const userRepository = {
  ...crudRepository(User),
  getByEmail: async function (email) {
    return await User.findOne({ email });
  },
  getByUsername: async function (name) {
    return await User.findOne({ username: name }).select("-password");
  },
};
