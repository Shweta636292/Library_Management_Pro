const mongoose = require("mongoose");
const Book = require("../models/book");

function escapeRegex(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// CREATE BOOK
const createBook = async (req, res) => {
    try {
        const {
            title,
            author,
            category,
            quantity,
            publishedYear,
            totalCopies,
            coverImage,
            isbn,
            description
        } = req.body;

        if (
            typeof title !== "string" || !title.trim() ||
            typeof author !== "string" || !author.trim() ||
            typeof category !== "string" || !category.trim() ||
            quantity === undefined || quantity === null
        ) {
            return res.status(400).json({
                message: "Title, author, category and quantity are required"
            });
        }

        if (!Number.isInteger(quantity) || quantity < 0) {
            return res.status(400).json({
                message: "Quantity must be a non-negative integer"
            });
        }

        if (
            totalCopies !== undefined &&
            (!Number.isInteger(totalCopies) || totalCopies < quantity)
        ) {
            return res.status(400).json({
                message: "Total copies must be an integer greater than or equal to available quantity"
            });
        }

        if (
            coverImage !== undefined &&
            typeof coverImage !== "string"
        ) {
            return res.status(400).json({
                message: "Cover image must be a valid URL string"
            });
        }

        if (
            coverImage &&
            coverImage.trim() &&
            !/^https?:\/\/\S+$/i.test(coverImage.trim())
        ) {
            return res.status(400).json({
                message: "Cover image must be a valid HTTP or HTTPS URL"
            });
        }

        const newBook = await Book.create({
            title: title.trim(),
            author: author.trim(),
            category: category.trim(),
            quantity,
            ...(publishedYear !== undefined && { publishedYear }),
            totalCopies: totalCopies !== undefined ? totalCopies : quantity,
            coverImage: coverImage ? coverImage.trim() : "",
            isbn: typeof isbn === "string" ? isbn.trim() : "",
            description: typeof description === "string" ? description.trim() : ""
        });

        return res.status(201).json({
            message: "Book added successfully",
            book: newBook
        });

    } catch (error) {
        return res.status(400).json({
            message: "Error while adding book",
            error: error.message
        });
    }
};


// GET ALL BOOKS
const getAllBooks = async (req, res) => {
    try {
        const { search, category, availability, sort } = req.query;

        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const requestedLimit = parseInt(req.query.limit, 10);
        const limit = Math.min(100, Math.max(1, Number.isFinite(requestedLimit) ? requestedLimit : 12));
        const skip = (page - 1) * limit;

        const filter = {};

        if (search && search.trim()) {
            const safeSearch = escapeRegex(search.trim());
            filter.$or = [
                { title: { $regex: safeSearch, $options: "i" } },
                { author: { $regex: safeSearch, $options: "i" } },
                { category: { $regex: safeSearch, $options: "i" } },
                { isbn: { $regex: safeSearch, $options: "i" } }
            ];
        }

        if (category && category.trim() && category.trim().toLowerCase() !== "all") {
            const safeCategory = escapeRegex(category.trim());
            filter.category = {
                $regex: `^${safeCategory}$`,
                $options: "i"
            };
        }

        if (availability === "available") {
            filter.quantity = { $gt: 0 };
        } else if (availability === "unavailable") {
            filter.quantity = 0;
        }

        let sortOption = { createdAt: -1 };
        if (sort === "az") sortOption = { title: 1 };
        else if (sort === "za") sortOption = { title: -1 };
        else if (sort === "year_desc") sortOption = { publishedYear: -1, title: 1 };
        else if (sort === "year_asc") sortOption = { publishedYear: 1, title: 1 };
        else if (sort === "author_az") sortOption = { author: 1, title: 1 };
        else if (sort === "available") sortOption = { quantity: -1, title: 1 };

        const [books, totalBooks] = await Promise.all([
            Book.find(filter).sort(sortOption).skip(skip).limit(limit),
            Book.countDocuments(filter)
        ]);

        return res.status(200).json({
            page,
            totalBooks,
            limit,
            totalPages: Math.max(1, Math.ceil(totalBooks / limit)),
            books
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};


// GET BOOK CATEGORIES
const getBookCategories = async (req, res) => {
    try {
        const categories = await Book.aggregate([
            { $match: { category: { $exists: true, $ne: "" } } },
            {
                $group: {
                    _id: "$category",
                    count: { $sum: 1 },
                    availableCopies: { $sum: "$quantity" }
                }
            },
            { $sort: { count: -1, _id: 1 } }
        ]);

        return res.status(200).json({
            categories: categories.map((c) => ({
                name: c._id,
                count: c.count,
                availableCopies: c.availableCopies
            }))
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};


// GET BOOK BY ID
const getBookById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Book ID is invalid"
            });
        }

        const bookData = await Book.findById(id);

        if (!bookData) {
            return res.status(404).json({
                message: "Book not found"
            });
        }

        return res.status(200).json(bookData);

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};


// UPDATE BOOK
const updateBook = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Book ID is invalid"
            });
        }

        const {
            title,
            author,
            category,
            quantity,
            coverImage
        } = req.body;

        const allowedFields = [
            "title",
            "author",
            "category",
            "quantity",
            "publishedYear",
            "totalCopies",
            "coverImage",
            "isbn",
            "description"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "Please provide at least one valid field to update"
            });
        }

        if (title !== undefined && (typeof title !== "string" || !title.trim())) {
            return res.status(400).json({ message: "Title must be a non-empty string" });
        }

        if (author !== undefined && (typeof author !== "string" || !author.trim())) {
            return res.status(400).json({ message: "Author must be a non-empty string" });
        }

        if (category !== undefined && (typeof category !== "string" || !category.trim())) {
            return res.status(400).json({ message: "Category must be a non-empty string" });
        }

        if (quantity !== undefined && (!Number.isInteger(quantity) || quantity < 0)) {
            return res.status(400).json({ message: "Quantity must be a non-negative integer" });
        }

        if (coverImage !== undefined) {
            if (typeof coverImage !== "string") {
                return res.status(400).json({ message: "Cover image must be a URL string" });
            }

            if (coverImage.trim() && !/^https?:\/\/\S+$/i.test(coverImage.trim())) {
                return res.status(400).json({ message: "Cover image must be a valid HTTP or HTTPS URL" });
            }

            updates.coverImage = coverImage.trim();
        }

        if (updates.title !== undefined) updates.title = updates.title.trim();
        if (updates.author !== undefined) updates.author = updates.author.trim();
        if (updates.category !== undefined) updates.category = updates.category.trim();
        if (typeof updates.isbn === "string") updates.isbn = updates.isbn.trim();
        if (typeof updates.description === "string") updates.description = updates.description.trim();

        const bookData = await Book.findByIdAndUpdate(
            id,
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!bookData) {
            return res.status(404).json({
                message: "Book not found"
            });
        }

        return res.status(200).json({
            message: "Book updated successfully",
            book: bookData
        });

    } catch (error) {
        return res.status(400).json({
            message: error.message
        });
    }
};


// DELETE BOOK
const deleteBook = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Book ID is invalid"
            });
        }

        const bookData = await Book.findByIdAndDelete(id);

        if (!bookData) {
            return res.status(404).json({
                message: "Book not found"
            });
        }

        return res.status(200).json({
            message: "Book deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};


module.exports = {
    createBook,
    getAllBooks,
    getBookCategories,
    getBookById,
    updateBook,
    deleteBook
};
