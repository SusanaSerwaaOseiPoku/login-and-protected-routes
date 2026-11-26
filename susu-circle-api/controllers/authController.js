import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { findUserByEmail } from "../data/store.js";
import { createHttpError } from "../middleware/errors.js";
import { getJwtSecret } from "../middleware/requireAuth.js";

const BCRYPT_ROUNDS = 10;

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

function issueToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
    },
    getJwtSecret(),
    { expiresIn: "2h" },
  );
}

export async function register(request, response, next) {
  try {
    const { users } = request.app.locals.data;
    const { name, email, password } = request.validatedAuth;

    if (findUserByEmail(users, email)) {
      return next(
        createHttpError(409, "An account with this email already exists."),
      );
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = {
      id: randomUUID(),
      name,
      email,
      passwordHash,
    };
    users.push(user);

    const token = issueToken(user);
    return response.status(201).json({
      token,
      user: toPublicUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(request, response, next) {
  try {
    const { users } = request.app.locals.data;
    const { email, password } = request.validatedAuth;

    const user = findUserByEmail(users, email);
    if (!user) {
      return next(createHttpError(401, "Invalid email or password."));
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      return next(createHttpError(401, "Invalid email or password."));
    }

    const token = issueToken(user);
    return response.json({
      token,
      user: toPublicUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export function getCurrentUser(request, response) {
  response.json({ user: request.user });
}
