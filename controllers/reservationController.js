const mongoose = require("mongoose");
const Reservation = require("../models/reservation");
const Book = require("../models/book");

// 1. Create a reservation
exports.createReservation = async (req, res) => {
  try {
    const { bookId } = req.body;
    const userId = req.user.userId;

    if (!bookId || !mongoose.isValidObjectId(bookId)) {
      return res.status(400).json({
        message: "A valid Book ID is required",
      });
    }

    const book = await Book.findById(bookId);

    if (!book) {
      return res.status(404).json({
        message: "Book not found",
      });
    }

    // Check existing active reservation
    const existingReservation = await Reservation.findOne({
      user: userId,
      book: bookId,
      status: { $in: ["Pending", "Ready for Pickup"] },
    });

    if (existingReservation) {
      return res.status(400).json({
        message: "You already have an active reservation for this book",
      });
    }

    // Reserve only when no copy is currently available
    if (book.quantity > 0) {
      return res.status(400).json({
        message: "This book is available. You can borrow it directly.",
      });
    }

    const reservation = await Reservation.create({
      user: userId,
      book: bookId,
    });

    const populated = await Reservation.findById(reservation._id).populate(
      "book",
      "title author category coverImage isbn"
    );

    res.status(201).json({
      message: "Book reserved successfully",
      reservation: populated,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "You already have an active reservation",
      });
    }

    res.status(500).json({
      message: "Failed to reserve book",
      error: error.message,
    });
  }
};

// 2. Get logged-in user's reservations
exports.getMyReservations = async (req, res) => {
  try {
    const userId = req.user.userId;

    const reservations = await Reservation.find({
      user: userId,
    })
      .populate("book", "title author category coverImage isbn quantity")
      .sort({ reservedAt: -1 });

    res.status(200).json({
      count: reservations.length,
      reservations,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch reservations",
      error: error.message,
    });
  }
};

// 3. Cancel a reservation
exports.cancelReservation = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { reservationId } = req.params;

    if (!mongoose.isValidObjectId(reservationId)) {
      return res.status(400).json({
        message: "Invalid reservation ID",
      });
    }

    const reservation = await Reservation.findOne({
      _id: reservationId,
      user: userId,
    });

    if (!reservation) {
      return res.status(404).json({
        message: "Reservation not found",
      });
    }

    if (reservation.status !== "Pending" && reservation.status !== "Ready for Pickup") {
      return res.status(400).json({
        message: "Only active reservations can be cancelled",
      });
    }

    reservation.status = "Cancelled";
    await reservation.save();

    res.status(200).json({
      message: "Reservation cancelled successfully",
      reservation,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to cancel reservation",
      error: error.message,
    });
  }
};

// 4. Get all reservations (librarian only)
exports.getAllReservations = async (req, res) => {
  try {
    const reservations = await Reservation.find()
      .populate("user", "name email")
      .populate("book", "title author category coverImage quantity")
      .sort({ reservedAt: -1 });

    res.status(200).json({
      count: reservations.length,
      reservations,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch reservations",
      error: error.message,
    });
  }
};
