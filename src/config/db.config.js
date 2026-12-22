import mongoose from "mongoose";

import { DEV_DB_URL, NODE_ENV, PROD_DB_URL } from "./env.js";

export default async function connectDB() {
  try {
    if (NODE_ENV === "development") {
      await mongoose.connect(DEV_DB_URL);
    } else {
      await mongoose.connect(PROD_DB_URL);
    }

    console.log(`Connected to DB from ${NODE_ENV} environment`);
  } catch (err) {
    console.log("Error : ", err);
  }
}
