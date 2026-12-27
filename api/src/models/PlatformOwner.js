import { Schema, model } from "mongoose";

// Manages companies. Not a user of any company, and can't open their data.
const platformOwnerSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
  },
  { timestamps: true }
);

export default model("PlatformOwner", platformOwnerSchema);
