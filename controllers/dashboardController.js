const Book = require("../models/book");
const User = require("../models/user");
const Borrow = require("../models/borrow");
const Fine = require("../models/fine");
const Reservation = require("../models/reservation");

const getDashboardStats = async (req, res) => {
    try {
        const userId = req.user?.userId;
        const isLibrarian = req.user?.role === "librarian";

        // 1. Library book statistics
        const [totalBooks, copyAgg, categoryAgg, recentlyAddedBooks, totalBorrowedLibrary] =
            await Promise.all([
                Book.countDocuments(),
                Book.aggregate([
                    {
                        $group: {
                            _id: null,
                            availableCopies: { $sum: "$quantity" },
                            totalCopies: {
                                $sum: { $ifNull: ["$totalCopies", "$quantity"] }
                            }
                        }
                    }
                ]),
                Book.aggregate([
                    { $match: { category: { $exists: true, $ne: "" } } },
                    {
                        $group: {
                            _id: "$category",
                            titles: { $sum: 1 },
                            available: { $sum: "$quantity" },
                            total: { $sum: { $ifNull: ["$totalCopies", "$quantity"] } }
                        }
                    },
                    { $sort: { titles: -1 } },
                    { $limit: 8 }
                ]),
                Book.find().sort({ createdAt: -1 }).limit(6),
                Borrow.countDocuments({ status: "borrowed" })
            ]);

        const availableCopies = copyAgg[0]?.availableCopies || 0;
        const totalCopies = Math.max(copyAgg[0]?.totalCopies || 0, availableCopies);

        // 2. Personal borrowing & reservation statistics (authenticated user ONLY)
        const [
            currentlyBorrowedBooks,
            returnedBooks,
            overdueBooks,
            allUserBorrows,
            userFines,
            activeReservationsCount,
            totalUserReservations
        ] = await Promise.all([
            Borrow.countDocuments({ borrower: userId, status: "borrowed" }),
            Borrow.countDocuments({ borrower: userId, status: "returned" }),
            Borrow.countDocuments({
                borrower: userId,
                status: "borrowed",
                dueDate: { $lt: new Date() }
            }),
            Borrow.find({ borrower: userId }),
            Fine.find({ user: userId }),
            Reservation.countDocuments({
                user: userId,
                status: { $in: ["Pending", "Ready for Pickup"] }
            }),
            Reservation.countDocuments({ user: userId })
        ]);

        let estimatedFinesFromBorrowRecords = 0;
        allUserBorrows.forEach((borrow) => {
            const checkDate = borrow.returnDate || new Date();
            const difference = checkDate - new Date(borrow.dueDate);
            const overdueDays = Math.max(0, Math.ceil(difference / (1000 * 60 * 60 * 24)));
            estimatedFinesFromBorrowRecords += overdueDays * 5;
        });

        const paidFines = userFines.filter((fine) => fine.status === "paid");
        const unpaidFines = userFines.filter((fine) => fine.status === "unpaid");
        const totalCollected = paidFines.reduce((sum, fine) => sum + fine.amount, 0);
        const totalOutstanding = unpaidFines.reduce((sum, fine) => sum + fine.amount, 0);

        const response = {
            totalBooks,
            totalCopies,
            availableCopies,
            totalBorrowedLibrary,
            currentlyBorrowedBooks,
            returnedBooks,
            overdueBooks,
            activeReservationsCount,
            totalUserReservations,
            estimatedFinesFromBorrowRecords,
            totalCollected,
            totalOutstanding,
            unpaidFineCount: unpaidFines.length,
            recentlyAddedBooks,
            categoryBreakdown: categoryAgg.map((c) => ({
                category: c._id,
                titles: c.titles,
                available: c.available,
                total: Math.max(c.total, c.available)
            }))
        };

        // 3. Librarian-only global statistics
        if (isLibrarian) {
            const [
                totalUsers,
                allOverdueBooks,
                allReservationsCount,
                allFines
            ] = await Promise.all([
                User.countDocuments(),
                Borrow.countDocuments({ status: "borrowed", dueDate: { $lt: new Date() } }),
                Reservation.countDocuments({ status: { $in: ["Pending", "Ready for Pickup"] } }),
                Fine.find()
            ]);

            const allPaid = allFines.filter((f) => f.status === "paid");
            const allUnpaid = allFines.filter((f) => f.status === "unpaid");

            response.totalUsers = totalUsers;
            response.admin = {
                totalUsers,
                allActiveBorrows: totalBorrowedLibrary,
                allOverdueBooks,
                allReservationsCount,
                allCollectedFines: allPaid.reduce((s, f) => s + f.amount, 0),
                allOutstandingFines: allUnpaid.reduce((s, f) => s + f.amount, 0),
                allUnpaidCount: allUnpaid.length
            };
        }

        res.status(200).json(response);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

module.exports = { getDashboardStats };
