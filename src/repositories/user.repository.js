import User from "../schema/user.js";
import crudRepository from "./crud.repository.js";

export const userRepository = {
  ...crudRepository(User),
  getAll: async function () {
    return await User.find().select("-password");
  },
  getById: async function (id) {
    return await User.findById(id).select("-password");
  },
  getByEmail: async function (email) {
    return await User.findOne({ email });
  },
  getByUsername: async function (name) {
    return await User.findOne({ username: name }).select("-password");
  },
};
