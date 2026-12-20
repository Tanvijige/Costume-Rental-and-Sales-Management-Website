const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const username = encodeURIComponent(process.env.MONGODB_USERNAME);
    const password = encodeURIComponent(process.env.MONGODB_PASSWORD);
    const cluster = process.env.MONGODB_CLUSTER;
    const database = process.env.DB_NAME;

    const uri = `mongodb+srv://${username}:${password}@${cluster}/${database}`;

    await mongoose.connect(uri);

    console.log("MongoDB Connected Successfully!");
    console.log("Database:", mongoose.connection.name);

  } catch (error) {
    console.error("MongoDB Connection Failed:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;