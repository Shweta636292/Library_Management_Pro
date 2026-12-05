import { useEffect, useState } from "react";
import axios from "axios";
import {
  BarChart3,
  BookOpen,
  Users,
  BookMarked,
  IndianRupee,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import "./Reports.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function Reports() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await axios.get(
        `${API_URL}/api/dashboard/stats`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setStats(response.data.stats || response.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load library reports."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  if (loading) {
    return <div className="reports-loading">Loading reports...</div>;
  }

  if (error) {
    return (
      <div className="reports-error">
        <AlertCircle size={22} />
        <p>{error}</p>
        <button onClick={fetchReports}>Try Again</button>
      </div>
    );
  }

  if (!stats) return null;

  // Map backend field names to display names
  const totalBooks = stats.totalBooks ?? 0;
  const totalUsers = stats.totalUsers ?? 0;
  const currentlyBorrowed = stats.currentlyBorrowedBooks ?? 0;
  const availableCopies = stats.availableCopies ?? 0;
  const totalCopies = stats.totalCopies ?? 0;
  const overdueBooks = stats.overdueBooks ?? 0;
  const returnedBooks = stats.returnedBooks ?? 0;
  const estimatedFines = stats.estimatedFinesFromBorrowRecords ?? 0;
  const totalCollected = stats.totalCollected ?? 0;
  const totalOutstanding = stats.totalOutstanding ?? 0;
  const unpaidFineCount = stats.unpaidFineCount ?? 0;

  const cards = [
    {
      title: "Total Book Titles",
      value: totalBooks,
      icon: <BookOpen />,
      color: "purple",
    },
    {
      title: "Total Users",
      value: totalUsers,
      icon: <Users />,
      color: "pink",
    },
    {
      title: "Currently Borrowed",
      value: currentlyBorrowed,
      icon: <BookMarked />,
      color: "blue",
    },
    {
      title: "Overdue Books",
      value: overdueBooks,
      icon: <AlertCircle />,
      color: "orange",
    },
    {
      title: "Total Fines (Est.)",
      value: `₹${Number(estimatedFines).toFixed(2)}`,
      icon: <IndianRupee />,
      color: "red",
    },
    {
      title: "Fines Collected",
      value: `₹${Number(totalCollected).toFixed(2)}`,
      icon: <IndianRupee />,
      color: "green",
    },
  ];

  const available = Number(availableCopies);
  const borrowed = Number(currentlyBorrowed);
  const total = available + borrowed;
  const availablePercent = total ? (available / total) * 100 : 0;
  const borrowedPercent = total ? (borrowed / total) * 100 : 0;

  return (
    <div className="reports-page">
      <div className="reports-header">
        <div>
          <span>LIBRARY INSIGHTS</span>
          <h1>Reports & Analytics 📊</h1>
          <p>Monitor your library's performance.</p>
        </div>

        <button className="reports-refresh" onClick={fetchReports}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="reports-grid">
        {cards.map((card) => (
          <div className="report-card" key={card.title}>
            <div className={`report-icon ${card.color}`}>
              {card.icon}
            </div>
            <div>
              <p>{card.title}</p>
              <h2>{card.value}</h2>
            </div>
          </div>
        ))}
      </div>

      <div className="reports-chart-card">
        <h2>
          <BarChart3 size={21} />
          Book Availability
        </h2>

        <div className="reports-bar">
          <div
            className="reports-bar-available"
            style={{ width: `${availablePercent}%` }}
          />
          <div
            className="reports-bar-borrowed"
            style={{ width: `${borrowedPercent}%` }}
          />
        </div>

        <div className="reports-legend">
          <span>
            <i className="available-dot" />
            Available: {available}
          </span>
          <span>
            <i className="borrowed-dot" />
            Borrowed: {borrowed}
          </span>
        </div>
      </div>

      <div className="reports-chart-card">
        <h2>
          <BarChart3 size={21} />
          Fine Statistics
        </h2>

        <div className="reports-fine-stats">
          <div className="fine-stat">
            <span className="fine-stat-label">Estimated Fines</span>
            <span className="fine-stat-value">₹{Number(estimatedFines).toFixed(2)}</span>
          </div>
          <div className="fine-stat">
            <span className="fine-stat-label">Collected</span>
            <span className="fine-stat-value">₹{Number(totalCollected).toFixed(2)}</span>
          </div>
          <div className="fine-stat">
            <span className="fine-stat-label">Outstanding</span>
            <span className="fine-stat-value">₹{Number(totalOutstanding).toFixed(2)}</span>
          </div>
          <div className="fine-stat">
            <span className="fine-stat-label">Unpaid Records</span>
            <span className="fine-stat-value">{unpaidFineCount}</span>
          </div>
        </div>
      </div>

      <div className="reports-chart-card">
        <h2>
          <BarChart3 size={21} />
          Borrowing Activity
        </h2>

        <div className="reports-fine-stats">
          <div className="fine-stat">
            <span className="fine-stat-label">Total Copies</span>
            <span className="fine-stat-value">{totalCopies}</span>
          </div>
          <div className="fine-stat">
            <span className="fine-stat-label">Returned Books</span>
            <span className="fine-stat-value">{returnedBooks}</span>
          </div>
          <div className="fine-stat">
            <span className="fine-stat-label">Currently Borrowed</span>
            <span className="fine-stat-value">{currentlyBorrowed}</span>
          </div>
          <div className="fine-stat">
            <span className="fine-stat-label">Overdue</span>
            <span className="fine-stat-value">{overdueBooks}</span>
          </div>
        </div>
      </div>
    </div>
  );
}