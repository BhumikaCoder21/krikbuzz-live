import mongoose from "mongoose";

export async function connectDb(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  console.log(`Connected to MongoDB database "${mongoose.connection.name}"`);
}
