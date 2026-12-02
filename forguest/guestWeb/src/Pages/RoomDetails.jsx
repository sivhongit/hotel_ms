import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useSearch } from '../context/SearchContext'
import { useBooking } from '../context/BookingContext'
import { api } from '../utils/api'

export default function RoomDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated, user } = useAuth()
  const { searchParams } = useSearch()
  const { addBooking } = useBooking()

  const [room, setRoom] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [checkIn, setCheckIn] = useState(searchParams.checkIn || new Date().toISOString().split('T')[0])
  const [checkOut, setCheckOut] = useState(() => {
    if (searchParams.checkOut) return searchParams.checkOut
    const today = new Date()
    today.setDate(today.getDate() + 2)
    return today.toISOString().split('T')[0]
  })
  const [guests, setGuests] = useState(searchParams.guests || 2)
  const [activeImage, setActiveImage] = useState(0)
  const [showBookingModal, setShowBookingModal] = useState(false)
  const [bookingSubmitting, setBookingSubmitting] = useState(false)

  // Fetch room details from backend
  useEffect(() => {
    const fetchRoom = async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await api.dashboard.getRoomById(Number(id))
        if (!data) {
          setError('Room not found')
          return
        }
        setRoom({
          ...data,
          images: data.images && data.images.length > 0 ? data.images : [
            'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1200&q=80',
            'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1200&q=80',
            'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&q=80',
            'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=1200&q=80'
          ],
          bed: data.bedConfiguration || (data.bedCount === 1 ? '1 King Bed' : `${data.bedCount} Queen Beds`),
          maxGuests: data.maxOccupancy || 3,
          amenities: Array.isArray(data.amenities)
            ? data.amenities
              .map(item => typeof item === 'string' ? item : item?.name || item?.label)
              .filter(Boolean)
              .map(name => ({ icon: 'bi bi-check-circle', name }))
            : []
        })
      } catch (err) {
        console.error('Failed to fetch room:', err)
        setError('Failed to load room details. Please try again later.')
      } finally {
        setLoading(false)
      }
    }
    fetchRoom()
  }, [id])

  const nights = Math.max(1, Math.ceil((new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24)))
  const pricePerNight = room ? parseFloat(room.pricePerNight) : 0
  const subtotal = pricePerNight * nights
  const taxes = subtotal * 0.1
  const totalPrice = subtotal + taxes

  const handleBookNow = (e) => {
    e.preventDefault()
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/rooms/${id}` } })
      return
    }
    setShowBookingModal(true)
  }

  // Create the reservation using the guest profile linked to the account.
  const confirmReservation = async () => {
    if (!user?.guestId) {
      setError('Your account does not have a guest profile yet. Please sign out and sign in again.')
      setShowBookingModal(false)
      return
    }

    setBookingSubmitting(true)
    try {
      const bookingData = {
        roomId: Number(room.id),
        checkIn,
        checkOut,
        guestCount: guests,
      }

      const booking = await addBooking(bookingData)

      setShowBookingModal(false)
      navigate('/booking-confirmation', { state: { booking: { ...booking, roomName: room.roomTypeName, roomImage: room.images[0], guests, pricePerNight, totalPrice } } })
    } catch (err) {
      console.error('Booking failed:', err)
      alert(err.message || 'Failed to create booking. Please try again.')
    } finally {
      setBookingSubmitting(false)
    }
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
        <div className="text-center p-4">
          <i className="bi bi-exclamation-triangle fs-1 text-warning mb-3"></i>
          <h4 className="text-muted mb-2">{error}</h4>
          <button className="btn rounded-pill px-4 fw-semibold"
            style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e' }}
            onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!room) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ backgroundColor: '#fafafa' }}>
        <div className="text-center p-4">
          <i className="bi bi-search fs-1 text-muted mb-3"></i>
          <h4 className="text-muted mb-2">Room not found</h4>
          <Link to="/rooms" className="btn rounded-pill px-4 fw-semibold"
            style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e' }}>
            Browse Rooms
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-vh-100 pb-6" style={{ backgroundColor: '#fafafa' }}>
      {/* Breadcrumb Header */}
      <div className="bg-white border-bottom py-3">
        <div className="container px-4 px-lg-5">
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0 small">
              <li className="breadcrumb-item"><Link to="/" className="text-decoration-none text-muted">Home</Link></li>
              <li className="breadcrumb-item"><Link to="/rooms" className="text-decoration-none text-muted">Rooms</Link></li>
              <li className="breadcrumb-item active text-dark fw-medium" aria-current="page">{room.roomTypeName}</li>
            </ol>
          </nav>
        </div>
      </div>

      <div className="container px-4 px-lg-5 py-5">
        {/* Room Title & Rating */}
        <div className="row mb-4">
          <div className="col-lg-8">
            <span className="badge px-3 py-2 rounded-pill fw-medium mb-2" style={{ backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
              Luxury Accommodation
            </span>
            <h1 className="display-4 fw-bold mb-2" style={{ color: '#1a1a2e' }}>{room.roomTypeName}</h1>
            <div className="d-flex flex-wrap align-items-center gap-3 text-muted">
              <span><i className="bi bi-door-open me-1"></i>Room {room.roomNumber}</span>
              <span>•</span>
              <span><i className="bi bi-layers me-1"></i>Floor {room.floor ?? '—'}</span>
              <span>•</span>
              <span><i className="bi bi-people me-1"></i>Up to {room.maxGuests} guests</span>
            </div>
          </div>
          <div className="col-lg-4 text-lg-end mt-3 mt-lg-0">
            <div className="d-inline-block text-start">
              <span className="text-muted small d-block">Starting from</span>
              <span className="display-5 fw-bold" style={{ color: '#c9a84c' }}>${room.pricePerNight}</span>
              <span className="text-muted"> / night</span>
            </div>
          </div>
        </div>

        {/* Gallery */}
        <div className="row g-3 mb-5">
          <div className="col-lg-8">
            <div className="position-relative rounded-4 overflow-hidden shadow-sm" style={{ height: '420px' }}>
              <img src={room.images[activeImage]} alt={room.roomTypeName} className="w-100 h-100 object-fit-cover" />
            </div>
          </div>
          <div className="col-lg-4">
            <div className="d-flex flex-column gap-3 h-100">
              {room.images.map((img, idx) => (
                <div
                  key={idx}
                  className={`rounded-3 overflow-hidden shadow-sm cursor-pointer position-relative ${activeImage === idx ? 'border-2' : ''}`}
                  style={{ height: '128px', borderColor: '#c9a84c !important', cursor: 'pointer' }}
                  onClick={() => setActiveImage(idx)}
                >
                  <img src={img} alt="" className="w-100 h-100 object-fit-cover" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Details & Booking Sidebar */}
        <div className="row g-5">
          {/* Left Details */}
          <div className="col-lg-8">
            {/* Overview */}
            <div className="bg-white p-4 p-lg-5 rounded-4 shadow-sm mb-4 border border-light">
              <h3 className="fw-bold mb-3" style={{ color: '#1a1a2e' }}>About this room</h3>
              <p className="text-muted mb-4" style={{ lineHeight: '1.8' }}>{room.description || `A comfortable ${room.roomTypeName.toLowerCase()} with modern amenities.`}</p>
              <div className="row g-3 pt-3 border-top">
                <div className="col-md-6">
                  <div className="d-flex align-items-center gap-3">
                    <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '48px', height: '48px', backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                      <i className="bi bi-door-open fs-4"></i>
                    </div>
                    <div>
                      <h6 className="fw-bold mb-0" style={{ color: '#1a1a2e' }}>Room Size</h6>
                      <small className="text-muted">Room {room.roomNumber}</small>
                    </div>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="d-flex align-items-center gap-3">
                    <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '48px', height: '48px', backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                      <i className="bi bi-moon-stars fs-4"></i>
                    </div>
                    <div>
                      <h6 className="fw-bold mb-0" style={{ color: '#1a1a2e' }}>Bed Type</h6>
                      <small className="text-muted">{room.bed}</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Amenities */}
            <div className="bg-white p-4 p-lg-5 rounded-4 shadow-sm mb-4 border border-light">
              <h3 className="fw-bold mb-4" style={{ color: '#1a1a2e' }}>Room Amenities</h3>
              <div className="row g-4">
                {room.amenities.map((amenity, idx) => (
                  <div key={idx} className="col-6 col-md-4">
                    <div className="d-flex align-items-center gap-3">
                      <i className={`${amenity.icon} fs-4`} style={{ color: '#c9a84c' }}></i>
                      <span className="text-muted small fw-medium">{amenity.name}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* House Rules & Policies */}
            <div className="bg-white p-4 p-lg-5 rounded-4 shadow-sm border border-light">
              <h3 className="fw-bold mb-4" style={{ color: '#1a1a2e' }}>Hotel Policies</h3>
              <div className="row g-4">
                <div className="col-md-6">
                  <h6 className="fw-bold mb-2" style={{ color: '#1a1a2e' }}>Check-in & Check-out</h6>
                  <p className="text-muted small mb-1">Check-in: 3:00 PM - 11:00 PM</p>
                  <p className="text-muted small mb-0">Check-out: 11:00 AM</p>
                </div>
                <div className="col-md-6">
                  <h6 className="fw-bold mb-2" style={{ color: '#1a1a2e' }}>Cancellation Policy</h6>
                  <p className="text-muted small mb-0">Free cancellation up to 24 hours before check-in date. After that, cancel up to 24 hours before check-in to get a full refund.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Booking Sidebar */}
          <div className="col-lg-4">
            <div className="sticky-top" style={{ top: '100px' }}>
              <div className="bg-white p-4 p-lg-5 rounded-4 shadow-sm border border-light">
                <div className="d-flex justify-content-between align-items-center mb-4">
                  <div>
                    <span className="display-6 fw-bold" style={{ color: '#c9a84c' }}>${room.pricePerNight}</span>
                    <span className="text-muted"> / night</span>
                  </div>
                  <span className="badge bg-success-subtle text-success">{room.status}</span>
                </div>

                <form onSubmit={handleBookNow} noValidate>
                  {/* Check-in / Check-out */}
                  <div className="mb-3">
                    <label className="form-label fw-medium text-dark small">Check-in Date</label>
                    <input
                      type="date"
                      className="form-control rounded-3"
                      value={checkIn}
                      onChange={(e) => setCheckIn(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-medium text-dark small">Check-out Date</label>
                    <input
                      type="date"
                      className="form-control rounded-3"
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      min={checkIn}
                      required
                    />
                  </div>

                  {/* Guests */}
                  <div className="mb-4">
                    <label className="form-label fw-medium text-dark small">Guests</label>
                    <select
                      className="form-select rounded-3"
                      value={guests}
                      onChange={(e) => setGuests(parseInt(e.target.value))}
                    >
                      {[...Array(room.maxGuests)].map((_, i) => (
                        <option key={i + 1} value={i + 1}>
                          {i + 1} Guest{i > 0 ? 's' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Price Calculation Breakdown */}
                  <div className="bg-light p-3 rounded-3 mb-4">
                    <div className="d-flex justify-content-between mb-2 small text-muted">
                      <span>${room.pricePerNight} × {nights} nights</span>
                      <span>${subtotal.toFixed(2)}</span>
                    </div>
                    <div className="d-flex justify-content-between mb-2 small text-muted">
                      <span>Taxes & Fees (10%)</span>
                      <span>${taxes.toFixed(2)}</span>
                    </div>
                    <hr className="my-2" />
                    <div className="d-flex justify-content-between fw-bold text-dark">
                      <span>Total</span>
                      <span style={{ color: '#c9a84c' }}>${totalPrice.toFixed(2)}</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn w-100 py-3 rounded-pill fw-semibold shadow-sm"
                    style={{ backgroundColor: '#1a1a2e', borderColor: '#1a1a2e', color: '#fff' }}
                  >
                    Reserve Now
                  </button>
                </form>

                <p className="text-center text-muted small mt-3 mb-0">You won't be charged yet</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal / Reservation Form */}
      {showBookingModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content rounded-4 border-0 shadow-lg">
              <div className="modal-header border-0 pb-0">
                <h4 className="modal-title fw-bold" style={{ color: '#1a1a2e' }}>Complete Your Reservation</h4>
                <button type="button" className="btn-close" onClick={() => setShowBookingModal(false)}></button>
              </div>
              <div className="modal-body p-4">
                <div className="row g-4">
                  {/* Reservation Summary */}
                  <div className="col-md-6">
                    <h6 className="fw-bold mb-3" style={{ color: '#1a1a2e' }}>Booking Summary</h6>
                    <div className="d-flex gap-3 p-3 bg-light rounded-3 mb-3">
                      <img src={room.images[0]} alt={room.roomTypeName} className="rounded-3" style={{ width: '80px', height: '80px', objectFit: 'cover' }} />
                      <div>
                        <h6 className="fw-bold mb-1" style={{ color: '#1a1a2e' }}>{room.roomTypeName}</h6>
                        <small className="text-muted d-block">{checkIn} to {checkOut}</small>
                        <small className="text-muted">{guests} Guest{guests > 1 ? 's' : ''} • {nights} Night{nights > 1 ? 's' : ''}</small>
                      </div>
                    </div>
                    <div className="bg-light p-3 rounded-3">
                      <div className="d-flex justify-content-between mb-2 small">
                        <span>Room Rate</span>
                        <span>${subtotal.toFixed(2)}</span>
                      </div>
                      <div className="d-flex justify-content-between mb-2 small">
                        <span>Taxes & Fees</span>
                        <span>${taxes.toFixed(2)}</span>
                      </div>
                      <hr className="my-2" />
                      <div className="d-flex justify-content-between fw-bold">
                        <span>Total Amount</span>
                        <span style={{ color: '#c9a84c' }}>${totalPrice.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Payment & Guest Info */}
                  <div className="col-md-6">
                    <h6 className="fw-bold mb-3" style={{ color: '#1a1a2e' }}>Reservation Details</h6>
                    <div className="mb-3">
                      <label className="form-label small fw-medium">Logged in as</label>
                      <input type="text" className="form-control form-control-sm bg-light" value={`${user?.username || ''} (${user?.email})`} readOnly />
                    </div>
                    <p className="text-muted small mb-0">Payment is not collected online. Your reservation will be recorded as unpaid.</p>
                  </div>
                </div>
              </div>
              <div className="modal-footer border-0 pt-0">
                <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setShowBookingModal(false)}>Cancel</button>
                <button type="button" className="btn rounded-pill px-5 fw-semibold" style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e' }} onClick={confirmReservation} disabled={bookingSubmitting}>
                  {bookingSubmitting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                      Processing...
                    </>
                  ) : (
                    'Confirm Reservation'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}