import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createStarterData } from "../data/store.js";
import { createApp } from "../server.js";

process.env.JWT_SECRET ||= "test-only-jwt-secret-for-susu-circle-api";

let server;
let baseUrl;
let store;

before(async () => {
  store = createStarterData();
  server = createApp(store).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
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

test("auth register hashes passwords, rejects duplicate emails with 409, and login returns a token or 401", async () => {
  const registered = await request("/auth/register", {
    method: "POST",
    body: {
      name: "Yaa Asantewaa",
      email: "Yaa@Susu.Test",
      password: "secret-password",
    },
  });
  assert.equal(registered.response.status, 201);
  assert.ok(registered.payload.token);
  assert.equal(registered.payload.user.email, "yaa@susu.test");
  assert.equal(registered.payload.user.passwordHash, undefined);
  assert.equal(registered.payload.user.password, undefined);

  const savedUser = store.users.find((user) => user.email === "yaa@susu.test");
  assert.ok(savedUser);
  assert.equal(savedUser.password, undefined);
  assert.notEqual(savedUser.passwordHash, "secret-password");
  assert.match(savedUser.passwordHash, /^\$2[aby]\$/);

  const duplicate = await request("/auth/register", {
    method: "POST",
    body: {
      name: "Another Yaa",
      email: "  yaa@susu.test ",
      password: "different-password",
    },
  });
  assert.equal(duplicate.response.status, 409);

  const loggedIn = await request("/auth/login", {
    method: "POST",
    body: {
      email: "yaa@susu.test",
      password: "secret-password",
    },
  });
  assert.equal(loggedIn.response.status, 200);
  assert.ok(loggedIn.payload.token);
  assert.equal(loggedIn.payload.user.id, savedUser.id);

  const wrongPassword = await request("/auth/login", {
    method: "POST",
    body: {
      email: "yaa@susu.test",
      password: "wrong-password",
    },
  });
  assert.equal(wrongPassword.response.status, 401);

  const unknownEmail = await request("/auth/login", {
    method: "POST",
    body: {
      email: "nobody@susu.test",
      password: "secret-password",
    },
  });
  assert.equal(unknownEmail.response.status, 401);

  const meWithoutToken = await request("/auth/me");
  assert.equal(meWithoutToken.response.status, 401);

  const meWithBadToken = await request("/auth/me", { token: "not-a-valid-jwt" });
  assert.equal(meWithBadToken.response.status, 401);

  const meWithToken = await request("/auth/me", {
    token: loggedIn.payload.token,
  });
  assert.equal(meWithToken.response.status, 200);
  assert.equal(meWithToken.payload.user.email, "yaa@susu.test");
});

test("GET /groups stays public while every POST, PATCH, and DELETE requires authentication (401)", async () => {
  const publicGroups = await request("/groups");
  assert.equal(publicGroups.response.status, 200);
  assert.equal(publicGroups.payload.length, 2);

  const protectedCalls = [
    ["/groups", "POST", { name: "Blocked Circle", contributionAmount: 20 }],
    ["/groups/market-circle", "PATCH", { name: "Renamed" }],
    ["/groups/market-circle", "DELETE", undefined],
    ["/members", "POST", { name: "Kwame", groupId: "market-circle" }],
    ["/members/ama", "PATCH", { paid: false }],
    ["/members/ama", "DELETE", undefined],
    [
      "/contributions",
      "POST",
      { groupId: "market-circle", memberId: "esi", amount: 50 },
    ],
  ];

  for (const [path, method, body] of protectedCalls) {
    const result = await request(path, { method, body });
    assert.equal(
      result.response.status,
      401,
      `Expected 401 for unauthenticated ${method} ${path}`,
    );
  }
});

test("groups save ownerId and only the owner may update or delete a group (403 for anyone else)", async () => {
  const amaLogin = await request("/auth/login", {
    method: "POST",
    body: { email: "ama@susu.test", password: "password123" },
  });
  assert.equal(amaLogin.response.status, 200);
  const amaToken = amaLogin.payload.token;

  const kojoLogin = await request("/auth/login", {
    method: "POST",
    body: { email: "kojo@susu.test", password: "password123" },
  });
  assert.equal(kojoLogin.response.status, 200);
  const kojoToken = kojoLogin.payload.token;

  const created = await request("/groups", {
    method: "POST",
    token: amaToken,
    body: {
      name: "Ama Circle",
      contributionAmount: 40,
      frequency: "weekly",
      startDate: "2026-11-20",
      ownerId: "user-kojo",
    },
  });
  assert.equal(created.response.status, 201);
  assert.equal(created.payload.ownerId, "user-ama");

  const forbiddenUpdate = await request(`/groups/${created.payload.id}`, {
    method: "PATCH",
    token: kojoToken,
    body: { name: "Hijacked Circle" },
  });
  assert.equal(forbiddenUpdate.response.status, 403);

  const forbiddenDelete = await request(`/groups/${created.payload.id}`, {
    method: "DELETE",
    token: kojoToken,
  });
  assert.equal(forbiddenDelete.response.status, 403);

  const ownerUpdate = await request(`/groups/${created.payload.id}`, {
    method: "PATCH",
    token: amaToken,
    body: { name: "Ama Updated Circle", contributionAmount: 60 },
  });
  assert.equal(ownerUpdate.response.status, 200);
  assert.equal(ownerUpdate.payload.name, "Ama Updated Circle");
  assert.equal(ownerUpdate.payload.contributionAmount, 60);
  assert.equal(ownerUpdate.payload.ownerId, "user-ama");

  const ownerDelete = await request(`/groups/${created.payload.id}`, {
    method: "DELETE",
    token: amaToken,
  });
  assert.equal(ownerDelete.response.status, 204);
  assert.equal(
    (await request(`/groups/${created.payload.id}`)).response.status,
    404,
  );
});

test("authenticated CRUD and validation work for groups, members, and contributions", async () => {
  const login = await request("/auth/login", {
    method: "POST",
    body: { email: "ama@susu.test", password: "password123" },
  });
  const token = login.payload.token;

  const lookup = await request("/groups/market-circle");
  assert.equal(lookup.response.status, 200);
  assert.equal(lookup.payload.name, "Market Women Circle");

  const missing = await request("/groups/missing");
  assert.equal(missing.response.status, 404);
  assert.equal((await request("/not-an-endpoint")).response.status, 404);

  const invalidGroup = await request("/groups", {
    method: "POST",
    token,
    body: { name: " ", contributionAmount: 30 },
  });
  assert.equal(invalidGroup.response.status, 400);

  const createdMember = await request("/members", {
    method: "POST",
    token,
    body: { name: "Nana", groupId: "market-circle" },
  });
  assert.equal(createdMember.response.status, 201);
  assert.equal(createdMember.payload.paid, false);

  const paid = await request(`/members/${createdMember.payload.id}`, {
    method: "PATCH",
    token,
    body: { status: "paid" },
  });
  assert.equal(paid.response.status, 200);
  assert.equal(paid.payload.paid, true);

  const deletedMember = await request(`/members/${createdMember.payload.id}`, {
    method: "DELETE",
    token,
  });
  assert.equal(deletedMember.response.status, 204);

  const createdContribution = await request("/contributions", {
    method: "POST",
    token,
    body: {
      groupId: "market-circle",
      memberId: "esi",
      amount: 50,
      date: "2026-11-20",
    },
  });
  assert.equal(createdContribution.response.status, 201);
  assert.equal(createdContribution.payload.memberName, "Esi");
  assert.equal(createdContribution.payload.amount, 50);
});
