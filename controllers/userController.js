const User = require("../models/user");

// Get all users (librarian only)
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find({}, "name email role createdAt");
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch users",
      error: error.message,
    });
  }
};