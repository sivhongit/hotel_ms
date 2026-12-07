export type UserRole = 'ADMIN' | 'RECEPTIONIST' | 'HOUSEKEEPING' | 'GUEST';
export type RoomStatus = 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'RESERVED' | 'CLEANING';
export type HousekeepingStatus = 'CLEAN' | 'DIRTY' | 'BEING_CLEANED';
export type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELED';
export type PaymentStatus = 'PENDING' | 'PARTIAL' | 'COMPLETED';
export type PaymentMethod = 'CASH' | 'CREDIT_DEBIT_CARD';
export type PaymentTransactionStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
export type PaymentTransactionType = 'PAYMENT' | 'REFUND';
export type PaymentMode = 'MANUAL' | 'LEGACY_UNVERIFIED';
export type StaffNotificationType =
  | 'NEW_RESERVATION'
  | 'RESERVATION_CANCELLED'
  | 'TODAYS_ARRIVAL'
  | 'TODAYS_DEPARTURE'
  | 'UNPAID_BALANCE'
  | 'HOUSEKEEPING';

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  role: UserRole;
}

export interface AdminUserItem {
  id: number;
  username: string;
  email: string;
  role: UserRole;
}

export interface LoginActivityItem {
  id: number;
  userId: number;
  username: string;
  email: string;
  ipAddress: string;
  userAgent: string;
  loggedAt: string;
}

export interface AdminDashboardStats {
  userCount: number;
  loginActivityCount: number;
}

export interface DashboardStats {
  totalRooms: number;
  availableRooms: number;
  occupiedRooms: number;
  reservedRooms: number;
  cleaningRooms: number;
  maintenanceRooms: number;
  totalGuests: number;
  todayCheckIns: number;
  todayCheckOuts: number;
  activeBookings: number;
  totalCollected: string;
  totalRevenue: string;
  occupiedTonight: number;
  unpaidBalances: string;
}

export interface MonthlyRevenueItem {
  period: string;
  totalInvoiced: string;
  totalPaid: string;
  outstanding: string;
}

export interface ReservationTrendItem {
  period: string;
  pending: number;
  confirmed: number;
  checkedIn: number;
  checkedOut: number;
  canceled: number;
}

export interface RoomOccupancyItem {
  roomType: string;
  total: number;
  available: number;
  occupied: number;
  reserved: number;
  cleaning: number;
  maintenance: number;
}

export interface PaymentStatItem {
  method: string;
  count: number;
  total: string;
}

export interface RecentReservationItem {
  id: number;
  guestName: string;
  roomNumber: string;
  roomTypeName: string;
  checkIn: string;
  checkOut: string;
  status: ReservationStatus;
}

export interface RecentActivityItem {
  type: 'reservation' | 'payment' | 'guest';
  referenceId: number;
  description: string;
  createdAt: string;
}

export interface StaffNotificationItem {
  id: number;
  type: StaffNotificationType;
  title: string;
  message: string;
  entityType: 'RESERVATION' | 'ROOM' | 'INVOICE';
  entityId: number;
  createdAt: string;
  readAt: string | null;
}

export interface StaffNotificationsResponse {
  items: StaffNotificationItem[];
  unreadCount: number;
}

export interface RoomItem {
  id: number;
  roomNumber: string;
  status: RoomStatus;
  housekeepingStatus: HousekeepingStatus;
  roomTypeName: string;
  bedCount: number;
  pricePerNight: string;
  floor?: number;
}

export interface RoomTypeItem {
  id: number;
  name: string;
  bedCount: number;
  pricePerNight: string;
  maxOccupancy: number;
  bedConfiguration: 'SINGLE' | 'DOUBLE' | 'BUNK';
  description?: string;
  images?: string[];
  amenities?: string[];
}

export interface GuestItem {
  id: number;
  firstName: string;
  lastName: string;
  email?: string;
  phone: string;
  idNumber: string;
  emergencyContact?: string;
}

export interface ReservationItem {
  id: number;
  guestId: number;
  roomId: number;
  checkIn: string;
  checkOut: string;
  status: ReservationStatus;
  guestName: string;
  roomTypeName: string;
  bedCount: number;
  roomNumber: string;
  invoiceTotal: string;
  invoicePaid: string;
  invoicePending: string;
}

export interface InvoiceItem {
  id: number;
  reservationId: number;
  roomCharges: string;
  serviceCharges: string;
  totalAmount: string;
  paidAmount: string;
  outstandingAmount: string;
  pendingAmount: string;
  paymentMethod?: string;
  paymentStatus: PaymentStatus;
  guestName: string;
  roomNumber: string;
  roomTypeName: string;
}

export interface PaymentTransactionItem {
  id: number;
  invoiceId: number;
  originalTransactionId: number | null;
  transactionType: PaymentTransactionType;
  amount: string;
  paymentMethod: string;
  status: PaymentTransactionStatus;
  mode: PaymentMode;
  note?: string | null;
  createdAt: string;
}

export interface ReportsOverview {
  from: string | null;
  to: string | null;
  reservations: {
    total: number;
    pending: number;
    confirmed: number;
    checkedIn: number;
    checkedOut: number;
    canceled: number;
  };
  rooms: {
    total: number;
    available: number;
    occupied: number;
    maintenance: number;
    reserved: number;
    cleaning: number;
  };
  invoices: {
    count: number;
    totalAmount: string;
    paidAmount: string;
    outstandingAmount: string;
    pending: number;
    partial: number;
    completed: number;
  };
  recentReservations: Array<{
    id: number;
    guestName: string;
    roomNumber: string;
    roomTypeName: string;
    checkIn: string;
    checkOut: string;
    status: ReservationStatus;
  }>;
}

export interface GuestHistory {
  reservations: Array<{
    id: number;
    roomNumber: string;
    roomTypeName: string;
    checkIn: string;
    checkOut: string;
    status: ReservationStatus;
    totalAmount: string;
    paidAmount: string;
  }>;
  payments: Array<{
    invoiceId: number;
    reservationId: number;
    roomNumber: string;
    totalAmount: string;
    paidAmount: string;
    paymentMethod?: string;
    paymentStatus: PaymentStatus;
    createdAt: string;
  }>;
}

export interface RevenueTrendItem {
  period: string;
  totalAmount: string;
  paidAmount: string;
  outstandingAmount: string;
}