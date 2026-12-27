const express = require("express");
const router = express.Router();

const {
  createReservation,
  getMyReservations,
  cancelReservation,
  getAllReservations,
} = require("../controllers/reservationController");

const authMiddleware = require("../middleware/authmiddleware");
const authorizeRole = require("../middleware/authorizeRole");

// Librarian: get all reservations
router.get("/", authMiddleware, authorizeRole("librarian"), getAllReservations);

// Create reservation
router.post("/", authMiddleware, createReservation);

// Get logged-in user's reservations
router.get("/my-reservations", authMiddleware, getMyReservations);

// Cancel reservation
router.delete("/:reservationId", authMiddleware, cancelReservation);

module.exports = router;
