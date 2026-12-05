import { useEffect, useState } from "react";
import axios from "axios";
import {
  IndianRupee,
  Receipt,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Clock,
} from "lucide-react";
import "./Fines.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function Fines() {
  const [fines, setFines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState(null);

  const fetchFines = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await axios.get(`${API_URL}/api/fines/my-fines`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = response.data;
      setFines(data.fines || []);
      setSummary({
        totalUnpaidAmount: data.totalUnpaidAmount ?? 0,
        unpaidCount: data.unpaidCount ?? 0,
        paidCount: data.paidCount ?? 0,
        count: data.count ?? 0,
      });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load fines.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFines();
  }, []);

  const unpaidFines = fines.filter(
    (fine) => fine.status?.toLowerCase() !== "paid"
  );

  const paidFines = fines.filter(
    (fine) => fine.status?.toLowerCase() === "paid"
  );

  const totalUnpaid = summary?.totalUnpaidAmount ?? unpaidFines.reduce(
    (total, fine) => total + Number(fine.amount || 0),
    0
  );

  const formatDate = (date) =>
    date ? new Date(date).toLocaleDateString("en-IN") : "Not available";

  return (
    <div className="fines-page">
      <div className="fines-header">
        <div>
          <span>LIBRARY ACCOUNT</span>
          <h1>My Fines <IndianRupee size={24} /></h1>
          <p>Track your overdue charges and payment status.</p>
        </div>

        <button className="fines-refresh" onClick={fetchFines}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="fines-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="fines-summary">
        <div className="fine-summary-card">
          <IndianRupee size={25} />
          <div>
            <h2>₹{totalUnpaid.toFixed(2)}</h2>
            <p>Total unpaid fines</p>
          </div>
        </div>

        <div className="fine-summary-card">
          <Clock size={25} />
          <div>
            <h2>{summary?.unpaidCount ?? unpaidFines.length}</h2>
            <p>Unpaid records</p>
          </div>
        </div>

        <div className="fine-summary-card">
          <CheckCircle size={25} />
          <div>
            <h2>{summary?.paidCount ?? paidFines.length}</h2>
            <p>Paid records</p>
          </div>
        </div>
      </div>

      <div className="fines-section">
        <h2>
          <Receipt size={20} />
          Fine History
        </h2>

        {loading ? (
          <p className="fines-empty">Loading fines...</p>
        ) : fines.length === 0 ? (
          <div className="fines-empty">
            <CheckCircle size={42} />
            <h3>No fines found!</h3>
            <p>You don't have any fine records.</p>
          </div>
        ) : (
          <div className="fines-table-wrapper">
            <table className="fines-table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Amount</th>
                  <th>Due Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {fines.map((fine) => {
                  const isPaid =
                    fine.status?.toLowerCase() === "paid";

                  const book =
                    typeof fine.borrow === "object" && fine.borrow?.book
                      ? fine.borrow.book
                      : typeof fine.book === "object" && fine.book
                        ? fine.book
                        : {};

                  return (
                    <tr key={fine._id}>
                      <td>{book.title || fine.bookTitle || "Library fine"}</td>
                      <td>₹{Number(fine.amount || 0).toFixed(2)}</td>
                      <td>{formatDate(fine.dueDate || fine.createdAt)}</td>
                      <td>
                        <span
                          className={`fine-status ${
                            isPaid ? "paid" : "unpaid"
                          }`}
                        >
                          {isPaid ? "Paid" : "Unpaid"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}