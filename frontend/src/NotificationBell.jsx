import { useCallback, useEffect, useState } from "react";

const API_BASE = "http://https://careerbridge-backend-f2ea.onrender.com/api";

function formatNotificationDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotificationBell({ studentId, role, recipientId }) {
  // Keep compatibility with the existing StudentDashboard prop.
  const notificationRole = String(role || "STUDENT").toUpperCase();
  const notificationRecipientId = recipientId ?? studentId;
  const endpoint = `${API_BASE}/notifications/${notificationRole}/${notificationRecipientId}`;
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    if (!notificationRecipientId) return;

    try {
      setLoading(true);
      setError("");

      const [listResponse, countResponse] = await Promise.all([
        fetch(endpoint),
        fetch(`${endpoint}/unread-count`),
      ]);

      if (!listResponse.ok || !countResponse.ok) {
        throw new Error("Unable to load notifications.");
      }

      const [list, countData] = await Promise.all([
        listResponse.json(),
        countResponse.json(),
      ]);

      setNotifications(Array.isArray(list) ? list : []);
      setUnreadCount(Number(countData?.unreadCount || 0));
    } catch (loadError) {
      setError(loadError.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  }, [endpoint, notificationRecipientId]);

  useEffect(() => {
    loadNotifications();
    const timer = window.setInterval(loadNotifications, 30000);
    return () => window.clearInterval(timer);
  }, [loadNotifications]);

  const markAsRead = async (notificationId) => {
    try {
      const response = await fetch(
        `${endpoint}/${notificationId}/read`,
        { method: "PUT" }
      );
      if (!response.ok) throw new Error("Unable to update notification.");
      await loadNotifications();
    } catch (markError) {
      setError(markError.message || "Unable to update notification.");
    }
  };

  const markAllAsRead = async () => {
    try {
      const response = await fetch(
        `${endpoint}/read-all`,
        { method: "PUT" }
      );
      if (!response.ok) throw new Error("Unable to update notifications.");
      await loadNotifications();
    } catch (markError) {
      setError(markError.message || "Unable to update notifications.");
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen((open) => !open);
          if (!isOpen) loadNotifications();
        }}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-xl text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
      >
        🔔
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            aria-label="Close notifications"
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-30 cursor-default"
          />
          <section className="absolute right-0 z-40 mt-3 w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-96">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
              <div>
                <h3 className="font-bold text-slate-800">Notifications</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {unreadCount} unread
                </p>
              </div>
              <button
                type="button"
                disabled={unreadCount === 0}
                onClick={markAllAsRead}
                className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 disabled:cursor-not-allowed disabled:text-slate-400"
              >
                Mark all as read
              </button>
            </div>

            {error && (
              <p className="px-4 py-3 text-sm text-red-600">{error}</p>
            )}

            <div className="max-h-[min(65vh,28rem)] overflow-y-auto">
              {loading && notifications.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-slate-500">
                  Loading notifications...
                </p>
              ) : notifications.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <p className="text-2xl">🔔</p>
                  <p className="mt-2 text-sm font-semibold text-slate-700">
                    You're all caught up
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    New updates will appear here.
                  </p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <button
                    key={notification.notificationId}
                    type="button"
                    onClick={() => {
                      if (!notification.isRead) {
                        markAsRead(notification.notificationId);
                      }
                    }}
                    className={`block w-full border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50 ${
                      notification.isRead ? "bg-white" : "bg-indigo-50/60"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          notification.isRead ? "bg-slate-300" : "bg-indigo-600"
                        }`}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-3">
                          <span className="text-sm font-semibold text-slate-800">
                            {notification.notificationTitle}
                          </span>
                          <span className="shrink-0 text-[10px] text-slate-400">
                            {formatNotificationDate(notification.createdAt)}
                          </span>
                        </span>
                        <span className="mt-1 block whitespace-normal text-xs leading-5 text-slate-600">
                          {notification.message}
                        </span>
                        {notification.notificationType && (
                          <span className="mt-2 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                            {notification.notificationType.replaceAll("_", " ")}
                          </span>
                        )}
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>

            <div className="border-t border-slate-100 bg-slate-50 px-4 py-2">
              <button
                type="button"
                onClick={loadNotifications}
                className="w-full py-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900"
              >
                Refresh notifications
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
