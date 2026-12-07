import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import api from '../services/api';
import type { HousekeepingStatus, RoomItem } from '../types/hostel';

const statusLabels: Record<HousekeepingStatus, string> = {
  CLEAN: 'Clean',
  DIRTY: 'Dirty',
  BEING_CLEANED: 'Being cleaned',
};

export default function HousekeepingPage() {
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingRoomId, setUpdatingRoomId] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get<RoomItem[]>('/dashboard/rooms')
      .then(({ data }) => {
        if (active) setRooms(data);
      })
      .catch(() => {
        if (active) setError('Failed to load rooms.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const updateStatus = async (room: RoomItem, status: HousekeepingStatus) => {
    setError('');
    setUpdatingRoomId(room.id);
    try {
      const { data } = await api.patch<Pick<RoomItem, 'id' | 'housekeepingStatus'>>(
        `/dashboard/rooms/${room.id}/housekeeping`,
        { status },
      );
      setRooms((current) =>
        current.map((item) =>
          item.id === room.id ? { ...item, housekeepingStatus: data.housekeepingStatus } : item,
        ),
      );
    } catch (requestError: unknown) {
      const message = (
        requestError as { response?: { data?: { message?: string | string[] } } }
      )?.response?.data?.message;
      setError(Array.isArray(message) ? message.join(', ') : message || 'Could not update room status.');
    } finally {
      setUpdatingRoomId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-semibold text-foreground">Housekeeping</h2>
        <p className="text-sm text-muted-foreground">Update room cleanliness after service.</p>
      </header>

      {error && (
        <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
          {error}
        </div>
      )}

      <section className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Room</th>
              <th className="px-4 py-3">Floor</th>
              <th className="px-4 py-3">Room status</th>
              <th className="px-4 py-3">Cleanliness</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rooms.map((room) => (
              <tr key={room.id}>
                <td className="px-4 py-3 font-medium text-foreground">
                  {room.roomNumber} · {room.roomTypeName}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{room.floor ?? '—'}</td>
                <td className="px-4 py-3 text-muted-foreground">{room.status.replaceAll('_', ' ')}</td>
                <td className="px-4 py-3">
                  <label className="sr-only" htmlFor={`housekeeping-${room.id}`}>
                    Cleanliness status for room {room.roomNumber}
                  </label>
                  <div className="flex items-center gap-2">
                    <Sparkles size={14} className="text-primary" aria-hidden="true" />
                    <select
                      id={`housekeeping-${room.id}`}
                      value={room.housekeepingStatus}
                      disabled={updatingRoomId === room.id}
                      onChange={(event) => void updateStatus(room, event.target.value as HousekeepingStatus)}
                      className="rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground disabled:opacity-60"
                    >
                      {Object.entries(statusLabels).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && rooms.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">No rooms found.</td></tr>
            )}
            {loading && (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">Loading rooms…</td></tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
