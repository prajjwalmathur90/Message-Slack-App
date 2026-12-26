import mongoose from "mongoose";

export const JOIN_REQUEST_STATUS = Object.freeze({
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
});

const workspaceJoinRequestSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: [true, "Workspace ID is required"],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
    },
    status: {
      type: String,
      enum: Object.values(JOIN_REQUEST_STATUS),
      default: JOIN_REQUEST_STATUS.PENDING,
      required: true,
    },
    requestedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

// Guarantee at most one PENDING join request per (workspaceId, userId)
// while preserving historical APPROVED and REJECTED records.
workspaceJoinRequestSchema.index(
  { workspaceId: 1, userId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: JOIN_REQUEST_STATUS.PENDING },
  },
);

// Efficient admin listing filtered by workspace + status, sorted newest first.
workspaceJoinRequestSchema.index({
  workspaceId: 1,
  status: 1,
  requestedAt: -1,
});

const WorkspaceJoinRequest = mongoose.model(
  "WorkspaceJoinRequest",
  workspaceJoinRequestSchema,
);

export default WorkspaceJoinRequest;
