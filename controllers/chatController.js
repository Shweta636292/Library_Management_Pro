const Book = require("../models/book");
const Borrow = require("../models/borrow");
const Reservation = require("../models/reservation");
const Fine = require("../models/fine");
const jwt = require("jsonwebtoken");

const MAX_INPUT = 500;

const STOP_WORDS = new Set([
  "find", "show", "me", "search", "for", "look", "book", "books", "by", "about",
  "the", "a", "an", "on", "in", "of", "to", "with", "any", "some", "please",
  "give", "list", "all", "have", "you", "do", "does", "is", "there", "titled",
  "called", "written", "related", "that", "are", "library", "can", "i", "get",
  "recommend", "suggest", "tell", "what", "which"
]);

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getUserId(req) {
  try {
    const auth = req.headers.authorization;
    if (auth && auth.startsWith("Bearer ")) {
      const decoded = jwt.verify(auth.split(" ")[1], process.env.JWT_SECRET);
      return decoded.userId;
    }
  } catch {
    return null;
  }
  return null;
}

const INTENT = {
  GREETING: "GREETING",
  THANKS: "THANKS",
  GOODBYE: "GOODBYE",
  HELP: "HELP",
  HOW_TO_BORROW: "HOW_TO_BORROW",
  HOW_TO_RETURN: "HOW_TO_RETURN",
  HOW_TO_RESERVE: "HOW_TO_RESERVE",
  LIBRARY_RULES: "LIBRARY_RULES",
  MY_BORROWED_BOOKS: "MY_BORROWED_BOOKS",
  MY_RESERVATIONS: "MY_RESERVATIONS",
  MY_FINES: "MY_FINES",
  AVAILABLE_COUNT: "AVAILABLE_COUNT",
  BORROWED_COUNT: "BORROWED_COUNT",
  TOTAL_COUNT: "TOTAL_COUNT",
  CATEGORIES: "CATEGORIES",
  RECOMMEND: "RECOMMEND",
  BOOK_SEARCH: "BOOK_SEARCH",
  UNKNOWN: "UNKNOWN"
};

function detectIntent(message) {
  const lower = message.toLowerCase().trim().replace(/[.!?]+$/g, "");

  // 1. Personal account queries first (never let generic book search catch these)
  if (/(my|have i|did i|i have)\s+(currently\s+)?borrowed|which books have i borrowed|how many books have i borrowed|show( me)? my (borrowed )?books|what did i borrow/i.test(lower)) {
    return INTENT.MY_BORROWED_BOOKS;
  }
  if (/(my|have i|did i)\s+reservations?|show( me)? my reservations?|reservation status/i.test(lower)) {
    return INTENT.MY_RESERVATIONS;
  }
  if (/(my|have i|do i have)\s+(pending |unpaid |outstanding )?fines?|show( me)? my fines?|how much (do i owe|is my fine)/i.test(lower)) {
    return INTENT.MY_FINES;
  }

  // 2. Conversational intents
  if (/^(hey|hello|hi|good morning|good afternoon|good evening|greetings|howdy|yo|namaste)\b/i.test(lower) || /how are you/i.test(lower)) {
    return INTENT.GREETING;
  }
  if (/^(thanks|thank you|thx|cheers|appreciate it|great thanks)\b/i.test(lower)) {
    return INTENT.THANKS;
  }
  if (/^(bye|goodbye|see you|farewell|exit|quit)\b/i.test(lower)) {
    return INTENT.GOODBYE;
  }
  if (/^(help|what can you do|commands|how can you help|menu|options)\b/i.test(lower)) {
    return INTENT.HELP;
  }

  // 3. Process / How-to intents
  if (/how (do|can|to) (i )?borrow|borrow(ing)? (process|a book|steps)|steps? to borrow|want to borrow a book$/i.test(lower)) {
    return INTENT.HOW_TO_BORROW;
  }
  if (/how (do|can|to) (i )?return|return(ing)? (process|a book|steps)|steps? to return|where to return/i.test(lower)) {
    return INTENT.HOW_TO_RETURN;
  }
  if (/how (do|can|to) (i )?reserve|reserv(e|ing|ation) (process|a book|steps)|steps? to reserve|how (does|do) reservation/i.test(lower)) {
    return INTENT.HOW_TO_RESERVE;
  }

  // 4. Library rules & policy
  if (/library rules|rules of the library|borrowing rules|borrowing period|loan period|late fee|fine rate|how much.*fine|overdue policy|how long can i (keep|borrow)/i.test(lower)) {
    return INTENT.LIBRARY_RULES;
  }

  // 5. Real-time inventory counts
  if (/how many (books|copies|titles) are available|available (book|books|copies|count|number)|how many available|count of available/i.test(lower)) {
    return INTENT.AVAILABLE_COUNT;
  }
  if (/how many (books|copies) are (currently )?borrowed|borrowed (book|copies) (count|number)|total borrowed/i.test(lower)) {
    return INTENT.BORROWED_COUNT;
  }
  if (/how many (total )?(books|titles|copies)|total (number of )?(books|titles|copies)|number of books|books in (the )?library|size of (the )?(library|collection)/i.test(lower)) {
    return INTENT.TOTAL_COUNT;
  }

  // 6. Categories & recommendations
  if (/(what|which|show|list)\s+(are\s+)?(the\s+)?(categories|genres|subjects)|^categories$|^genres$/i.test(lower)) {
    return INTENT.CATEGORIES;
  }
  if (/recommend|suggest (me )?(a )?book|what should i read|popular books|featured books/i.test(lower)) {
    return INTENT.RECOMMEND;
  }

  // 7. Explicit book search intent
  if (/^(find|search|look up|look for|do you have|is there|show me)\b|\bbooks? (about|on|by|for|in)\b|\b(java|python|javascript|react|node|mongodb|algorithm|ai|machine learning|database|fiction|science|software|design)\s+books?\b/i.test(lower)) {
    return INTENT.BOOK_SEARCH;
  }

  return INTENT.UNKNOWN;
}

function extractSearchTerms(message) {
  const cleaned = message
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  const words = cleaned
    .split(" ")
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
    .slice(0, 5);

  return words;
}

function formatBookPayload(book) {
  return {
    _id: book._id,
    title: book.title,
    author: book.author,
    category: book.category,
    quantity: book.quantity,
    coverImage: book.coverImage || ""
  };
}

async function handleGreeting() {
  return (
    "Hello, welcome to Little Library. I can assist you with:\n" +
    "• Finding books by title, author, or category\n" +
    "• Checking real-time availability and catalogue counts\n" +
    "• Explaining how to borrow, return, or reserve books\n" +
    "• Viewing your borrowed books, reservations, and fines\n\n" +
    "What would you like to explore today?"
  );
}

async function handleHowToBorrow() {
  return (
    "Here is how to borrow a book:\n" +
    "1. Sign in to your Little Library account.\n" +
    "2. Navigate to the Books catalogue (or use the header search).\n" +
    "3. Select a title with available copies and open its details page.\n" +
    "4. Click “Borrow this book” to check it out immediately.\n" +
    "5. Your 14-day due date is recorded under My Borrowed Books.\n\n" +
    "Note: You cannot borrow two active copies of the same title simultaneously."
  );
}

async function handleHowToReturn() {
  return (
    "Here is how to return a book:\n" +
    "1. Open My Borrowed Books from the sidebar.\n" +
    "2. Locate the active title you wish to return.\n" +
    "3. Click “Return book” and confirm.\n\n" +
    "Available copies are updated immediately in the catalogue, and if another reader has a pending reservation, they are placed ready for pickup."
  );
}

async function handleHowToReserve() {
  return (
    "Here is how to reserve a book:\n" +
    "1. Reservations are available for titles that currently have 0 available copies.\n" +
    "2. Open the Reserve Book page or visit the unavailable book’s details page.\n" +
    "3. Click “Reserve book” to join the queue.\n" +
    "4. Track your status under My Reservations — once a copy is returned, your status updates to “Ready for Pickup.”\n\n" +
    "You may hold one active reservation per title."
  );
}

async function handleAvailableCount() {
  const [titleCount, agg] = await Promise.all([
    Book.countDocuments({ quantity: { $gt: 0 } }),
    Book.aggregate([{ $group: { _id: null, total: { $sum: "$quantity" } } }])
  ]);
  const copies = agg[0]?.total || 0;
  return `There are currently ${copies} available copies across ${titleCount} titles ready to borrow.`;
}

async function handleTotalCount() {
  const [titles, agg] = await Promise.all([
    Book.countDocuments(),
    Book.aggregate([
      {
        $group: {
          _id: null,
          copies: { $sum: { $ifNull: ["$totalCopies", "$quantity"] } },
          available: { $sum: "$quantity" }
        }
      }
    ])
  ]);
  const totalCopies = Math.max(agg[0]?.copies || 0, agg[0]?.available || 0);
  const available = agg[0]?.available || 0;
  return `The Little Library catalogue holds ${titles} distinct titles (${totalCopies} total copies, of which ${available} are currently available).`;
}

async function handleBorrowedCount() {
  const borrowed = await Borrow.countDocuments({ status: "borrowed" });
  return `There are currently ${borrowed} book copies checked out across the library.`;
}

async function handleCategories() {
  const cats = await Book.aggregate([
    { $match: { category: { $exists: true, $ne: "" } } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } }
  ]);
  if (!cats.length) return "There are no categories in the catalogue yet.";
  return (
    "Here are the categories in our collection:\n" +
    cats.map((c) => `• ${c._id} (${c.count} title${c.count === 1 ? "" : "s"})`).join("\n")
  );
}

async function handleRecommend() {
  const books = await Book.find({ quantity: { $gt: 0 } }).sort({ createdAt: -1 }).limit(4);
  if (!books.length) return "All copies are currently checked out. Visit Reserve Book to join a waitlist.";
  return {
    reply: `Here are ${books.length} available titles from our collection you might enjoy:`,
    books: books.map(formatBookPayload)
  };
}

async function handleMyBorrowedBooks(userId) {
  const recs = await Borrow.find({ borrower: userId, status: "borrowed" })
    .populate("book", "title author category coverImage")
    .sort({ dueDate: 1 });
  if (!recs.length) return { reply: "You do not have any books currently borrowed.", books: [] };
  const lines = recs.map((r) => {
    const title = r.book?.title || "Untitled";
    const author = r.book?.author || "Unknown author";
    const due = new Date(r.dueDate);
    const isOverdue = due < new Date();
    return `• ${title} by ${author} — due ${due.toLocaleDateString("en-IN")}${isOverdue ? " (overdue)" : ""}`;
  });
  return {
    reply: `You currently have ${recs.length} borrowed book${recs.length === 1 ? "" : "s"}:\n` + lines.join("\n"),
    books: recs.filter((r) => r.book).map((r) => formatBookPayload(r.book))
  };
}

async function handleMyReservations(userId) {
  const rs = await Reservation.find({ user: userId })
    .populate("book", "title author category coverImage")
    .sort({ reservedAt: -1 });
  if (!rs.length) return { reply: "You have no reservations at the moment.", books: [] };
  const lines = rs.map((r) => {
    const title = r.book?.title || "Untitled";
    return `• ${title} — ${r.status}`;
  });
  return {
    reply: `Your reservations (${rs.length}):\n` + lines.join("\n"),
    books: []
  };
}

async function handleMyFines(userId) {
  const fines = await Fine.find({ user: userId, status: "unpaid" });
  if (!fines.length) return "You have no unpaid fines on your account.";
  const total = fines.reduce((s, f) => s + Number(f.amount || 0), 0);
  return `You currently have ${fines.length} unpaid fine record${fines.length === 1 ? "" : "s"} totalling ₹${total.toFixed(2)}.`;
}

async function handleLibraryRules() {
  return (
    "Little Library lending policy:\n" +
    "• Standard borrowing period: 14 days.\n" +
    "• Late return fine: ₹5 per overdue day.\n" +
    "• Duplicate loans: You cannot borrow a second active copy of the same book.\n" +
    "• Reservations: Only allowed when all copies of a title are checked out (one active reservation per book)."
  );
}

async function handleBookSearch(message) {
  const words = extractSearchTerms(message);
  if (!words.length) {
    return {
      reply: "Please tell me a title, author, or subject to search for — for example, “Find Java books” or “Books by Orwell.”",
      books: []
    };
  }

  // First try AND matching across words for precision
  const andConditions = words.map((w) => {
    const safe = escapeRegex(w);
    return {
      $or: [
        { title: { $regex: safe, $options: "i" } },
        { author: { $regex: safe, $options: "i" } },
        { category: { $regex: safe, $options: "i" } },
        { isbn: { $regex: safe, $options: "i" } }
      ]
    };
  });

  let books = await Book.find({ $and: andConditions }).limit(8);

  // If no strict AND match, fallback to OR matching
  if (!books.length && words.length > 1) {
    books = await Book.find({
      $or: words.flatMap((w) => {
        const safe = escapeRegex(w);
        return [
          { title: { $regex: safe, $options: "i" } },
          { author: { $regex: safe, $options: "i" } },
          { category: { $regex: safe, $options: "i" } }
        ];
      })
    }).limit(8);
  }

  if (!books.length) {
    return {
      reply: `I couldn’t find any books matching “${words.join(" ")}” in our catalogue. Try another title, author, or ask for “categories” to see what we stock.`,
      books: []
    };
  }

  return {
    reply: `I found ${books.length} title${books.length === 1 ? "" : "s"} matching “${words.join(" ")}”:`,
    books: books.map(formatBookPayload)
  };
}

exports.chat = async (req, res) => {
  try {
    const { message } = req.body || {};
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }
    if (message.length > MAX_INPUT) {
      return res.status(400).json({ message: `Message must be at most ${MAX_INPUT} characters` });
    }

    const userId = getUserId(req);
    const intent = detectIntent(message);

    let reply;
    let books = [];

    switch (intent) {
      case INTENT.GREETING:
        reply = await handleGreeting();
        break;
      case INTENT.THANKS:
        reply = "You’re very welcome. Let me know if you need help finding another book or checking your account.";
        break;
      case INTENT.GOODBYE:
        reply = "Happy reading! Come back anytime you need a recommendation or library update.";
        break;
      case INTENT.HELP:
        reply = await handleGreeting();
        break;
      case INTENT.HOW_TO_BORROW:
        reply = await handleHowToBorrow();
        break;
      case INTENT.HOW_TO_RETURN:
        reply = await handleHowToReturn();
        break;
      case INTENT.HOW_TO_RESERVE:
        reply = await handleHowToReserve();
        break;
      case INTENT.LIBRARY_RULES:
        reply = await handleLibraryRules();
        break;
      case INTENT.AVAILABLE_COUNT:
        reply = await handleAvailableCount();
        break;
      case INTENT.TOTAL_COUNT:
        reply = await handleTotalCount();
        break;
      case INTENT.BORROWED_COUNT:
        reply = await handleBorrowedCount();
        break;
      case INTENT.CATEGORIES:
        reply = await handleCategories();
        break;
      case INTENT.RECOMMEND: {
        const resRec = await handleRecommend();
        if (typeof resRec === "string") {
          reply = resRec;
        } else {
          reply = resRec.reply;
          books = resRec.books;
        }
        break;
      }
      case INTENT.MY_BORROWED_BOOKS:
        if (!userId) {
          reply = "Please sign in to view your borrowed books.";
        } else {
          const resBorrow = await handleMyBorrowedBooks(userId);
          reply = resBorrow.reply;
          books = resBorrow.books;
        }
        break;
      case INTENT.MY_RESERVATIONS:
        if (!userId) {
          reply = "Please sign in to view your reservations.";
        } else {
          const resResv = await handleMyReservations(userId);
          reply = resResv.reply;
          books = resResv.books;
        }
        break;
      case INTENT.MY_FINES:
        if (!userId) {
          reply = "Please sign in to check your fines.";
        } else {
          reply = await handleMyFines(userId);
        }
        break;
      case INTENT.BOOK_SEARCH: {
        const result = await handleBookSearch(message);
        reply = result.reply;
        books = result.books;
        break;
      }
      case INTENT.UNKNOWN:
      default:
        reply = (
          "I didn’t quite catch that, and I want to give you an accurate answer rather than guess. You can ask me:\n" +
          "• “How can I borrow a book?” or “How do I return a book?”\n" +
          "• “How many books are available?”\n" +
          "• “Find Java books” or “List categories”\n" +
          "• “Show me my borrowed books,” “My reservations,” or “My fines”\n" +
          "• “What are the library rules?”"
        );
        break;
    }

    return res.status(200).json({ reply, books, intent });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
