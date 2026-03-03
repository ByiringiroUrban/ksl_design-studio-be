/**
 * Promote a user to admin by email.
 * Usage: node scripts/make-admin.js user@example.com
 * Requires: DATABASE_URL in .env (load from backend folder: node scripts/make-admin.js ...)
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const User = require("../src/models/User");

const email = process.argv[2];
if (!email) {
  console.error("Usage: node scripts/make-admin.js <email>");
  process.exit(1);
}

mongoose
  .connect(process.env.DATABASE_URL)
  .then(async () => {
    const user = await User.findOneAndUpdate(
      { email: email.trim().toLowerCase() },
      { role: "admin" },
      { new: true }
    );
    if (!user) {
      console.error("No user found with email:", email);
      process.exit(1);
    }
    console.log("User is now admin:", user.email);
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
