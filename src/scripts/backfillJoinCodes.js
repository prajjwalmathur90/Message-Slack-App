import connectDB from "../config/db.config.js";
import Workspace from "../schema/workspace.js";
import WorkspaceJoinRequest from "../schema/workspaceJoinRequest.js";
import {
  generateJoinCode,
  JOIN_CODE_REGEX,
} from "../utils/common/joinCode.js";

const MAX_RETRIES = 15;

async function assignUniqueSixDigitCode(workspaceId) {
  for (let attempt = 0; attempt < MAX_RETRIES; attempt += 1) {
    const candidate = generateJoinCode();
    try {
      await Workspace.updateOne(
        { _id: workspaceId },
        { $set: { joinCode: candidate, isActive: true } },
      );
      return candidate;
    } catch (error) {
      if (error?.code === 11000 && error?.keyPattern?.joinCode) {
        continue;
      }
      throw error;
    }
  }
  throw new Error(
    `Unable to assign unique join code for workspace ${workspaceId}`,
  );
}

async function runBackfill() {
  await connectDB();

  const workspaces = await Workspace.find({}, { name: 1, joinCode: 1, isActive: 1 });
  let updatedCount = 0;

  for (const workspace of workspaces) {
    const hasValidCode = JOIN_CODE_REGEX.test(String(workspace.joinCode || ""));
    const needsActive = typeof workspace.isActive !== "boolean";

    if (!hasValidCode) {
      const nextCode = await assignUniqueSixDigitCode(workspace._id);
      updatedCount += 1;
      console.log(
        `Backfilled workspace "${workspace.name}" (${workspace._id}) -> ${nextCode}`,
      );
    } else if (needsActive) {
      await Workspace.updateOne(
        { _id: workspace._id },
        { $set: { isActive: true } },
      );
      updatedCount += 1;
    }
  }

  // Ensure database-level unique/partial indexes are created after backfill
  await Workspace.syncIndexes();
  await WorkspaceJoinRequest.syncIndexes();

  console.log(
    `Backfill complete. Workspaces updated: ${updatedCount}. Indexes synced.`,
  );
  process.exit(0);
}

runBackfill().catch((err) => {
  console.error("Backfill failed:", err);
  process.exit(1);
});
