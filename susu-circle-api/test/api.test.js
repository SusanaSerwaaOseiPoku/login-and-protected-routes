import assert from "node:assert/strict";
import { after, before, beforeEach, mock, test } from "node:test";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Contribution from "../models/Contribution.js";
import Group from "../models/Group.js";
import Member from "../models/Member.js";
import User from "../models/User.js";
import { createApp } from "../server.js";

process.env.JWT_SECRET ||= "test-only-jwt-secret-for-susu-circle-api";

let server;
let baseUrl;
let collections;

function makeQuery(items) {
  return {
    sort() {
      return Promise.resolve([...items]);
    },
    then(resolve, reject) {
      return Promise.resolve([...items]).then(resolve, reject);
    },
  };
}

function wireModel(Model, key) {
  mock.method(Model, "find", (filter = {}) => {
    const matches = collections[key].filter((doc) =>
      Object.entries(filter).every(
        ([field, value]) => String(doc[field]) === String(value),
      ),
    );
    return makeQuery(matches);
  });

  mock.method(Model, "findOne", async (filter = {}) => {
    return (
      collections[key].find((doc) =>
        Object.entries(filter).every(
          ([field, value]) => String(doc[field]) === String(value),
        ),
      ) || null
    );
  });

  mock.method(Model, "findById", async (id) => {
    return collections[key].find((doc) => String(doc._id) === String(id)) || null;
  });

  mock.method(Model, "create", async (payload) => {
    const doc = new Model(payload);
    await doc.validate();
    doc.save = async function saveMock() {
      await this.validate();
      return this;
    };
    collections[key].push(doc);
    return doc;
  });

  mock.method(Model, "findByIdAndDelete", async (id) => {
    const index = collections[key].findIndex(
      (doc) => String(doc._id) === String(id),
    );
    if (index === -1) return null;
    const [removed] = collections[key].splice(index, 1);
    return removed;
  });

  mock.method(Model, "deleteMany", async (filter = {}) => {
    const beforeCount = collections[key].length;
    collections[key] = collections[key].filter(
      (doc) =>
        !Object.entries(filter).every(
          ([field, value]) => String(doc[field]) === String(value),
        ),
    );
    return { deletedCount: beforeCount - collections[key].length };
  });
}

before(async () => {
  collections = { users: [], groups: [], members: [], contributions: [] };
  wireModel(User, "users");
  wireModel(Group, "groups");
  wireModel(Member, "members");
  wireModel(Contribution, "contributions");

  server = createApp().listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(() => {
  collections.users = [];
  collections.groups = [];
  collections.members = [];
  collections.contributions = [];
});

after(async () => {
  mock.restoreAll();
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

async function request(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers["content-type"] = "application/json";
  }
  if (token) {
    headers.authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = response.status === 204 ? undefined : await response.json();
  return { response, payload };
}

test("connectDB requires MONGO_URI and Mongoose models enforce required fields and defaults", async () => {
  await assert.rejects(() => connectDB(""), /MONGO_URI/);

  const user = new User({
    name: "Ama",
    email: "AMA@SUSU.TEST",
    passwordHash: "$2a$10$examplehash",
  });
  await user.validate();
  assert.equal(user.email, "ama@susu.test");
  assert.equal(user.toJSON().passwordHash, undefined);

  const group = new Group({
    name: "Market Circle",
    contributionAmount: 50,
    ownerId: user._id,
  });
  await group.validate();
  assert.equal(group.frequency, "weekly");
  assert.equal(group.currentRound, 1);
  assert.match(group.startDate, /^\d{4}-\d{2}-\d{2}$/);

  const member = new Member({ groupId: group._id, name: "Esi" });
  await member.validate();
  assert.equal(member.paid, false);

  const contribution = new Contribution({
    groupId: group._id,
    memberId: member._id,
    memberName: "Esi",
    amount: 50,
  });
  await contribution.validate();
  assert.equal(contribution.round, 1);
  assert.match(contribution.date, /^\d{4}-\d{2}-\d{2}$/);

  const badGroup = new Group({ name: "", contributionAmount: 0 });
  await assert.rejects(() => badGroup.validate());
});

test("auth register hashes passwords, returns 409 on duplicate emails, and login returns JWT or 401", async () => {
  const registered = await request("/auth/register", {
    method: "POST",
    body: {
      name: "Ama Mensah",
      email: "Ama@Susu.Test",
      password: "password123",
    },
  });
  assert.equal(registered.response.status, 201);
  assert.ok(registered.payload.token);
  assert.ok(mongoose.isValidObjectId(registered.payload.user._id));
  assert.equal(registered.payload.user.email, "ama@susu.test");
  assert.equal(registered.payload.user.passwordHash, undefined);

  assert.equal(collections.users.length, 1);
  assert.match(collections.users[0].passwordHash, /^\$2[aby]\$/);

  const duplicate = await request("/auth/register", {
    method: "POST",
    body: {
      name: "Duplicate Ama",
      email: "ama@susu.test",
      password: "otherpassword",
    },
  });
  assert.equal(duplicate.response.status, 409);

  const wrongPassword = await request("/auth/login", {
    method: "POST",
    body: { email: "ama@susu.test", password: "wrong" },
  });
  assert.equal(wrongPassword.response.status, 401);

  const loggedIn = await request("/auth/login", {
    method: "POST",
    body: { email: "ama@susu.test", password: "password123" },
  });
  assert.equal(loggedIn.response.status, 200);
  assert.ok(loggedIn.payload.token);

  const me = await request("/auth/me", { token: loggedIn.payload.token });
  assert.equal(me.response.status, 200);
  assert.equal(me.payload.user.email, "ama@susu.test");
});

test("findGroup returns 400 for a bad ObjectId and 404 for a valid missing ObjectId; GET /groups stays public and writes require 401", async () => {
  const publicGroups = await request("/groups");
  assert.equal(publicGroups.response.status, 200);
  assert.deepEqual(publicGroups.payload, []);

  const badId = await request("/groups/not-a-valid-object-id");
  assert.equal(badId.response.status, 400);

  const missingId = new mongoose.Types.ObjectId().toString();
  const notFound = await request(`/groups/${missingId}`);
  assert.equal(notFound.response.status, 404);

  const blocked = [
    ["/groups", "POST", { name: "Blocked", contributionAmount: 20 }],
    [`/groups/${missingId}`, "PATCH", { name: "Blocked" }],
    [`/groups/${missingId}`, "DELETE", undefined],
    ["/members", "POST", { name: "Esi", groupId: missingId }],
    [`/members/${missingId}`, "PATCH", { paid: true }],
    [`/members/${missingId}`, "DELETE", undefined],
    [
      "/contributions",
      "POST",
      { groupId: missingId, memberId: missingId, amount: 50 },
    ],
  ];

  for (const [path, method, body] of blocked) {
    const res = await request(path, { method, body });
    assert.equal(res.response.status, 401, `Expected 401 for ${method} ${path}`);
  }
});

test("MongoDB CRUD preserves ownerId, enforces 403 for non-owners, and handles members and contributions with _id", async () => {
  const ama = await request("/auth/register", {
    method: "POST",
    body: { name: "Ama", email: "ama@susu.test", password: "password123" },
  });
  const kojo = await request("/auth/register", {
    method: "POST",
    body: { name: "Kojo", email: "kojo@susu.test", password: "password123" },
  });

  const amaToken = ama.payload.token;
  const kojoToken = kojo.payload.token;

  const createdGroup = await request("/groups", {
    method: "POST",
    token: amaToken,
    body: {
      name: "Market Women Circle",
      contributionAmount: 50,
      frequency: "weekly",
      startDate: "2026-11-01",
    },
  });
  assert.equal(createdGroup.response.status, 201);
  const groupId = createdGroup.payload._id;
  assert.ok(mongoose.isValidObjectId(groupId));
  assert.equal(createdGroup.payload.ownerId, ama.payload.user._id);

  assert.equal(
    (
      await request(`/groups/${groupId}`, {
        method: "PATCH",
        token: kojoToken,
        body: { name: "Hijack" },
      })
    ).response.status,
    403,
  );
  assert.equal(
    (
      await request(`/groups/${groupId}`, {
        method: "DELETE",
        token: kojoToken,
      })
    ).response.status,
    403,
  );

  const updatedGroup = await request(`/groups/${groupId}`, {
    method: "PATCH",
    token: amaToken,
    body: { name: "Market Circle Updated", contributionAmount: 75 },
  });
  assert.equal(updatedGroup.response.status, 200);
  assert.equal(updatedGroup.payload.name, "Market Circle Updated");

  const member = await request("/members", {
    method: "POST",
    token: amaToken,
    body: { name: "Esi", groupId },
  });
  assert.equal(member.response.status, 201);
  const memberId = member.payload._id;
  assert.ok(mongoose.isValidObjectId(memberId));
  assert.equal(member.payload.paid, false);

  const badMemberPatch = await request("/members/bad-id", {
    method: "PATCH",
    token: amaToken,
    body: { paid: true },
  });
  assert.equal(badMemberPatch.response.status, 400);

  const contribution = await request("/contributions", {
    method: "POST",
    token: amaToken,
    body: { groupId, memberId, amount: 75, date: "2026-11-20" },
  });
  assert.equal(contribution.response.status, 201);
  assert.equal(contribution.payload.memberName, "Esi");

  const membersAfter = await request(`/members?groupId=${groupId}`);
  assert.equal(membersAfter.response.status, 200);
  assert.equal(membersAfter.payload[0].paid, true);

  const deletedGroup = await request(`/groups/${groupId}`, {
    method: "DELETE",
    token: amaToken,
  });
  assert.equal(deletedGroup.response.status, 204);
  assert.equal(collections.members.length, 0);
  assert.equal(collections.contributions.length, 0);
});
