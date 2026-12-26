import WorkspaceJoinRequest, {
  JOIN_REQUEST_STATUS,
} from "../schema/workspaceJoinRequest.js";
import crudRepository from "./crud.repository.js";

const REQUEST_POPULATE = [
  { path: "userId", select: "username email avatar" },
  { path: "reviewedBy", select: "username email avatar" },
];

const workspaceJoinRequestRepository = {
  ...crudRepository(WorkspaceJoinRequest),
  findPending: async function (workspaceId, userId, session = null) {
    const query = WorkspaceJoinRequest.findOne({
      workspaceId,
      userId,
      status: JOIN_REQUEST_STATUS.PENDING,
    });
    if (session) {
      query.session(session);
    }
    return await query;
  },
  findByIdInWorkspace: async function (requestId, workspaceId, session = null) {
    const query = WorkspaceJoinRequest.findOne({ _id: requestId, workspaceId });
    if (session) {
      query.session(session);
    }
    return await query;
  },
  getPaginatedByWorkspace: async function (
    workspaceId,
    { status, page = 1, limit = 20 },
  ) {
    const filter = { workspaceId };
    if (status) {
      filter.status = status;
    }

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      WorkspaceJoinRequest.find(filter)
        .sort({ requestedAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .populate(REQUEST_POPULATE),
      WorkspaceJoinRequest.countDocuments(filter),
    ]);

    return { items, total, page, limit };
  },
  atomicTransitionFromPending: async function ({
    requestId,
    workspaceId,
    toStatus,
    reviewedBy,
    session = null,
  }) {
    const options = {
      returnDocument: "after",
      ...(session ? { session } : {}),
    };

    return await WorkspaceJoinRequest.findOneAndUpdate(
      {
        _id: requestId,
        workspaceId,
        status: JOIN_REQUEST_STATUS.PENDING,
      },
      {
        $set: {
          status: toStatus,
          reviewedBy,
          reviewedAt: new Date(),
        },
      },
      options,
    ).populate(REQUEST_POPULATE);
  },
};

export default workspaceJoinRequestRepository;
