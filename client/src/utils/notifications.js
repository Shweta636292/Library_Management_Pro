import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

function getStorageKey() {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const id = user.id || user._id || "anon";
    return `littleLibraryNotifState_${id}`;
  } catch {
    return "littleLibraryNotifState_anon";
  }
}

export function getNotificationPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem("librarySettings") || "{}");
    return {
      borrowingReminders: saved.borrowingReminders !== false,
      reservationAlerts: saved.reservationAlerts !== false,
      fineAlerts: saved.fineAlerts !== false,
    };
  } catch {
    return {
      borrowingReminders: true,
      reservationAlerts: true,
      fineAlerts: true,
    };
  }
}

export function loadNotificationState() {
  try {
    return JSON.parse(localStorage.getItem(getStorageKey()) || '{"read":[],"dismissed":[]}');
  } catch {
    return { read: [], dismissed: [] };
  }
}

export function saveNotificationState(state) {
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(state));
  } catch {
    // Storage unavailable
  }
}

/**
 * Derive real, user-specific notifications from live MongoDB endpoints.
 * No fabricated items.
 */
export async function fetchUserNotifications(token) {
  if (!token) return [];
  const headers = { Authorization: `Bearer ${token}` };
  const prefs = getNotificationPreferences();
  const state = loadNotificationState();
  const readSet = new Set(state.read || []);
  const dismissedSet = new Set(state.dismissed || []);

  const [borrowRes, reservationRes, fineRes] = await Promise.allSettled([
    axios.get(`${API_URL}/api/borrow/my-books`, { headers }),
    axios.get(`${API_URL}/api/reservations/my-reservations`, { headers }),
    axios.get(`${API_URL}/api/fines/my-fines`, { headers }),
  ]);

  const items = [];
  const now = new Date();

  if (borrowRes.status === "fulfilled") {
    const borrows = borrowRes.value.data?.borrowedBooks || [];
    borrows.forEach((b) => {
      const bookTitle = b.book?.title || "Borrowed book";
      const dueDate = b.dueDate ? new Date(b.dueDate) : null;
      const isReturned = b.status === "returned";

      if (!isReturned && dueDate && prefs.borrowingReminders) {
        const diffDays = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));
        if (diffDays < 0) {
          items.push({
            id: `overdue_${b._id}`,
            type: "overdue",
            title: "Overdue return notice",
            message: `“${bookTitle}” was due on ${dueDate.toLocaleDateString("en-IN")} (${Math.abs(diffDays)} day${Math.abs(diffDays) === 1 ? "" : "s"} overdue). Estimated fine: ₹${Math.abs(diffDays) * 5}.`,
            date: b.dueDate,
            link: "/my-borrowed-books",
          });
        } else if (diffDays <= 4) {
          items.push({
            id: `due_${b._id}`,
            type: "reminder",
            title: diffDays === 0 ? "Due today" : "Upcoming due date",
            message: `“${bookTitle}” is due ${diffDays === 0 ? "today" : `in ${diffDays} day${diffDays === 1 ? "" : "s"}`} (${dueDate.toLocaleDateString("en-IN")}).`,
            date: b.dueDate,
            link: "/my-borrowed-books",
          });
        }
      }

      if (!isReturned && b.borrowDate) {
        items.push({
          id: `borrowed_${b._id}`,
          type: "borrow",
          title: "Book checked out",
          message: `You borrowed “${bookTitle}”. Due back on ${dueDate ? dueDate.toLocaleDateString("en-IN") : "scheduled date"}.`,
          date: b.borrowDate,
          link: "/my-borrowed-books",
        });
      }
    });
  }

  if (reservationRes.status === "fulfilled" && prefs.reservationAlerts) {
    const reservations = reservationRes.value.data?.reservations || [];
    reservations.forEach((r) => {
      const title = r.book?.title || "Reserved book";
      if (r.status === "Ready for Pickup") {
        items.push({
          id: `resv_ready_${r._id}`,
          type: "reservation",
          title: "Reserved book ready",
          message: `“${title}” is now ready for pickup and borrowing.`,
          date: r.readyAt || r.updatedAt || r.reservedAt,
          link: r.book?._id ? `/books/${r.book._id}` : "/my-reservations",
        });
      } else if (r.status === "Pending") {
        items.push({
          id: `resv_pending_${r._id}`,
          type: "reservation",
          title: "Reservation queued",
          message: `You are in the waitlist for “${title}”.`,
          date: r.reservedAt,
          link: "/my-reservations",
        });
      }
    });
  }

  if (fineRes.status === "fulfilled" && prefs.fineAlerts) {
    const fines = fineRes.value.data?.fines || [];
    fines
      .filter((f) => f.status === "unpaid")
      .forEach((f) => {
        const title = f.borrow?.book?.title || "Library item";
        items.push({
          id: `fine_${f._id}`,
          type: "fine",
          title: "Unpaid fine recorded",
          message: `An unpaid balance of ₹${Number(f.amount || 0).toFixed(2)} is recorded for “${title}”.`,
          date: f.createdAt,
          link: "/fines",
        });
      });
  }

  return items
    .filter((n) => !dismissedSet.has(n.id))
    .map((n) => ({ ...n, read: readSet.has(n.id) }))
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
}
