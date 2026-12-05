const express = require("express");
const router = express.Router();

const { getAllUsers } = require("../controllers/userController");
const authMiddleware = require("../middleware/authmiddleware");
const authorizeRole = require("../middleware/authorizeRole");

// Get all users (librarian only)
router.get("/", authMiddleware, authorizeRole("librarian"), getAllUsers);

module.exports = router;