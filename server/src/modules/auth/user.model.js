import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["fan", "admin"], default: "fan" },
  },
  { timestamps: true, versionKey: false },
);

userSchema.methods.toPublic = function toPublic() {
  return { id: this.id, email: this.email, name: this.name, role: this.role };
};

export const User = mongoose.model("User", userSchema);
