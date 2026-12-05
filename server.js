
const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");

const bookRouter = require("./routes/bookRoutes");
const authRoutes = require("./routes/authRoutes");
const authMiddleware = require("./middleware/authmiddleware");
const borrowRoutes = require("./routes/borrowRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const fineRoutes = require("./routes/fineRoutes");
const reservationRoutes = require("./routes/reservationRoutes");
const authorizeRole = require("./middleware/authorizeRole");

dotenv.config();

console.log("JWT_SECRET available:", Boolean(process.env.JWT_SECRET));

const app = express();

// CORS configuration
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174"
];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests without an origin (e.g. Postman)
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true
}));

// Middleware
app.use(express.json());

// Authentication routes
app.use("/api/auth", authRoutes);

// Other API routes
app.use("/api/borrow", borrowRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/fines", fineRoutes);
app.use("/api/reservations", reservationRoutes);
app.use("/api/users", require("./routes/userRoutes"));

// Test route
app.get("/", (req, res) => {
  res.send("Little Library API is running");
});

// Authentication profile route
app.get("/api/auth/profile", authMiddleware, (req, res) => {
  res.status(200).json({
    message: "Authentication successful",
    user: req.user
  });
});

// Librarian-only route
app.get(
  "/api/librarian",
  authMiddleware,
  authorizeRole("librarian"),
  (req, res) => {
    res.json({ message: "Welcome, librarian!" });
  }
);

// Book routes
app.use("/books", bookRouter);

// Start server
async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("db connected");

    const PORT = process.env.PORT || 3000;

    app.listen(PORT, () => {
      console.log(`server running on port ${PORT}`);
    });

  } catch (error) {
    console.log("db not connected:", error.message);
    process.exit(1);
  }
}

startServer();
