import mongoose from "mongoose";

import { JOIN_CODE_REGEX } from "../utils/common/joinCode.js";

const workspaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Workspace name is required"],
      unique: true,
    },
    description: {
      type: String,
    },
    members: [
      {
        memberId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        role: {
          type: String,
          enum: ["admin", "member"],
          default: "member",
        },
      },
    ],
    joinCode: {
      type: String,
      required: [true, "JoinCode is Required"],
      unique: true,
      match: [JOIN_CODE_REGEX, "Join code must be exactly 6 numeric digits"],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    channels: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Channel",
      },
    ],
  },
  { timestamps: true },
);

const Workspace = mongoose.model("Workspace", workspaceSchema);
export default Workspace;
