const mongoose = require("mongoose");
const Fine = require("../models/fine");
const Borrow = require("../models/borrow");

const borrowPopulate = {
    path: "borrow",
    populate: {
        path: "book",
        select: "title author category coverImage isbn"
    }
};

// Pay a fine (librarian only)
const payFine = async (req, res) => {
    try {
        const { fineId } = req.params;

        if (!mongoose.isValidObjectId(fineId)) {
            return res.status(400).json({
                message: "Invalid fine ID"
            });
        }

        const fine = await Fine.findById(fineId);

        if (!fine) {
            return res.status(404).json({
                message: "Fine not found"
            });
        }

        if (fine.status === "paid") {
            return res.status(400).json({
                message: "Fine already paid"
            });
        }

        fine.status = "paid";
        fine.paymentDate = new Date();

        await fine.save();

        res.status(200).json({
            message: "Fine payment recorded successfully",
            fine
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Generate fines for overdue books (librarian only)
const generateFines = async (req, res) => {
    try {
        const overdueRecords = await Borrow.find({
            status: "borrowed",
            dueDate: { $lt: new Date() }
        });

        let generatedCount = 0;

        for (const borrow of overdueRecords) {
            const difference = new Date() - new Date(borrow.dueDate);

            const overdueDays = Math.max(
                0,
                Math.ceil(difference / (1000 * 60 * 60 * 24))
            );

            const amount = overdueDays * 5;

            if (amount <= 0) continue;

            const existingFine = await Fine.findOne({ borrow: borrow._id });

            if (existingFine) {
                if (existingFine.status === "unpaid") {
                    existingFine.amount = amount;
                    await existingFine.save();
                }
                continue;
            }

            await Fine.create({
                borrow: borrow._id,
                user: borrow.borrower,
                amount,
                status: "unpaid"
            });

            generatedCount++;
        }

        res.status(200).json({
            message: "Fine generation completed",
            generatedCount
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Get all fines (librarian only)
const getAllFines = async (req, res) => {
    try {
        const fines = await Fine.find()
            .populate("user", "name email")
            .populate(borrowPopulate)
            .sort({ createdAt: -1 });

        res.status(200).json({
            count: fines.length,
            fines
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Get all unpaid fines (librarian only)
const getUnpaidFines = async (req, res) => {
    try {
        const fines = await Fine.find({ status: "unpaid" })
            .populate("user", "name email")
            .populate(borrowPopulate)
            .sort({ createdAt: -1 });

        const totalUnpaidAmount = fines.reduce(
            (total, fine) => total + fine.amount,
            0
        );

        res.status(200).json({
            count: fines.length,
            totalUnpaidAmount,
            fines
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Get current user's fines
const getMyFines = async (req, res) => {
    try {
        const userId = req.user.userId;

        const fines = await Fine.find({ user: userId })
            .populate(borrowPopulate)
            .sort({ createdAt: -1 });

        const unpaidFines = fines.filter((f) => f.status === "unpaid");
        const paidFines = fines.filter((f) => f.status === "paid");

        const totalUnpaidAmount = unpaidFines.reduce(
            (total, fine) => total + fine.amount,
            0
        );

        res.status(200).json({
            count: fines.length,
            unpaidCount: unpaidFines.length,
            paidCount: paidFines.length,
            totalUnpaidAmount,
            fines
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

module.exports = {
    payFine,
    generateFines,
    getAllFines,
    getUnpaidFines,
    getMyFines
};
