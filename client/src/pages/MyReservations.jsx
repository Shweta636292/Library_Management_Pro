import { useEffect, useState } from "react";
import axios from "axios";
import {
  BookOpen,
  CalendarDays,
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Clock,
  BookMarked,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import "./MyReservations.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

function MyReservations() {
  const navigate = useNavigate();
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  const fetchReservations = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await axios.get(
        `${API_URL}/api/reservations/my-reservations`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = response.data;
      setReservations(data.reservations || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load reservations."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
  }, []);

  const handleCancel = async (reservationId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this reservation?"
    );

    if (!confirmed) return;

    try {
      setCancellingId(reservationId);

      const token = localStorage.getItem("token");

      await axios.delete(
        `${API_URL}/api/reservations/${reservationId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert("Reservation cancelled successfully!");
      await fetchReservations();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to cancel reservation.");
    } finally {
      setCancellingId(null);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Pending":
        return "status-pending";
      case "Ready for Pickup":
        return "status-ready";
      case "Completed":
        return "status-completed";
      case "Cancelled":
        return "status-cancelled";
      default:
        return "";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "Pending":
        return <Clock size={14} />;
      case "Ready for Pickup":
        return <CheckCircle size={14} />;
      case "Completed":
        return <BookMarked size={14} />;
      case "Cancelled":
        return <X size={14} />;
      default:
        return <BookOpen size={14} />;
    }
  };

  if (loading) {
    return (
      <div className="reservations-loading">
        <RefreshCw className="spin" size={28} />
        <p>Loading your reservations...</p>
      </div>
    );
  }

  return (
    <div className="reservations-page">
      <div className="reservations-header">
        <div>
          <span className="reservations-subtitle">YOUR RESERVATIONS</span>
          <h1>My Reservations <BookMarked size={28} /></h1>
          <p>Track your book reservations and their status.</p>
        </div>

        <button className="reservations-refresh" onClick={fetchReservations}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="reservations-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="reservations-summary">
        <BookMarked size={25} />
        <div>
          <h2>{reservations.length}</h2>
          <p>Total reservations</p>
        </div>
      </div>

      {!error && reservations.length === 0 ? (
        <div className="reservations-empty">
          <BookMarked size={48} />
          <h2>No reservations yet</h2>
          <p>Reserve unavailable books to get notified when they're ready for pickup.</p>
          <button onClick={() => navigate("/reserve-book")} className="reserve-first-btn">
            <BookMarked size={16} /> Reserve a Book
          </button>
        </div>
      ) : (
        <div className="reservations-grid">
          {reservations.map((reservation) => {
            const book = reservation.book || {};
            const status = reservation.status || "Pending";

            return (
              <div className="reservation-card" key={reservation._id}>
                <div className="reservation-cover">
                  {book.coverImage ? (
                    <img src={book.coverImage} alt={book.title || "Book cover"} />
                  ) : (
                    <BookOpen size={48} />
                  )}
                </div>

                <div className="reservation-details">
                  <span className={`reservation-status ${getStatusColor(status)}`}>
                    {getStatusIcon(status)}
                    {status}
                  </span>

                  <h3>{book.title || "Book details unavailable"}</h3>
                  <p className="reservation-author">
                    {book.author || "Unknown author"}
                  </p>

                  <div className="reservation-date">
                    <CalendarDays size={16} />
                    <span>
                      Reserved:{" "}
                      {reservation.reservedAt
                        ? new Date(reservation.reservedAt).toLocaleDateString()
                        : "Not available"}
                    </span>
                  </div>

                  {reservation.readyAt && (
                    <div className="reservation-date ready-date">
                      <CheckCircle size={16} />
                      <span>
                        Ready for pickup:{" "}
                        {new Date(reservation.readyAt).toLocaleDateString()}
                      </span>
                    </div>
                  )}

                  {status === "Pending" && (
                    <button
                      className="cancel-button"
                      onClick={() => handleCancel(reservation._id)}
                      disabled={cancellingId === reservation._id}
                    >
                      <X size={16} />
                      {cancellingId === reservation._id
                        ? "Cancelling..."
                        : "Cancel Reservation"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default MyReservations;