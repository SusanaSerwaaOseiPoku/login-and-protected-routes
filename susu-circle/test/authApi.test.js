import assert from "node:assert/strict";
import test from "node:test";
import {
  api,
  attachAuthHeader,
  clearAuthToken,
  getAuthToken,
  setAuthToken,
} from "../src/api.js";

test("Axios auth helper attaches Bearer token and clears it on logout", () => {
  clearAuthToken();
  assert.equal(getAuthToken(), "");

  const unauthenticated = attachAuthHeader({ headers: {} });
  assert.equal(unauthenticated.headers.Authorization, undefined);

  setAuthToken("sample.jwt.token");
  assert.equal(getAuthToken(), "sample.jwt.token");
  assert.equal(
    api.defaults.headers.common.Authorization,
    "Bearer sample.jwt.token",
  );

  const authenticated = attachAuthHeader({ headers: {} });
  assert.equal(authenticated.headers.Authorization, "Bearer sample.jwt.token");

  clearAuthToken();
  assert.equal(getAuthToken(), "");
  assert.equal(api.defaults.headers.common.Authorization, undefined);
});
