import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import mongoose from "mongoose";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const API_URL = process.env.TEST_API_URL || "http://localhost:3000/api/v1";

function loadEnv() {
  const env = {};
  const envPath = path.resolve(__dirname, "../.env");
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const i = trimmed.indexOf("=");
    if (i > 0) {
      env[trimmed.slice(0, i).trim()] = trimmed
        .slice(i + 1)
        .trim()
        .replace(/^["']|["']$/g, "");
    }
  }
  return env;
}

let passed = 0;
function assert(name, condition, detail = "") {
  if (!condition) {
    throw new Error(`FAIL: ${name}${detail ? ` — ${detail}` : ""}`);
  }
  passed += 1;
  console.log(`PASS [${passed}]: ${name}${detail ? ` (${detail})` : ""}`);
}

function getCookie(res) {
  const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  const token = setCookies.find((c) => c.startsWith("token="));
  return token ? token.split(";")[0] : "";
}

async function signup(label, ts) {
  const res = await fetch(`${API_URL}/users/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: `jr_${label}_${ts}`,
      email: `jr_${label}_${ts}@example.com`,
      password: "TestPassword123!",
    }),
  });
  const body = await res.json();
  if (res.status !== 201) {
    throw new Error(`Signup failed for ${label}: ${res.status} ${JSON.stringify(body)}`);
  }
  return { user: body.data, cookie: getCookie(res) };
}

const ts = Date.now();
const createdUsers = [];
const createdWorkspaces = [];

try {
  // Setup users:
  // adminA (admin of Workspace A), adminA2 (second admin of Workspace A for concurrent approval),
  // adminB (admin of Workspace B), requester (non-member), requester2 (concurrent test user)
  const adminA = await signup("adma", ts);
  const adminA2 = await signup("adma2", ts);
  const adminB = await signup("admb", ts);
  const requester = await signup("req1", ts);
  const requester2 = await signup("req2", ts);
  const memberA = await signup("mema", ts);
  createdUsers.push(
    adminA.user.id,
    adminA2.user.id,
    adminB.user.id,
    requester.user.id,
    requester2.user.id,
    memberA.user.id,
  );

  // Create Workspace A (by adminA) and Workspace B (by adminB)
  const wsARes = await fetch(`${API_URL}/workspaces`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: adminA.cookie },
    body: JSON.stringify({ name: `Discovery WS A ${ts}`, description: "Test workspace A" }),
  });
  const wsA = (await wsARes.json()).data;
  createdWorkspaces.push(wsA._id);

  const wsBRes = await fetch(`${API_URL}/workspaces`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: adminB.cookie },
    body: JSON.stringify({ name: `Discovery WS B ${ts}`, description: "Test workspace B" }),
  });
  const wsB = (await wsBRes.json()).data;
  createdWorkspaces.push(wsB._id);

  assert(
    "Newly created workspaces receive valid 6-digit numeric join codes",
    /^\d{6}$/.test(wsA.joinCode) && /^\d{6}$/.test(wsB.joinCode) && wsA.joinCode !== wsB.joinCode,
    `wsA=${wsA.joinCode}, wsB=${wsB.joinCode}`,
  );

  // Promote adminA2 as second admin in Workspace A & add memberA as regular member
  await fetch(`${API_URL}/workspaces/${wsA._id}/members`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: adminA.cookie },
    body: JSON.stringify({ memberId: adminA2.user.id, role: "admin" }),
  });
  await fetch(`${API_URL}/workspaces/${wsA._id}/members`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: adminA.cookie },
    body: JSON.stringify({ memberId: memberA.user.id, role: "member" }),
  });

  // Scenario 1: Successfully finding a workspace using its join code (no sensitive fields leaked)
  const discoverRes = await fetch(`${API_URL}/workspaces/join-code/${wsA.joinCode}`, {
    headers: { Cookie: requester.cookie },
  });
  const discoverBody = await discoverRes.json();
  assert(
    "Find workspace by 6-digit join code returns only basic info",
    discoverRes.status === 200 &&
      discoverBody.data?.id === wsA._id &&
      discoverBody.data?.name === wsA.name &&
      discoverBody.data?.joinCode === wsA.joinCode &&
      !("members" in discoverBody.data) &&
      !("channels" in discoverBody.data),
    `keys=${Object.keys(discoverBody.data || {}).join(",")}`,
  );

  // Scenario 2: Searching with an invalid join code
  const badCodeRes = await fetch(`${API_URL}/workspaces/join-code/ABC123`, {
    headers: { Cookie: requester.cookie },
  });
  assert("Invalid join code format rejected with 400", badCodeRes.status === 400);

  // Scenario 3: Searching with a nonexistent join code
  const missingCode = wsA.joinCode === "000000" ? "999999" : "000000";
  const missingCodeRes = await fetch(`${API_URL}/workspaces/join-code/${missingCode}`, {
    headers: { Cookie: requester.cookie },
  });
  assert(
    "Nonexistent join code returns 404",
    missingCodeRes.status === 404,
    `code=${missingCode}`,
  );

  // Scenario 4: Submit join request (also verify body impersonation userId is ignored!)
  const createReqRes = await fetch(`${API_URL}/workspaces/${wsA._id}/join-requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: requester.cookie },
    body: JSON.stringify({ userId: adminB.user.id }),
  });
  const createReqBody = await createReqRes.json();
  const req1 = createReqBody.data;
  assert(
    "Submit join request creates PENDING request using authenticated user (ignores body userId)",
    createReqRes.status === 201 &&
      req1.status === "PENDING" &&
      req1.user.id === requester.user.id &&
      req1.reviewedAt === null &&
      req1.reviewedBy === null,
    `reqId=${req1.id}`,
  );

  // Scenario 5: Prevent duplicate pending requests
  const dupReqRes = await fetch(`${API_URL}/workspaces/${wsA._id}/join-requests`, {
    method: "POST",
    headers: { Cookie: requester.cookie },
  });
  assert("Duplicate pending request rejected with 409", dupReqRes.status === 409);

  // Scenario 6: Prevent requests from existing workspace members
  const memberReqRes = await fetch(`${API_URL}/workspaces/${wsA._id}/join-requests`, {
    method: "POST",
    headers: { Cookie: memberA.cookie },
  });
  assert(
    "Existing workspace member cannot submit join request (409)",
    memberReqRes.status === 409,
  );

  // Scenario 8: Admin can fetch requests (filtered by PENDING)
  const adminListRes = await fetch(
    `${API_URL}/workspaces/${wsA._id}/join-requests?status=PENDING&page=1&limit=10`,
    { headers: { Cookie: adminA.cookie } },
  );
  const adminListBody = await adminListRes.json();
  assert(
    "Admin fetches paginated PENDING join requests without leaking password",
    adminListRes.status === 200 &&
      adminListBody.data.length === 1 &&
      adminListBody.data[0].id === req1.id &&
      !("password" in (adminListBody.data[0].user || {})) &&
      adminListBody.pagination?.total === 1,
  );

  // Scenario 9: Normal member cannot fetch administrative requests
  const memberListRes = await fetch(
    `${API_URL}/workspaces/${wsA._id}/join-requests`,
    { headers: { Cookie: memberA.cookie } },
  );
  assert("Normal member denied admin join requests list (403)", memberListRes.status === 403);

  // Scenario 15: Admin of Workspace B cannot view/approve/reject Workspace A requests
  const crossListRes = await fetch(
    `${API_URL}/workspaces/${wsA._id}/join-requests`,
    { headers: { Cookie: adminB.cookie } },
  );
  const crossApproveRes = await fetch(
    `${API_URL}/workspaces/${wsA._id}/join-requests/${req1.id}/approve`,
    { method: "PATCH", headers: { Cookie: adminB.cookie } },
  );
  const crossWorkspaceReqRes = await fetch(
    `${API_URL}/workspaces/${wsB._id}/join-requests/${req1.id}/approve`,
    { method: "PATCH", headers: { Cookie: adminB.cookie } },
  );
  assert(
    "Cross-workspace admin actions rejected cleanly (403 / 403 / 404)",
    crossListRes.status === 403 &&
      crossApproveRes.status === 403 &&
      crossWorkspaceReqRes.status === 404,
  );

  // Scenario 12 & 13: Reject pending request & ensure user NOT added as member
  const rejectRes = await fetch(
    `${API_URL}/workspaces/${wsA._id}/join-requests/${req1.id}/reject`,
    { method: "PATCH", headers: { Cookie: adminA.cookie } },
  );
  const rejectBody = await rejectRes.json();
  const wsAfterRejectRes = await fetch(`${API_URL}/workspaces/${wsA._id}`, {
    headers: { Cookie: adminA.cookie },
  });
  const wsAfterReject = (await wsAfterRejectRes.json()).data;
  assert(
    "Reject updates status to REJECTED, records reviewer, and does not create membership",
    rejectRes.status === 200 &&
      rejectBody.data.request.status === "REJECTED" &&
      Boolean(rejectBody.data.request.reviewedAt) &&
      rejectBody.data.request.reviewedBy?.id === adminA.user.id &&
      !wsAfterReject.members.some((m) => String(m.memberId._id) === String(requester.user.id)),
  );

  // Scenario 14: Prevent repeated rejection or approving a rejected request
  const repeatRejectRes = await fetch(
    `${API_URL}/workspaces/${wsA._id}/join-requests/${req1.id}/reject`,
    { method: "PATCH", headers: { Cookie: adminA.cookie } },
  );
  const approveRejectedRes = await fetch(
    `${API_URL}/workspaces/${wsA._id}/join-requests/${req1.id}/approve`,
    { method: "PATCH", headers: { Cookie: adminA.cookie } },
  );
  assert(
    "Rejected request cannot be rejected or approved again (409 / 409)",
    repeatRejectRes.status === 409 && approveRejectedRes.status === 409,
  );

  // Scenario 7: Allow new request after rejection while preserving history
  const reReqRes = await fetch(`${API_URL}/workspaces/${wsA._id}/join-requests`, {
    method: "POST",
    headers: { Cookie: requester.cookie },
  });
  const req2 = (await reReqRes.json()).data;
  const allReqRes = await fetch(
    `${API_URL}/workspaces/${wsA._id}/join-requests`,
    { headers: { Cookie: adminA.cookie } },
  );
  const allReqBody = await allReqRes.json();
  assert(
    "User can submit new request after rejection and history is preserved",
    reReqRes.status === 201 &&
      req2.id !== req1.id &&
      allReqBody.data.length === 2 &&
      allReqBody.data.some((r) => r.id === req1.id && r.status === "REJECTED") &&
      allReqBody.data.some((r) => r.id === req2.id && r.status === "PENDING"),
  );

  // Scenario 10 & 11: Approve pending request -> creates member role inside transaction
  const approveRes = await fetch(
    `${API_URL}/workspaces/${wsA._id}/join-requests/${req2.id}/approve`,
    { method: "PATCH", headers: { Cookie: adminA.cookie } },
  );
  const approveBody = await approveRes.json();
  const approvedMember = approveBody.data.workspace.members.find(
    (m) => String(m.memberId._id) === String(requester.user.id),
  );
  assert(
    "Approve sets APPROVED, records reviewer, and adds requester with member role",
    approveRes.status === 200 &&
      approveBody.data.request.status === "APPROVED" &&
      approveBody.data.request.reviewedBy?.id === adminA.user.id &&
      approvedMember?.role === "member",
  );

  // Scenario 14 (part 2): Cannot approve an already-approved request
  const repeatApproveRes = await fetch(
    `${API_URL}/workspaces/${wsA._id}/join-requests/${req2.id}/approve`,
    { method: "PATCH", headers: { Cookie: adminA.cookie } },
  );
  assert("Already-approved request cannot be approved again (409)", repeatApproveRes.status === 409);

  // Scenario 16a: Concurrent duplicate pending request submissions by same user
  const [dupRace1, dupRace2] = await Promise.all([
    fetch(`${API_URL}/workspaces/${wsA._id}/join-requests`, {
      method: "POST",
      headers: { Cookie: requester2.cookie },
    }),
    fetch(`${API_URL}/workspaces/${wsA._id}/join-requests`, {
      method: "POST",
      headers: { Cookie: requester2.cookie },
    }),
  ]);
  const dupStatuses = [dupRace1.status, dupRace2.status].sort();
  assert(
    "Concurrent duplicate pending submissions allow one 201 and reject the other with 409",
    dupStatuses[0] === 201 && dupStatuses[1] === 409,
    `statuses=${dupStatuses.join(",")}`,
  );
  const reqConcurrentBody =
    dupRace1.status === 201 ? await dupRace1.json() : await dupRace2.json();
  const reqConcurrent = reqConcurrentBody.data;

  // Scenario 16b: Concurrent approval requests by two admins on the same pending request
  const [race1, race2] = await Promise.all([
    fetch(`${API_URL}/workspaces/${wsA._id}/join-requests/${reqConcurrent.id}/approve`, {
      method: "PATCH",
      headers: { Cookie: adminA.cookie },
    }),
    fetch(`${API_URL}/workspaces/${wsA._id}/join-requests/${reqConcurrent.id}/approve`, {
      method: "PATCH",
      headers: { Cookie: adminA2.cookie },
    }),
  ]);
  const statuses = [race1.status, race2.status].sort();
  const finalWsRes = await fetch(`${API_URL}/workspaces/${wsA._id}`, {
    headers: { Cookie: adminA.cookie },
  });
  const finalWs = (await finalWsRes.json()).data;
  const req2MemberEntries = finalWs.members.filter(
    (m) => String(m.memberId._id) === String(requester2.user.id),
  );
  assert(
    "Concurrent approvals allow exactly one 200, reject the other with 409, and create zero duplicate memberships",
    statuses[0] === 200 && statuses[1] === 409 && req2MemberEntries.length === 1,
    `statuses=${statuses.join(",")}, memberEntries=${req2MemberEntries.length}`,
  );

  // Bonus: Verify rate limiting on /join-code/:joinCode triggers 429 after 20 requests
  let got429 = false;
  for (let i = 0; i < 22; i += 1) {
    const rlRes = await fetch(`${API_URL}/workspaces/join-code/${wsB.joinCode}`, {
      headers: { Cookie: requester2.cookie },
    });
    if (rlRes.status === 429) {
      got429 = true;
      break;
    }
  }
  assert("Join code discovery endpoint enforces rate limiting (429)", got429);

  console.log(`\nALL ${passed} JOIN REQUEST & DISCOVERY TESTS PASSED!`);
} finally {
  const env = loadEnv();
  const dbUrl = env.NODE_ENV === "development" ? env.DEV_DB_URL : env.PROD_DB_URL;
  await mongoose.connect(dbUrl);
  const db = mongoose.connection.db;
  const toOid = (id) => new mongoose.Types.ObjectId(id);

  if (createdWorkspaces.length) {
    const wsOids = createdWorkspaces.map(toOid);
    await db.collection("workspacejoinrequests").deleteMany({ workspaceId: { $in: wsOids } });
    await db.collection("messages").deleteMany({ workspaceId: { $in: wsOids } });
    await db.collection("channels").deleteMany({ workspaceId: { $in: wsOids } });
    await db.collection("workspaces").deleteMany({ _id: { $in: wsOids } });
  }
  const delU = createdUsers.length
    ? (await db.collection("users").deleteMany({ _id: { $in: createdUsers.map(toOid) } })).deletedCount
    : 0;
  console.log(`CLEANUP: workspaces=${createdWorkspaces.length}, users=${delU}`);
  await mongoose.disconnect();
}
