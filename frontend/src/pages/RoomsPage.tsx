import { useEffect, useState, type FormEvent } from 'react';
import { Plus, X, Edit, Trash2, Image, Bed, Users, DollarSign, Home, Wrench, Sparkles } from 'lucide-react';
import api from '../services/api';
import type { RoomItem, RoomTypeItem, RoomStatus } from '../types/hostel';

export default function RoomsPage() {
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomTypeItem[]>([]);
  const [roomNumber, setRoomNumber] = useState('');
  const [roomTypeId, setRoomTypeId] = useState('');
  const [floor, setFloor] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAddRoomTypeModalOpen, setIsAddRoomTypeModalOpen] = useState(false);
  const [newRoomType, setNewRoomType] = useState({ name: '', bedCount: 1, pricePerNight: '' });
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomItem | null>(null);
  const [editRoomNumber, setEditRoomNumber] = useState('');
  const [editRoomTypeId, setEditRoomTypeId] = useState('');
  const [editFloor, setEditFloor] = useState('');
  const [editStatus, setEditStatus] = useState<RoomStatus>('AVAILABLE');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingRoomId, setDeletingRoomId] = useState<number | null>(null);
  const [viewingRoomType, setViewingRoomType] = useState<RoomTypeItem | null>(null);

  useEffect(() => {
    let active = true;

    Promise.all([
      api.get<RoomItem[]>('/dashboard/rooms'),
      api.get<RoomTypeItem[]>('/dashboard/room-types'),
    ])
      .then(([roomsResponse, roomTypesResponse]) => {
        if (!active) return;
        setRooms(roomsResponse.data);
        setRoomTypes(roomTypesResponse.data);
        if (roomTypesResponse.data.length > 0) {
          setRoomTypeId(String(roomTypesResponse.data[0].id));
          setEditRoomTypeId(String(roomTypesResponse.data[0].id));
        }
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

  const handleAddRoom = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const { data: room } = await api.post<RoomItem>('/dashboard/rooms', {
        roomNumber: roomNumber.trim(),
        roomTypeId: Number(roomTypeId),
        floor: floor ? Number(floor) : undefined,
      });
      setRooms((current) =>
        [...current, room].sort((left, right) =>
          left.roomNumber.localeCompare(right.roomNumber, undefined, { numeric: true }),
        ),
      );
      setRoomNumber('');
      setFloor('');
      setSuccess('Room added successfully.');
      setIsAddModalOpen(false);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string | string[] } } })?.response
        ?.data?.message;
      setError(Array.isArray(message) ? message.join(', ') : message || 'Could not add room.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditRoom = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingRoom) return;
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const { data: room } = await api.patch<RoomItem>(`/dashboard/rooms/${editingRoom.id}`, {
        roomNumber: editRoomNumber.trim(),
        roomTypeId: Number(editRoomTypeId),
        floor: editFloor ? Number(editFloor) : undefined,
        status: editStatus,
      });
      setRooms((current) =>
        current
          .map((r) => (r.id === editingRoom.id ? room : r))
          .sort((left, right) =>
            left.roomNumber.localeCompare(right.roomNumber, undefined, { numeric: true }),
          ),
      );
      setSuccess('Room updated successfully.');
      setIsEditModalOpen(false);
      setEditingRoom(null);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string | string[] } } })?.response
        ?.data?.message;
      setError(Array.isArray(message) ? message.join(', ') : message || 'Could not update room.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddRoomType = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const { data: roomType } = await api.post<RoomTypeItem>('/dashboard/room-types', {
        ...newRoomType,
        pricePerNight: Number(newRoomType.pricePerNight),
      });
      setRoomTypes((current) =>
        [...current, roomType].sort((left, right) => left.bedCount - right.bedCount),
      );
      setRoomTypeId(String(roomType.id));
      setEditRoomTypeId(String(roomType.id));
      setNewRoomType({ name: '', bedCount: 1, pricePerNight: '' });
      setSuccess('Room type added successfully.');
      setIsAddRoomTypeModalOpen(false);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string | string[] } } })?.response
        ?.data?.message;
      setError(Array.isArray(message) ? message.join(', ') : message || 'Could not add room type.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRoom = async () => {
    if (!deletingRoomId) return;
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      await api.delete(`/dashboard/rooms/${deletingRoomId}`);
      setRooms((current) => current.filter((r) => r.id !== deletingRoomId));
      setSuccess('Room deleted successfully.');
      setDeletingRoomId(null);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string | string[] } } })?.response
        ?.data?.message;
      setError(Array.isArray(message) ? message.join(', ') : message || 'Could not delete room.');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (room: RoomItem) => {
    setEditingRoom(room);
    setEditRoomNumber(room.roomNumber);
    const rt = roomTypes.find((t) => t.name === room.roomTypeName);
    setEditRoomTypeId(rt ? String(rt.id) : '');
    setEditFloor(room.floor ? String(room.floor) : '');
    setEditStatus(room.status);
    setIsEditModalOpen(true);
  };

  const openDeleteConfirm = (id: number) => {
    setDeletingRoomId(id);
  };

  const statusStyles: Record<RoomStatus, string> = {
    AVAILABLE: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
    OCCUPIED: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
    MAINTENANCE: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
    RESERVED: 'bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-500/30',
    CLEANING: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/30',
  };

  const statusIcons: Record<RoomStatus, React.ReactNode> = {
    AVAILABLE: <Home size={12} aria-hidden="true" />,
    OCCUPIED: <Users size={12} aria-hidden="true" />,
    MAINTENANCE: <Wrench size={12} aria-hidden="true" />,
    RESERVED: <Sparkles size={12} aria-hidden="true" />,
    CLEANING: <Sparkles size={12} aria-hidden="true" />,
  };

  const bedConfigLabels: Record<RoomTypeItem['bedConfiguration'], string> = {
    SINGLE: 'Single Bed',
    DOUBLE: 'Double Bed',
    BUNK: 'Bunk Beds',
  };

  const cards = [
    { label: 'Total Rooms', value: rooms.length },
    { label: 'Available', value: rooms.filter((room) => room.status === 'AVAILABLE').length },
    { label: 'Occupied', value: rooms.filter((room) => room.status === 'OCCUPIED').length },
    { label: 'Reserved', value: rooms.filter((room) => room.status === 'RESERVED').length },
    { label: 'Cleaning', value: rooms.filter((room) => room.status === 'CLEANING').length },
    { label: 'Maintenance', value: rooms.filter((room) => room.status === 'MAINTENANCE').length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">Room Management</h2>
          <p className="text-sm text-muted-foreground">Manage rooms, room types, and availability</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setError('');
              setSuccess('');
              setIsAddRoomTypeModalOpen(true);
            }}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-accent"
          >
            <Plus size={16} aria-hidden="true" />
            Add Room Type
          </button>
          <button
            type="button"
            onClick={() => {
              setError('');
              setSuccess('');
              setIsAddModalOpen(true);
            }}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90"
          >
            <Plus size={16} aria-hidden="true" />
            Add Room
          </button>
        </div>
      </div>

      {error && !isAddModalOpen && !isAddRoomTypeModalOpen && !isEditModalOpen && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-600 dark:text-emerald-300">
          {success}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map((item) => (
          <div key={item.label} className="rounded-xl border border-border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">{item.label}</p>
            <p className="mt-1.5 text-2xl font-semibold text-card-foreground">
              {loading ? '…' : item.value}
            </p>
          </div>
        ))}
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Loading rooms…</p>
      ) : rooms.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No rooms found. Click "Add Room" to create your first room.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {rooms.map((room) => {
            const roomType = roomTypes.find((t) => t.name === room.roomTypeName);
            return (
              <section key={room.id} className="rounded-xl border border-border bg-card p-5 shadow-sm transition hover:shadow-md">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-card-foreground truncate">Room {room.roomNumber}</h3>
                      {room.floor && (
                        <span className="flex shrink-0 items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          <Home size={10} aria-hidden="true" />
                          Floor {room.floor}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {room.roomTypeName} · {room.bedCount} {room.bedCount === 1 ? 'bed' : 'beds'} · $
                      {room.pricePerNight}/night
                    </p>
                    {roomType?.bedConfiguration && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <Bed size={11} aria-hidden="true" />
                        {bedConfigLabels[roomType.bedConfiguration]}
                      </p>
                    )}
                    {roomType?.maxOccupancy && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <Users size={11} aria-hidden="true" />
                        Max {roomType.maxOccupancy} guests
                      </p>
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">
                      Cleanliness: {room.housekeepingStatus.replaceAll('_', ' ').toLowerCase()}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusStyles[room.status]}`}
                  >
                    <span className="flex items-center gap-1">
                      {statusIcons[room.status]}
                      {room.status}
                    </span>
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-end gap-2 border-t border-border pt-4">
                  <button
                    type="button"
                    onClick={() => roomType && setViewingRoomType(roomType)}
                    className="rounded-lg border border-border px-3 py-1.5 text-xs text-foreground transition hover:bg-accent"
                  >
                    View Room Type
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(room)}
                    className="rounded-lg border border-border px-3 py-1.5 text-xs text-foreground transition hover:bg-accent"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => openDeleteConfirm(room.id)}
                    className="rounded-lg border border-destructive/30 px-3 py-1.5 text-xs text-destructive transition hover:bg-destructive/10"
                  >
                    Delete
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Add Room Type Modal */}
      {isAddRoomTypeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close add room type dialog"
            disabled={submitting}
            onClick={() => setIsAddRoomTypeModalOpen(false)}
            className="absolute inset-0 cursor-default bg-black/65 backdrop-blur-sm"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-room-type-title"
            className="relative z-10 w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6"
          >
            <div className="mb-5 flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <h3 id="add-room-type-title" className="font-semibold text-card-foreground">Add Room Type</h3>
                <p className="mt-1 text-xs text-muted-foreground">Define the bed count and nightly rate.</p>
              </div>
              <button
                type="button"
                aria-label="Close add room type dialog"
                disabled={submitting}
                onClick={() => setIsAddRoomTypeModalOpen(false)}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-accent"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            {error && (
              <div role="alert" className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}
            <form onSubmit={handleAddRoomType} className="space-y-4">
              <label className="block text-xs text-muted-foreground">
                Room type name
                <input
                  required
                  maxLength={60}
                  value={newRoomType.name}
                  onChange={(event) => setNewRoomType((current) => ({ ...current, name: event.target.value }))}
                  className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
                />
              </label>
              <label className="block text-xs text-muted-foreground">
                Number of beds
                <select
                  value={newRoomType.bedCount}
                  onChange={(event) => setNewRoomType((current) => ({ ...current, bedCount: Number(event.target.value) }))}
                  className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
                >
                  {[1, 2, 4, 6].map((count) => (
                    <option key={count} value={count}>{count} {count === 1 ? 'bed' : 'beds'}</option>
                  ))}
                </select>
              </label>
              <label className="block text-xs text-muted-foreground">
                Nightly rate ($)
                <input
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={newRoomType.pricePerNight}
                  onChange={(event) => setNewRoomType((current) => ({ ...current, pricePerNight: event.target.value }))}
                  className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
                />
              </label>
              <div className="flex justify-end gap-3 border-t border-border pt-4">
                <button type="button" disabled={submitting} onClick={() => setIsAddRoomTypeModalOpen(false)} className="rounded-lg border border-border px-4 py-2 text-sm text-foreground">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">
                  {submitting ? 'Saving…' : 'Add Room Type'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Add Room Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close add room dialog"
            disabled={submitting}
            onClick={() => setIsAddModalOpen(false)}
            className="absolute inset-0 cursor-default bg-black/65 backdrop-blur-sm"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-room-title"
            className="relative z-10 w-full max-w-xl rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6 max-h-[90vh] overflow-y-auto"
          >
            <div className="mb-5 flex items-start justify-between gap-4 border-b border-border pb-4">
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
                  <Plus size={17} aria-hidden="true" />
                </span>
                <div>
                  <h3 id="add-room-title" className="font-semibold text-card-foreground">
                    Add New Room
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Add a room to your inventory and choose its room type and floor.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close add room dialog"
                disabled={submitting}
                onClick={() => setIsAddModalOpen(false)}
                className="rounded-md p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground disabled:opacity-50"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}

            <form onSubmit={handleAddRoom}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="room-number"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Room Identifier / Number
                  </label>
                  <input
                    id="room-number"
                    value={roomNumber}
                    onChange={(event) => setRoomNumber(event.target.value)}
                    maxLength={20}
                    required
                    autoFocus
                    placeholder="e.g. 102"
                    className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="room-floor"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Floor (Optional)
                  </label>
                  <input
                    id="room-floor"
                    type="number"
                    value={floor}
                    onChange={(event) => setFloor(event.target.value)}
                    min="0"
                    max="100"
                    placeholder="e.g. 1"
                    className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="room-type"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Room Category / Type
                  </label>
                  <select
                    id="room-type"
                    value={roomTypeId}
                    onChange={(event) => setRoomTypeId(event.target.value)}
                    required
                    disabled={roomTypes.length === 0}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
                  >
                    {roomTypes.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.name} · {type.bedCount} {type.bedCount === 1 ? 'bed' : 'beds'} · {bedConfigLabels[type.bedConfiguration] || type.bedConfiguration} · Max {type.maxOccupancy} · ${type.pricePerNight}/night
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {roomTypes.length === 0 && !loading && (
                <p className="mt-3 text-xs text-muted-foreground">
                  No room types are available. Add a room type before creating a room.
                </p>
              )}

              <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setIsAddModalOpen(false)}
                  className="rounded-lg border border-border px-4 py-2 text-sm text-foreground transition hover:bg-accent disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || submitting || roomTypes.length === 0}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-60"
                >
                  <Plus size={15} aria-hidden="true" />
                  {submitting ? 'Adding Room…' : 'Add Room'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Edit Room Modal */}
      {isEditModalOpen && editingRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close edit room dialog"
            disabled={submitting}
            onClick={() => {
              setIsEditModalOpen(false);
              setEditingRoom(null);
            }}
            className="absolute inset-0 cursor-default bg-black/65 backdrop-blur-sm"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-room-title"
            className="relative z-10 w-full max-w-xl rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6 max-h-[90vh] overflow-y-auto"
          >
            <div className="mb-5 flex items-start justify-between gap-4 border-b border-border pb-4">
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
                  <Edit size={17} aria-hidden="true" />
                </span>
                <div>
                  <h3 id="edit-room-title" className="font-semibold text-card-foreground">
                    Edit Room {editingRoom.roomNumber}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Update room details, floor, type, or status.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close edit room dialog"
                disabled={submitting}
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingRoom(null);
                }}
                className="rounded-md p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground disabled:opacity-50"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}

            <form onSubmit={handleEditRoom}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="edit-room-number"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Room Identifier / Number
                  </label>
                  <input
                    id="edit-room-number"
                    value={editRoomNumber}
                    onChange={(event) => setEditRoomNumber(event.target.value)}
                    maxLength={20}
                    required
                    autoFocus
                    className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-room-floor"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Floor (Optional)
                  </label>
                  <input
                    id="edit-room-floor"
                    type="number"
                    value={editFloor}
                    onChange={(event) => setEditFloor(event.target.value)}
                    min="0"
                    max="100"
                    placeholder="e.g. 1"
                    className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="edit-room-type"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Room Category / Type
                  </label>
                  <select
                    id="edit-room-type"
                    value={editRoomTypeId}
                    onChange={(event) => setEditRoomTypeId(event.target.value)}
                    required
                    disabled={roomTypes.length === 0}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
                  >
                    {roomTypes.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.name} · {type.bedCount} {type.bedCount === 1 ? 'bed' : 'beds'} · {bedConfigLabels[type.bedConfiguration] || type.bedConfiguration} · Max {type.maxOccupancy} · ${type.pricePerNight}/night
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="edit-room-status"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Room Status
                  </label>
                  <select
                    id="edit-room-status"
                    value={editStatus}
                    onChange={(event) => setEditStatus(event.target.value as RoomStatus)}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="AVAILABLE">Available</option>
                    <option value="OCCUPIED">Occupied</option>
                    <option value="RESERVED">Reserved</option>
                    <option value="CLEANING">Cleaning</option>
                    <option value="MAINTENANCE">Maintenance</option>
                  </select>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingRoom(null);
                  }}
                  className="rounded-lg border border-border px-4 py-2 text-sm text-foreground transition hover:bg-accent disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-60"
                >
                  <Edit size={15} aria-hidden="true" />
                  {submitting ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingRoomId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close delete confirmation"
            disabled={submitting}
            onClick={() => setDeletingRoomId(null)}
            className="absolute inset-0 cursor-default bg-black/65 backdrop-blur-sm"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-room-title"
            className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6"
          >
            <div className="mb-5 flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-destructive/30 bg-destructive/10 text-destructive">
                <Trash2 size={17} aria-hidden="true" />
              </span>
              <div>
                <h3 id="delete-room-title" className="font-semibold text-card-foreground">
                  Delete Room
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Are you sure you want to delete this room? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setDeletingRoomId(null)}
                className="rounded-lg border border-border px-4 py-2 text-sm text-foreground transition hover:bg-accent disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleDeleteRoom}
                className="inline-flex items-center gap-2 rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground shadow-sm transition hover:bg-destructive/90 disabled:opacity-60"
              >
                <Trash2 size={15} aria-hidden="true" />
                {submitting ? 'Deleting…' : 'Delete Room'}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Room Type Detail Modal */}
      {viewingRoomType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close room type details"
            onClick={() => setViewingRoomType(null)}
            className="absolute inset-0 cursor-default bg-black/65 backdrop-blur-sm"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="room-type-detail-title"
            className="relative z-10 w-full max-w-2xl rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6 max-h-[90vh] overflow-y-auto"
          >
            <div className="mb-5 flex items-start justify-between gap-4 border-b border-border pb-4">
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
                  <Bed size={17} aria-hidden="true" />
                </span>
                <div>
                  <h3 id="room-type-detail-title" className="font-semibold text-card-foreground">
                    {viewingRoomType.name}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Room type details and amenities
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close room type details"
                onClick={() => setViewingRoomType(null)}
                className="rounded-md p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-5">
              {/* Basic Info */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Bed Configuration</p>
                  <p className="mt-1 flex items-center gap-2 text-sm text-card-foreground">
                    <Bed size={14} aria-hidden="true" className="text-muted-foreground" />
                    {bedConfigLabels[viewingRoomType.bedConfiguration] || viewingRoomType.bedConfiguration}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Bed Count</p>
                  <p className="mt-1 text-sm text-card-foreground">{viewingRoomType.bedCount}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Max Occupancy</p>
                  <p className="mt-1 flex items-center gap-2 text-sm text-card-foreground">
                    <Users size={14} aria-hidden="true" className="text-muted-foreground" />
                    {viewingRoomType.maxOccupancy} guests
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Price Per Night</p>
                  <p className="mt-1 flex items-center gap-2 text-sm text-card-foreground">
                    <DollarSign size={14} aria-hidden="true" className="text-muted-foreground" />
                    ${viewingRoomType.pricePerNight}
                  </p>
                </div>
              </div>

              {/* Description */}
              {viewingRoomType.description && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Description</p>
                  <p className="mt-2 text-sm text-card-foreground whitespace-pre-wrap">{viewingRoomType.description}</p>
                </div>
              )}

              {/* Amenities */}
              {viewingRoomType.amenities && viewingRoomType.amenities.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Amenities</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {viewingRoomType.amenities.map((amenity, index) => (
                      <span key={index} className="rounded-full border border-border bg-muted px-3 py-1 text-xs text-muted-foreground">
                        {amenity}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Images */}
              {viewingRoomType.images && viewingRoomType.images.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Images</p>
                  <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                    {viewingRoomType.images.map((imageUrl, index) => (
                      <div key={index} className="relative aspect-square rounded-lg overflow-hidden border border-border bg-muted">
                        <img
                          src={imageUrl}
                          alt={`${viewingRoomType.name} image ${index + 1}`}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 transition-opacity hover:opacity-100">
                          <Image size={24} className="text-white" aria-hidden="true" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(!viewingRoomType.description || !viewingRoomType.description.trim()) &&
                (!viewingRoomType.amenities || viewingRoomType.amenities.length === 0) &&
                (!viewingRoomType.images || viewingRoomType.images.length === 0) && (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No additional details available for this room type.
                  </p>
                )}
            </div>

            <div className="mt-6 flex justify-end border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setViewingRoomType(null)}
                className="rounded-lg border border-border px-4 py-2 text-sm text-foreground transition hover:bg-accent"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}