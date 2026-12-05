const express = require("express");
const router = express.Router();

const {
    payFine,
    generateFines,
    getAllFines,
    getUnpaidFines,
    getMyFines
} = require("../controllers/fineController");

const authMiddleware = require("../middleware/authmiddleware");
const authorizeRole = require("../middleware/authorizeRole");

// Get current user's fines
router.get("/my-fines", authMiddleware, getMyFines);

// Get all fines (librarian only)
router.get("/", authMiddleware, authorizeRole("librarian"), getAllFines);

// Get unpaid fines (librarian only)
router.get("/unpaid", authMiddleware, authorizeRole("librarian"), getUnpaidFines);

// Generate fines (librarian only)
router.post("/generate", authMiddleware, authorizeRole("librarian"), generateFines);

// Pay a fine (librarian only)
router.put("/:fineId", authMiddleware, authorizeRole("librarian"), payFine);

module.exports = router;