import { useEffect, useState } from "react";
import axios from "axios";
import { BookOpen, Search, CheckCircle, AlertCircle, BookMarked, Clock } from "lucide-react";
import "./ReserveBook.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function ReserveBook() {
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [reservingId, setReservingId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchBooks = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/books`);
      const data = response.data;
      setBooks(Array.isArray(data) ? data : data.books || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load books.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  const handleReserve = async (bookId) => {
    try {
      setReservingId(bookId);
      setError("");
      setMessage("");

      const token = localStorage.getItem("token");

      await axios.post(
        `${API_URL}/api/reservations`,
        { bookId },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setMessage("Book reserved successfully! You'll be notified when it's available.");
      await fetchBooks();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to reserve this book."
      );
    } finally {
      setReservingId(null);
    }
  };

  const filteredBooks = books.filter((book) => {
    const searchText = search.toLowerCase();
    return (
      book.title?.toLowerCase().includes(searchText) ||
      book.author?.toLowerCase().includes(searchText) ||
      book.category?.toLowerCase().includes(searchText)
    );
  });

  // Only show books that are currently unavailable (quantity === 0)
  const unavailableBooks = filteredBooks.filter(book => Number(book.quantity) === 0);

  return (
    <div className="reserve-books-page">
      <header className="reserve-books-header">
        <div>
          <span>RESERVE UNAVAILABLE BOOKS</span>
          <h1>Reserve a Book <BookMarked size={28} /></h1>
          <p>Reserve books that are currently checked out. You'll be notified when they become available.</p>
        </div>
      </header>

      <div className="reserve-search">
        <Search size={20} />
        <input
          type="text"
          placeholder="Search by title, author or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {message && (
        <div className="reserve-success">
          <CheckCircle size={19} />
          {message}
        </div>
      )}

      {error && (
        <div className="reserve-error">
          <AlertCircle size={19} />
          {error}
        </div>
      )}

      {loading ? (
        <p className="reserve-loading">Loading books...</p>
      ) : unavailableBooks.length === 0 ? (
        <div className="reserve-no-books">
          <BookOpen size={45} />
          <h2>{search ? "No matching unavailable books" : "All books are available!"}</h2>
          <p>
            {search
              ? "Try another search."
              : "No books need reservation right now. All copies are available for borrowing."}
          </p>
          {search && (
            <button onClick={() => setSearch("")} className="clear-search">
              Clear search
            </button>
          )}
        </div>
      ) : (
        <div className="reserve-books-grid">
          {unavailableBooks.map((book) => (
            <article className="reserve-book-card" key={book._id}>
              <div className="reserve-book-image">
                {book.coverImage ? (
                  <img src={book.coverImage} alt={book.title} />
                ) : (
                  <BookOpen size={48} />
                )}
                <span className="unavailable-badge">Unavailable</span>
              </div>

              <div className="reserve-book-info">
                <span className="reserve-book-category">
                  {book.category || "General"}
                </span>

                <h3>{book.title}</h3>
                <p>By {book.author}</p>

                <div className="reserve-availability">
                  <Clock size={14} />
                  Currently checked out - Reserve to join waitlist
                </div>

                <button
                  className="reserve-book-button"
                  disabled={reservingId === book._id}
                  onClick={() => handleReserve(book._id)}
                >
                  {reservingId === book._id
                    ? "Reserving..."
                    : "Reserve Book"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}