import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function BookingConfirmation() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, isAuthenticated } = useAuth()
  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const loadBooking = async () => {
      // Check if user is authenticated
      if (!isAuthenticated) {
        navigate('/login', { state: { from: '/booking-confirmation' }, replace: true })
        return
      }

      const stateBooking = location.state?.booking
      if (!stateBooking) {
        setError('No booking found')
        setLoading(false)
        return
      }

      // Transform backend booking to frontend format
      try {
        const checkIn = new Date(stateBooking.checkIn)
        const checkOut = new Date(stateBooking.checkOut)
        const nights = Math.max(1, Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24)))

        // If totalPrice is already provided, use it; otherwise calculate
        const totalPrice = stateBooking.totalPrice || parseFloat(stateBooking.invoiceTotal) || 0
        const pricePerNight = stateBooking.pricePerNight || totalPrice / nights
        const serviceCharges = stateBooking.serviceCharges ?? totalPrice - pricePerNight * nights

        setBooking({
          ...stateBooking,
          nights,
          pricePerNight,
          serviceCharges,
          totalPrice,
          userName: user?.username || 'Guest',
          userEmail: user?.email || ''
        })
      } catch (err) {
        console.error('Error processing booking:', err)
        setError('Failed to process booking details')
      } finally {
        setLoading(false)
      }
    }

    loadBooking()
  }, [isAuthenticated, location.state, user, navigate])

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
      <div className="min-vh-100 d-flex align-items-center justify-content-center py-5" style={{ backgroundColor: '#fafafa' }}>
        <div className="container px-4">
          <div className="row justify-content-center">
            <div className="col-md-8 col-lg-6">
              <div className="text-center p-5 rounded-4" style={{ backgroundColor: '#fff', border: '1px solid rgba(0,0,0,0.03)' }}>
                <i className="bi bi-exclamation-triangle fs-1 text-warning mb-3"></i>
                <h3 className="fw-bold mb-3" style={{ color: '#1a1a2e' }}>No Booking Found</h3>
                <p className="text-muted mb-4">We couldn't find a recent booking. Please search for a room and make a reservation.</p>
                <Link to="/rooms" className="btn btn-lg rounded-pill px-5" style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e' }}>
                  <i className="bi bi-search me-2"></i>Browse Rooms
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!booking) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center py-5" style={{ backgroundColor: '#fafafa' }}>
        <div className="container px-4">
          <div className="row justify-content-center">
            <div className="col-md-8 col-lg-6">
              <div className="text-center p-5 rounded-4" style={{ backgroundColor: '#fff', border: '1px solid rgba(0,0,0,0.03)' }}>
                <i className="bi bi-exclamation-triangle fs-1 text-warning mb-3"></i>
                <h3 className="fw-bold mb-3" style={{ color: '#1a1a2e' }}>No Booking Found</h3>
                <p className="text-muted mb-4">We couldn't find a recent booking. Please search for a room and make a reservation.</p>
                <Link to="/rooms" className="btn btn-lg rounded-pill px-5" style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e' }}>
                  <i className="bi bi-search me-2"></i>Browse Rooms
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const formatDateShort = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  return (
    <div className="min-vh-100" style={{ backgroundColor: '#fafafa' }}>
      {/* Confirmation Header */}
      <section className="confirmation-header py-5 py-lg-6 position-relative" style={{
        backgroundImage: 'linear-gradient(rgba(26, 26, 46, 0.8), rgba(26, 26, 46, 0.9)), url("https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1920&q=80")',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}>
        <div className="container px-4 px-lg-5">
          <div className="row justify-content-center">
            <div className="col-lg-8 text-center text-white">
              <div className="d-inline-flex align-items-center justify-content-center rounded-circle mb-4" style={{ width: '80px', height: '80px', backgroundColor: 'rgba(201, 168, 76, 0.2)' }}>
                <i className="bi bi-check-circle-fill fs-1" style={{ color: '#c9a84c' }}></i>
              </div>
              <h1 className="display-3 fw-bold mb-3">Reservation Confirmed</h1>
              <p className="lead mb-0" style={{ color: 'rgba(255,255,255,0.8)' }}>
                Your reservation is saved. Payment is due at the property; no online payment was collected.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Booking Details */}
      <section className="py-5 py-lg-6">
        <div className="container px-4 px-lg-5">
          <div className="row">
            {/* Main Booking Card */}
            <div className="col-lg-8 mb-4 mb-lg-0">
              <div className="booking-card p-4 p-lg-5 rounded-4" style={{ backgroundColor: '#fff', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', border: '1px solid rgba(0,0,0,0.03)' }}>
                {/* Booking Reference */}
                <div className="d-flex justify-content-between align-items-start mb-4 pb-4 border-bottom">
                  <div>
                    <span className="badge px-3 py-2 rounded-pill fw-medium mb-2" style={{ backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                      Reservation Confirmed
                    </span>
                    <h3 className="fw-bold mb-1" style={{ color: '#1a1a2e' }}>{booking.roomName}</h3>
                    <p className="text-muted mb-0">Booking Reference: <strong className="text-dark">{booking.id}</strong></p>
                  </div>
                  <div className="text-end">
                    <p className="text-muted small mb-1">Booked on</p>
                    <p className="fw-medium text-dark mb-0">{formatDateShort(booking.createdAt)}</p>
                  </div>
                </div>

                {/* Stay Details */}
                <div className="row g-4 mb-4">
                  <div className="col-md-6">
                    <div className="p-3 rounded-3" style={{ backgroundColor: '#f8f9fa', border: '1px solid #e9ecef' }}>
                      <div className="d-flex align-items-center gap-3 mb-2">
                        <div className="d-flex align-items-center justify-content-center rounded-3" style={{ width: '40px', height: '40px', backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                          <i className="bi bi-calendar-check"></i>
                        </div>
                        <div>
                          <small className="text-muted d-block">Check-in</small>
                          <span className="fw-medium text-dark">{formatDate(booking.checkIn)}</span>
                        </div>
                      </div>
                      <div className="d-flex align-items-center gap-3">
                        <div className="d-flex align-items-center justify-content-center rounded-3" style={{ width: '40px', height: '40px', backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                          <i className="bi bi-calendar-x"></i>
                        </div>
                        <div>
                          <small className="text-muted d-block">Check-out</small>
                          <span className="fw-medium text-dark">{formatDate(booking.checkOut)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="p-3 rounded-3" style={{ backgroundColor: '#f8f9fa', border: '1px solid #e9ecef' }}>
                      <div className="d-flex align-items-center gap-3 mb-2">
                        <div className="d-flex align-items-center justify-content-center rounded-3" style={{ width: '40px', height: '40px', backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                          <i className="bi bi-moon"></i>
                        </div>
                        <div>
                          <small className="text-muted d-block">Nights</small>
                          <span className="fw-medium text-dark">{booking.nights} night{booking.nights > 1 ? 's' : ''}</span>
                        </div>
                      </div>
                      <div className="d-flex align-items-center gap-3">
                        <div className="d-flex align-items-center justify-content-center rounded-3" style={{ width: '40px', height: '40px', backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                          <i className="bi bi-people"></i>
                        </div>
                        <div>
                          <small className="text-muted d-block">Guests</small>
                          <span className="fw-medium text-dark">{booking.guests} guest{booking.guests > 1 ? 's' : ''}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Room Image & Info */}
                <div className="d-flex gap-4 mb-4 p-3 rounded-3" style={{ backgroundColor: '#fafafa', border: '1px solid #e9ecef' }}>
                  <img src={booking.roomImage || 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1200&q=80'} alt={booking.roomName} className="rounded-3" style={{ width: '120px', height: '120px', objectFit: 'cover', flexShrink: 0 }} />
                  <div className="grow">
                    <h5 className="fw-bold mb-1" style={{ color: '#1a1a2e' }}>{booking.roomName}</h5>
                    <p className="text-muted small mb-2">{formatDate(booking.checkIn)} - {formatDate(booking.checkOut)} • {booking.guests} Guest{booking.guests > 1 ? 's' : ''}</p>
                    <div className="d-flex align-items-center gap-2">
                      <span className="fw-bold" style={{ color: '#c9a84c', fontSize: '1.25rem' }}>${booking.pricePerNight.toFixed(2)}</span>
                      <span className="text-muted small">/ night</span>
                    </div>
                  </div>
                </div>

                {/* Price Breakdown */}
                <div className="mb-4">
                  <h6 className="fw-bold mb-3" style={{ color: '#1a1a2e' }}>Price Details</h6>
                  <div className="d-flex flex-column gap-2">
                    <div className="d-flex justify-content-between">
                      <span className="text-muted">{booking.roomName} × {booking.nights} night{booking.nights > 1 ? 's' : ''}</span>
                      <span className="fw-medium text-dark">${(booking.pricePerNight * booking.nights).toFixed(2)}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="text-muted">Taxes & Fees</span>
                      <span className="fw-medium text-dark">${booking.serviceCharges.toFixed(2)}</span>
                    </div>
                    <hr />
                    <div className="d-flex justify-content-between fw-bold" style={{ color: '#1a1a2e', fontSize: '1.1rem' }}>
                      <span>Total Due</span>
                      <span style={{ color: '#c9a84c' }}>${booking.totalPrice.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* Guest Details */}
                <div className="mb-4">
                  <h6 className="fw-bold mb-3" style={{ color: '#1a1a2e' }}>Guest Information</h6>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <small className="text-muted d-block">Full Name</small>
                      <span className="fw-medium text-dark">{booking.userName}</span>
                    </div>
                    <div className="col-md-6">
                      <small className="text-muted d-block">Email</small>
                      <span className="fw-medium text-dark">{booking.userEmail}</span>
                    </div>
                  </div>
                </div>

                {/* Policies */}
                <div className="p-3 rounded-3" style={{ backgroundColor: '#fff8f0', border: '1px solid #ffe8cc' }}>
                  <h6 className="fw-bold mb-2 d-flex align-items-center gap-2" style={{ color: '#1a1a2e' }}>
                    <i className="bi bi-info-circle" style={{ color: '#c9a84c' }}></i>
                    Important Information
                  </h6>
                  <ul className="mb-0 small text-muted">
                    <li className="mb-1">Check-in: 3:00 PM - 11:00 PM | Check-out: 11:00 AM</li>
                    <li className="mb-1">Free cancellation up to 24 hours before check-in</li>
                    <li className="mb-1">Please bring a valid ID when checking in</li>
                    <li className="mb-0">For modifications, contact us at least 24 hours in advance</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Sidebar Actions */}
            <div className="col-lg-4">
              <div className="sticky-top" style={{ top: '100px' }}>
                <div className="p-4 p-lg-5 rounded-4 mb-4" style={{ backgroundColor: '#fff', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', border: '1px solid rgba(0,0,0,0.03)' }}>
                  <h5 className="fw-bold mb-4" style={{ color: '#1a1a2e' }}>What's Next?</h5>
                  <div className="d-grid gap-3">
                    <Link to="/my-bookings" className="btn btn-lg rounded-3 d-flex align-items-center justify-content-center gap-2" style={{ backgroundColor: '#1a1a2e', borderColor: '#1a1a2e', color: '#fff' }}>
                      <i className="bi bi-list-check"></i>
                      <span>View My Bookings</span>
                    </Link>
                    <Link to="/profile" className="btn btn-lg rounded-3 d-flex align-items-center justify-content-center gap-2" style={{ backgroundColor: '#fff', borderColor: '#dee2e6', color: '#1a1a2e' }}>
                      <i className="bi bi-person"></i>
                      <span>Complete Profile</span>
                    </Link>
                    <Link to="/rooms" className="btn btn-lg rounded-3 d-flex align-items-center justify-content-center gap-2" style={{ backgroundColor: '#fff', borderColor: '#dee2e6', color: '#1a1a2e' }}>
                      <i className="bi bi-plus-circle"></i>
                      <span>Add Another Stay</span>
                    </Link>
                  </div>
                </div>

                <div className="p-4 rounded-4" style={{ backgroundColor: '#fff', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', border: '1px solid rgba(0,0,0,0.03)' }}>
                  <h6 className="fw-bold mb-3" style={{ color: '#1a1a2e' }}>Need Help?</h6>
                  <div className="d-flex flex-column gap-3">
                    <Link href="tel:+18001234567" className="text-decoration-none d-flex align-items-center gap-3 p-3 rounded-3" style={{ backgroundColor: '#fafafa', border: '1px solid #e9ecef', color: '#1a1a2e' }}>
                      <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '40px', height: '40px', backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                        <i className="bi bi-telephone"></i>
                      </div>
                      <div>
                        <small className="text-muted d-block">Call Us</small>
                        <span className="fw-medium">+1 (800) 123-4567</span>
                      </div>
                    </Link>
                    <Link href="mailto:support@hotelshub.com" className="text-decoration-none d-flex align-items-center gap-3 p-3 rounded-3" style={{ backgroundColor: '#fafafa', border: '1px solid #e9ecef', color: '#1a1a2e' }}>
                      <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '40px', height: '40px', backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                        <i className="bi bi-envelope"></i>
                      </div>
                      <div>
                        <small className="text-muted d-block">Email Us</small>
                        <span className="fw-medium">support@hotelshub.com</span>
                      </div>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}