import { createHttpError } from "./errors.js";

export default function requireGroupOwner(request, _response, next) {
  if (!request.user) {
    return next(createHttpError(401, "Authentication required."));
  }
  if (!request.group) {
    return next(createHttpError(404, "Group not found."));
  }
  if (String(request.group.ownerId) !== String(request.user.id)) {
    return next(
      createHttpError(403, "Only the group owner can update or delete this group."),
    );
  }
  return next();
}
