import asyncHandler from "../middleware/asyncHandler.js";
import Contribution from "../models/Contribution.js";

export const listContributions = asyncHandler(async (request, response) => {
  const filter = request.group ? { groupId: request.group._id } : {};
  const contributions = await Contribution.find(filter).sort({ createdAt: 1 });
  response.json(contributions);
});

export const createContribution = asyncHandler(async (request, response) => {
  const body = request.body || {};
  const contribution = await Contribution.create({
    groupId: request.group._id,
    memberId: request.member._id,
    memberName: request.member.name,
    amount: request.validatedContribution.amount,
    date:
      typeof body.date === "string" && body.date.trim()
        ? body.date.trim()
        : new Date().toISOString().slice(0, 10),
    round:
      Number(body.round) > 0 ? Number(body.round) : request.group.currentRound,
  });

  request.member.paid = true;
  await request.member.save();

  response.status(201).json(contribution);
});
