import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useBooking } from '../context/BookingContext'

export default function MyBookings() {
  const { user, isAuthenticated } = useAuth()
  const { loading, error, refetch, cancelBooking, getUserBookings } = useBooking()
  const [filter, setFilter] = useState('all') // all, upcoming, past, cancelled

  // Transform backend data to frontend format
  const userBookings = useMemo(() => {
    if (!isAuthenticated || !user) return []
    return getUserBookings()
  }, [isAuthenticated, user, getUserBookings])

  const transformedBookings = useMemo(() => {
    return userBookings.map(booking => {
      const checkIn = new Date(booking.checkIn)
      const checkOut = new Date(booking.checkOut)
      const nights = Math.max(1, Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24)))
      const roomCharges = parseFloat(booking.invoiceRoomCharges || booking.invoiceTotal || '0')
      const serviceCharges = parseFloat(booking.invoiceServiceCharges || '0')
      const pricePerNight = roomCharges / nights
      const totalPrice = booking.invoiceTotal ? parseFloat(booking.invoiceTotal) : 0

      // Determine display status
      let displayStatus = booking.status.toLowerCase()
      if (booking.status === 'CHECKED_IN') displayStatus = 'confirmed'
      if (booking.status === 'CHECKED_OUT') displayStatus = 'completed'
      if (booking.status === 'CANCELED') displayStatus = 'cancelled'
      if (booking.status === 'CONFIRMED') displayStatus = 'confirmed'

      return {
        id: booking.id,
        roomId: booking.roomId,
        roomName: booking.roomTypeName,
        roomImage: `https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1200&q=80`, // fallback
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        nights,
        guests: booking.guestCount || 1,
        status: displayStatus,
        pricePerNight,
        serviceCharges,
        totalPrice,
        createdAt: booking.createdAt,
        backendStatus: booking.status
      }
    })
  }, [userBookings])

  const filteredBookings = useMemo(() => {
    return transformedBookings.filter(booking => {
      const checkIn = new Date(booking.checkIn)
      const checkOut = new Date(booking.checkOut)
      const now = new Date()

      if (filter === 'upcoming') return checkIn >= now && booking.status === 'confirmed'
      if (filter === 'past') return checkOut < now && booking.status === 'completed'
      if (filter === 'cancelled') return booking.status === 'cancelled'
      return true
    })
  }, [transformedBookings, filter])

  const handleCancel = (bookingId) => {
    if (window.confirm('Are you sure you want to cancel this booking?')) {
      cancelBooking(bookingId)
        .then(() => refetch())
        .catch(err => alert(err.message || 'Failed to cancel booking'))
    }
  }

  const formatDateLong = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getStatusBadge = (status, checkIn, checkOut, backendStatus) => {
    const now = new Date()
    const checkInDate = new Date(checkIn)
    const checkOutDate = new Date(checkOut)

    if (status === 'cancelled') {
      return <span className="badge px-3 py-2 rounded-pill" style={{ backgroundColor: '#f8d7da', color: '#721c24' }}>Cancelled</span>
    }
    if (backendStatus === 'CHECKED_OUT' || checkOutDate < now) {
      return <span className="badge px-3 py-2 rounded-pill" style={{ backgroundColor: '#e2e3e5', color: '#383d41' }}>Completed</span>
    }
    if (backendStatus === 'CHECKED_IN' || (checkInDate <= now && checkOutDate >= now)) {
      return <span className="badge px-3 py-2 rounded-pill" style={{ backgroundColor: '#d4edda', color: '#155724' }}>Active Stay</span>
    }
    return <span className="badge px-3 py-2 rounded-pill" style={{ backgroundColor: '#cff4fc', color: '#055160' }}>Upcoming</span>
  }

  if (!isAuthenticated) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center py-5" style={{ backgroundColor: '#fafafa' }}>
        <div className="container px-4">
          <div className="row justify-content-center">
            <div className="col-md-8 col-lg-6">
              <div className="text-center p-5 rounded-4" style={{ backgroundColor: '#fff', border: '1px solid rgba(0,0,0,0.03)' }}>
                <i className="bi bi-lock fs-1 text-muted mb-3"></i>
                <h3 className="fw-bold mb-3" style={{ color: '#1a1a2e' }}>Sign In Required</h3>
                <p className="text-muted mb-4">Please sign in to view your bookings and manage your reservations.</p>
                <Link to="/login" className="btn btn-lg rounded-pill px-5" style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e' }}>
                  <i className="bi bi-box-arrow-in-right me-2"></i>Sign In
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ backgroundColor: '#fafafa' }}>
        <div className="spinner-border text-warning" role="status" style={{ width: '3rem', height: '3rem' }}>
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ backgroundColor: '#fafafa' }}>
        <div className="container px-4">
          <div className="row justify-content-center">
            <div className="col-md-8 col-lg-6">
              <div className="text-center p-5 rounded-4" style={{ backgroundColor: '#fff', border: '1px solid rgba(0,0,0,0.03)' }}>
                <i className="bi bi-exclamation-triangle fs-1 text-warning mb-3"></i>
                <h3 className="fw-bold mb-3" style={{ color: '#1a1a2e' }}>Failed to Load Bookings</h3>
                <p className="text-muted mb-4">{error}</p>
                <button className="btn rounded-pill px-4 fw-semibold" style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e' }} onClick={refetch}>
                  <i className="bi bi-arrow-clockwise me-2"></i>Retry
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-vh-100" style={{ backgroundColor: '#fafafa' }}>
      {/* Page Header */}
      <section className="page-header py-5 py-lg-6 position-relative" style={{
        backgroundImage: 'linear-gradient(rgba(26, 26, 46, 0.8), rgba(26, 26, 46, 0.9)), url("https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1920&q=80")',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}>
        <div className="container px-4 px-lg-5">
          <div className="row">
            <div className="col-lg-8 text-white">
              <h1 className="display-3 fw-bold mb-3">My Bookings</h1>
              <p className="lead mb-0" style={{ color: 'rgba(255,255,255,0.8)' }}>
                Manage and view all your reservations in one place
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bookings Content */}
      <section className="py-5 py-lg-6">
        <div className="container px-4 px-lg-5">
          {/* Filter Tabs */}
          <div className="mb-5">
            <div className="d-flex flex-wrap gap-2" role="tablist">
              {[
                { id: 'all', label: 'All Bookings' },
                { id: 'upcoming', label: 'Upcoming' },
                { id: 'past', label: 'Past Stays' },
                { id: 'cancelled', label: 'Cancelled' }
              ].map(tab => (
                <button
                  key={tab.id}
                  role="tab"
                  className={`btn rounded-pill px-4 fw-medium ${filter === tab.id ? 'active' : ''}`}
                  style={{
                    backgroundColor: filter === tab.id ? '#1a1a2e' : '#fff',
                    borderColor: filter === tab.id ? '#1a1a2e' : '#dee2e6',
                    color: filter === tab.id ? '#fff' : '#1a1a2e'
                  }}
                  onClick={() => setFilter(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Bookings List */}
          {filteredBookings.length === 0 ? (
            <div className="text-center py-5">
              <i className={`bi ${filter === 'cancelled' ? 'bi-calendar-x' : filter === 'past' ? 'bi-clock-history' : 'bi-calendar-plus'} fs-1 text-muted mb-3`}></i>
              <h4 className="text-muted mb-2">
                {filter === 'all' ? 'No bookings yet' :
                 filter === 'upcoming' ? 'No upcoming bookings' :
                 filter === 'past' ? 'No past stays' : 'No cancelled bookings'}
              </h4>
              <p className="text-muted mb-4">
                {filter === 'all' ? 'Start planning your next getaway' :
                 filter === 'upcoming' ? 'Book a room to see it here' :
                 filter === 'past' ? 'Your completed stays will appear here' : 'Cancelled bookings will appear here'}
              </p>
              {filter !== 'cancelled' && (
                <Link to="/rooms" className="btn rounded-pill px-5 fw-semibold" style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e' }}>
                  <i className="bi bi-search me-2"></i>Browse Rooms
                </Link>
              )}
            </div>
          ) : (
            <div className="row g-4">
              {filteredBookings.map(booking => (
                <div key={booking.id} className="col-12">
                  <div className="booking-card p-4 rounded-4" style={{
                    backgroundColor: '#fff',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                    border: '1px solid rgba(0,0,0,0.03)',
                    opacity: booking.status === 'cancelled' ? 0.7 : 1
                  }}>
                    <div className="row g-4 align-items-center">
                      {/* Room Image */}
                      <div className="col-md-3 col-lg-2 text-center">
                        <Link to={`/rooms/${booking.roomId}`} className="text-decoration-none">
                          <img
                            src={booking.roomImage}
                            alt={booking.roomName}
                            className="rounded-3"
                            style={{ width: '100%', maxWidth: '160px', height: '120px', objectFit: 'cover' }}
                          />
                        </Link>
                      </div>

                      {/* Room Info */}
                      <div className="col-md-5 col-lg-4">
                        <div className="d-flex align-items-start gap-3 mb-2">
                          <Link to={`/rooms/${booking.roomId}`} className="text-decoration-none">
                            <h5 className="fw-bold mb-1" style={{ color: '#1a1a2e' }}>{booking.roomName}</h5>
                          </Link>
                          {getStatusBadge(booking.status, booking.checkIn, booking.checkOut, booking.backendStatus)}
                        </div>
                        <p className="text-muted small mb-2">
                          <i className="bi bi-calendar-event me-1"></i>
                          {formatDateLong(booking.checkIn)} - {formatDateLong(booking.checkOut)}
                        </p>
                        <p className="text-muted small mb-0">
                          <i className="bi bi-people me-1"></i>
                          {booking.guests} Guest{booking.guests > 1 ? 's' : ''} • {booking.nights} Night{booking.nights > 1 ? 's' : ''}
                        </p>
                        <p className="text-muted small mb-0">
                          <i className="bi bi-hash me-1"></i>
                          Ref: {booking.id}
                        </p>
                      </div>

                      {/* Price */}
                      <div className="col-md-2 col-lg-2 text-md-center">
                        <div className="fw-bold" style={{ color: '#c9a84c', fontSize: '1.5rem' }}>
                          ${booking.totalPrice.toFixed(2)}
                        </div>
                        <small className="text-muted">Total</small>
                      </div>

                      {/* Actions */}
                      <div className="col-md-2 col-lg-3 text-md-end">
                        <div className="d-flex flex-column flex-md-row justify-content-md-end gap-2">
                          {booking.backendStatus === 'CONFIRMED' && new Date(booking.checkIn) > new Date() && (
                            <button
                              onClick={() => handleCancel(booking.id)}
                              className="btn btn-outline-danger rounded-pill px-4"
                              style={{ borderColor: '#dc3545', color: '#dc3545' }}
                            >
                              <i className="bi bi-x-circle me-1"></i>Cancel
                            </button>
                          )}
                          {booking.backendStatus === 'CONFIRMED' && new Date(booking.checkOut) >= new Date() && (
                            <Link
                              to={`/rooms/${booking.roomId}`}
                              className="btn rounded-pill px-4"
                              style={{ backgroundColor: '#1a1a2e', borderColor: '#1a1a2e', color: '#fff' }}
                            >
                              <i className="bi bi-pencil me-1"></i>Modify
                            </Link>
                          )}
                          <button
                            className="btn btn-outline-secondary rounded-pill px-4"
                            onClick={() => {
                              navigator.clipboard.writeText(booking.id.toString())
                              alert('Booking reference copied to clipboard')
                            }}
                          >
                            <i className="bi bi-clipboard me-1"></i>Copy Ref
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Price Breakdown Accordion */}
                    <div className="mt-3 pt-3 border-top" style={{ borderColor: 'rgba(0,0,0,0.05)' }}>
                      <div className="row g-3">
                        <div className="col-md-3">
                          <small className="text-muted d-block">Room Rate</small>
                          <span className="fw-medium text-dark">${booking.pricePerNight.toFixed(2)}/night</span>
                        </div>
                        <div className="col-md-3">
                          <small className="text-muted d-block">Nights</small>
                          <span className="fw-medium text-dark">{booking.nights}</span>
                        </div>
                        <div className="col-md-3">
                          <small className="text-muted d-block">Subtotal</small>
                          <span className="fw-medium text-dark">${(booking.pricePerNight * booking.nights).toFixed(2)}</span>
                        </div>
                        <div className="col-md-3">
                          <small className="text-muted d-block">Taxes & Fees</small>
                          <span className="fw-medium text-dark">${booking.serviceCharges.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Empty State - Book More */}
          {filteredBookings.length === 0 && filter !== 'cancelled' && (
            <div className="text-center mt-5 pt-5">
              <Link to="/rooms" className="btn btn-lg rounded-pill px-5" style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e' }}>
                <i className="bi bi-plus-circle me-2"></i>Book Your Next Stay
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}