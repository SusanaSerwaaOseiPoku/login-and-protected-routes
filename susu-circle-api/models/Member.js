import mongoose from "mongoose";

const memberSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: [true, "Group ID is required."],
    },
    name: {
      type: String,
      required: [true, "Member name is required."],
      trim: true,
    },
    paid: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

const Member = mongoose.models.Member || mongoose.model("Member", memberSchema);

export default Member;
