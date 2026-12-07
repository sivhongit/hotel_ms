import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import api from '../services/api';
import type { StaffNotificationsResponse } from '../types/hostel';

export default function StaffNotifications() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [notifications, setNotifications] = useState<StaffNotificationsResponse>({
    items: [],
    unreadCount: 0,
  });
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    try {
      const { data } = await api.get<StaffNotificationsResponse>('/notifications');
      setNotifications(data);
      setError('');
    } catch (requestError: unknown) {
      const message = (
        requestError as { response?: { data?: { message?: string | string[] } } }
      )?.response?.data?.message;
      setError(
        Array.isArray(message)
          ? message.join(', ')
          : message || 'Could not load staff notifications.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
    const intervalId = window.setInterval(() => void loadNotifications(), 60_000);
    return () => window.clearInterval(intervalId);
  }, [loadNotifications]);

  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, []);

  const markRead = async (id: number) => {
    setUpdating(true);
    setError('');
    try {
      await api.patch(`/notifications/${id}/read`);
      await loadNotifications();
    } catch {
      setError('Could not mark the notification as read.');
    } finally {
      setUpdating(false);
    }
  };

  const markAllRead = async () => {
    setUpdating(true);
    setError('');
    try {
      await api.patch('/notifications/read-all');
      await loadNotifications();
    } catch {
      setError('Could not mark notifications as read.');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={`Notifications${notifications.unreadCount ? `, ${notifications.unreadCount} unread` : ''}`}
        aria-expanded={open}
        aria-controls="staff-notifications-panel"
        onClick={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false);
        }}
        className="relative rounded-lg p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {notifications.unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-destructive px-1 text-center text-[10px] leading-4 text-destructive-foreground">
            {notifications.unreadCount > 99 ? '99+' : notifications.unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section
          id="staff-notifications-panel"
          role="dialog"
          aria-label="Staff notifications"
          className="absolute right-0 top-full z-50 mt-2 max-h-[min(70vh,32rem)] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-border bg-card text-card-foreground shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-border p-3">
            <h2 className="text-sm font-semibold">Notifications</h2>
            <button
              type="button"
              onClick={() => void markAllRead()}
              disabled={updating || notifications.unreadCount === 0}
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline disabled:opacity-50"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark all read
            </button>
          </div>

          {error && <p role="alert" className="border-b border-border px-3 py-2 text-xs text-destructive">{error}</p>}
          {loading ? (
            <p className="p-4 text-center text-sm text-muted-foreground">Loading notifications…</p>
          ) : notifications.items.length === 0 ? (
            <p className="p-4 text-center text-sm text-muted-foreground">You’re all caught up.</p>
          ) : (
            <ul className="divide-y divide-border">
              {notifications.items.map((notification) => (
                <li
                  key={notification.id}
                  className={`flex gap-3 p-3 ${notification.readAt ? '' : 'bg-primary/5'}`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{notification.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{notification.message}</p>
                    <time
                      className="mt-2 block text-[11px] text-muted-foreground"
                      dateTime={notification.createdAt}
                    >
                      {new Date(notification.createdAt).toLocaleString()}
                    </time>
                  </div>
                  {!notification.readAt && (
                    <button
                      type="button"
                      aria-label={`Mark ${notification.title} as read`}
                      title="Mark as read"
                      disabled={updating}
                      onClick={() => void markRead(notification.id)}
                      className="h-fit rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-50"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
