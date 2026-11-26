import asyncHandler from "../middleware/asyncHandler.js";
import Contribution from "../models/Contribution.js";
import Group from "../models/Group.js";
import Member from "../models/Member.js";

export const listGroups = asyncHandler(async (_request, response) => {
  const groups = await Group.find().sort({ createdAt: 1 });
  response.json(groups);
});

export function getGroup(request, response) {
  response.json(request.group);
}

export const createGroup = asyncHandler(async (request, response) => {
  const body = request.validatedGroup;
  const group = await Group.create({
    name: body.name,
    contributionAmount: body.contributionAmount,
    frequency: body.frequency || "weekly",
    startDate: body.startDate || new Date().toISOString().slice(0, 10),
    currentRound: Number(body.currentRound) > 0 ? Number(body.currentRound) : 1,
    ownerId: request.user.id,
  });
  response.status(201).json(group);
});

export const updateGroup = asyncHandler(async (request, response) => {
  Object.assign(request.group, request.validatedGroupUpdate);
  const updatedGroup = await request.group.save();
  response.json(updatedGroup);
});

export const deleteGroup = asyncHandler(async (request, response) => {
  const groupId = request.group._id;
  await Promise.all([
    Member.deleteMany({ groupId }),
    Contribution.deleteMany({ groupId }),
    Group.findByIdAndDelete(groupId),
  ]);
  response.status(204).end();
});
