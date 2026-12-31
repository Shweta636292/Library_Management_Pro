const mongoose = require("mongoose");
const Book = require("../models/book");
const Borrow = require("../models/borrow");
const Reservation = require("../models/reservation");

// Calculate fine for late returns
const calculateFine = (dueDate, checkDate) => {
    const difference = checkDate - new Date(dueDate);

    const overdueDays = Math.max(
        0,
        Math.ceil(difference / (1000 * 60 * 60 * 24))
    );

    const finePerDay = 5;

    return {
        overdueDays,
        fine: overdueDays * finePerDay
    };
};

// Borrow a book
const borrowBook = async (req, res) => {
    try {
        const { bookId } = req.body;

        if (!bookId || !mongoose.isValidObjectId(bookId)) {
            return res.status(400).json({
                message: "A valid Book ID is required"
            });
        }

        const existingBook = await Book.findById(bookId);

        if (!existingBook) {
            return res.status(404).json({
                message: "Book not found"
            });
        }

        const existingBorrow = await Borrow.findOne({
            book: bookId,
            borrower: req.user.userId,
            status: "borrowed"
        });

        if (existingBorrow) {
            return res.status(400).json({
                message: "You have already borrowed this book"
            });
        }

        // Atomically decrease available quantity
        const book = await Book.findOneAndUpdate(
            {
                _id: bookId,
                quantity: { $gt: 0 }
            },
            {
                $inc: { quantity: -1 }
            },
            {
                new: true
            }
        );

        if (!book) {
            return res.status(400).json({
                message: "Book is not available"
            });
        }

        // Set due date to 14 days from now
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 14);

        const borrow = await Borrow.create({
            book: book._id,
            borrower: req.user.userId,
            dueDate
        });

        // If the user had a ready reservation for this book, mark it completed
        await Reservation.findOneAndUpdate(
            {
                user: req.user.userId,
                book: book._id,
                status: "Ready for Pickup"
            },
            {
                $set: { status: "Completed" }
            }
        );

        const populatedBorrow = await Borrow.findById(borrow._id).populate(
            "book",
            "title author category coverImage publishedYear isbn"
        );

        res.status(201).json({
            message: "Book borrowed successfully",
            borrow: populatedBorrow
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Return a borrowed book
const returnBook = async (req, res) => {
    try {
        const { borrowId } = req.params;

        if (!mongoose.isValidObjectId(borrowId)) {
            return res.status(400).json({
                message: "Invalid borrow record ID"
            });
        }

        const borrow = await Borrow.findById(borrowId);

        if (!borrow) {
            return res.status(404).json({
                message: "Borrow record not found"
            });
        }

        if (borrow.borrower.toString() !== req.user.userId && req.user.role !== "librarian") {
            return res.status(403).json({
                message: "You cannot return someone else's book"
            });
        }

        if (borrow.status === "returned") {
            return res.status(400).json({
                message: "Book already returned"
            });
        }

        const book = await Book.findById(borrow.book);

        if (!book) {
            return res.status(404).json({
                message: "Book not found"
            });
        }

        borrow.status = "returned";
        borrow.returnDate = new Date();

        const maxCopies = typeof book.totalCopies === "number" && book.totalCopies > 0
            ? book.totalCopies
            : book.quantity + 1;
        book.quantity = Math.min(maxCopies, book.quantity + 1);

        await borrow.save();
        await book.save();

        // Notify earliest pending reservation that a copy is ready
        await Reservation.findOneAndUpdate(
            { book: book._id, status: "Pending" },
            { $set: { status: "Ready for Pickup", readyAt: new Date() } },
            { sort: { reservedAt: 1 } }
        );

        const { overdueDays, fine } = calculateFine(borrow.dueDate, borrow.returnDate);

        res.status(200).json({
            message: "Book returned successfully",
            borrow,
            overdueDays,
            fine
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Get my borrowed books with fine calculation
const getMyBorrowedBooks = async (req, res) => {
    try {
        const borrowedBooks = await Borrow.find({
            borrower: req.user.userId
        })
            .populate("book", "title author category coverImage publishedYear isbn")
            .sort({ borrowDate: -1 });

        const booksWithFine = borrowedBooks.map((borrow) => {
            const checkDate = borrow.returnDate || new Date();

            const { overdueDays, fine } = calculateFine(
                borrow.dueDate,
                checkDate
            );

            return {
                ...borrow.toObject(),
                overdueDays,
                fine
            };
        });

        res.status(200).json({
            count: booksWithFine.length,
            borrowedBooks: booksWithFine
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

module.exports = {
    borrowBook,
    returnBook,
    getMyBorrowedBooks
};
