import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSearch } from '../context/SearchContext'

export default function Home() {
  const navigate = useNavigate()
  const { searchParams, updateSearchParams } = useSearch()
  const [checkIn, setCheckIn] = useState(searchParams.checkIn || '')
  const [checkOut, setCheckOut] = useState(searchParams.checkOut || '')
  const [guests, setGuests] = useState(searchParams.guests || 2)
  const [rooms, setRooms] = useState(searchParams.rooms || 1)
  const [errors, setErrors] = useState({})

  const today = new Date().toISOString().split('T')[0]
  const tomorrowDate = new Date(today)
  tomorrowDate.setDate(tomorrowDate.getDate() + 1)
  const tomorrow = tomorrowDate.toISOString().split('T')[0]

  const minCheckIn = today
  const minCheckOut = checkIn || tomorrow

  const validateAndSearch = (e) => {
    e.preventDefault()
    const newErrors = {}

    if (!checkIn) {
      newErrors.checkIn = 'Check-in date is required'
    }
    if (!checkOut) {
      newErrors.checkOut = 'Check-out date is required'
    }
    if (checkIn && checkOut && new Date(checkIn) >= new Date(checkOut)) {
      newErrors.checkOut = 'Check-out must be after check-in'
    }
    if (guests < 1) {
      newErrors.guests = 'At least 1 guest required'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setErrors({})
    const params = { checkIn, checkOut, guests, rooms }
    updateSearchParams(params)
    navigate('/search')
  }

  const handleDateChange = (field, value) => {
    if (field === 'checkIn') {
      setCheckIn(value)
      if (value && new Date(value) >= new Date(checkOut || tomorrow)) {
        const nextDay = new Date(value)
        nextDay.setDate(nextDay.getDate() + 1)
        setCheckOut(nextDay.toISOString().split('T')[0])
      }
    } else {
      setCheckOut(value)
    }
    setErrors(prev => ({ ...prev, [field]: '' }))
  }

  const incrementGuests = () => setGuests(prev => Math.min(prev + 1, 10))
  const decrementGuests = () => setGuests(prev => Math.max(prev - 1, 1))
  const incrementRooms = () => setRooms(prev => Math.min(prev + 1, 5))
  const decrementRooms = () => setRooms(prev => Math.max(prev - 1, 1))

  const features = [
    {
      icon: 'bi bi-gem',
      title: 'Luxury Rooms & Suites',
      description: ''
    },
    {
      icon: 'bi bi-cup-hot',
      title: 'Fine Dining Restaurant',
      description: ''
    },
    {
      icon: 'bi bi-water',
      title: 'Infinity Pool & Spa',
      description: ''
    },
    {
      icon: 'bi bi-headset',
      title: '24/7 Front Desk',
      description: ''
    }
  ]

  return (
    <div className="min-vh-100" style={{ backgroundColor: '#fafafa' }}>
      {/* Hero Section */}
      <section className="hero-section position-relative" style={{
        backgroundImage: 'linear-gradient(90deg, rgba(23,52,81,0.96) 0%, rgba(23,52,81,0.86) 45%, rgba(23,52,81,0.08) 100%), url("https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1920&q=80")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
        minHeight: '520px',
        display: 'flex',
        alignItems: 'center',
        paddingBottom: '70px'
      }}>
        <div className="container px-4 px-lg-5">
          <div className="row">
            <div className="col-lg-6">
              <div className="text-white">
                <span className="badge px-3 py-2 rounded-pill mb-3" style={{ backgroundColor: 'rgba(216, 182, 106, 0.18)', color: '#e3c783', letterSpacing: '1px' }}>
                  Luxury Hotels &amp; Resorts
                </span>
                <h1 className="fw-bold mb-3" style={{ lineHeight: 1.08, fontFamily: 'Libre Baskerville, serif', fontSize: 'clamp(2.7rem, 5vw, 4.25rem)' }}>
                  Experience<br />True <span style={{ color: '#d8b66a' }}>Luxury</span>
                </h1>
                <p className="lead mb-0" style={{ color: 'rgba(255,255,255,0.88)' }}>
                  Stay in comfort. Feel at home.
                </p>
              </div>
            </div>
          </div>

          <div className="row mt-5">
            <div className="col-12">
              {/* Search Form */}
              <div className="search-card p-3 p-lg-4 rounded-3" style={{
                backgroundColor: 'rgba(255, 255, 255, 0.98)',
                backdropFilter: 'blur(10px)',
                boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
                border: '1px solid rgba(255,255,255,0.3)'
              }}>
                <form onSubmit={validateAndSearch} noValidate>
                  <div className="row g-3 align-items-end">
                    {/* Check-in */}
                    <div className="col-md-3">
                      <label htmlFor="checkIn" className="form-label fw-medium text-dark mb-2">Check-in</label>
                      <div className="position-relative">
                        <i className="bi bi-calendar position-absolute top-50 inset-s-0 translate-middle-y ms-3 text-muted"></i>
                        <input
                          type="date"
                          id="checkIn"
                          name="checkIn"
                          className={`form-control form-control-lg ps-5 rounded-3 ${errors.checkIn ? 'is-invalid' : ''}`}
                          min={minCheckIn}
                          value={checkIn}
                          onChange={(e) => handleDateChange('checkIn', e.target.value)}
                          required
                        />
                        {errors.checkIn && <div className="invalid-feedback d-block">{errors.checkIn}</div>}
                      </div>
                    </div>

                    {/* Check-out */}
                    <div className="col-md-3">
                      <label htmlFor="checkOut" className="form-label fw-medium text-dark mb-2">Check-out</label>
                      <div className="position-relative">
                        <i className="bi bi-calendar-check position-absolute top-50 inset-s-0 translate-middle-y ms-3 text-muted"></i>
                        <input
                          type="date"
                          id="checkOut"
                          name="checkOut"
                          className={`form-control form-control-lg ps-5 rounded-3 ${errors.checkOut ? 'is-invalid' : ''}`}
                          min={minCheckOut}
                          value={checkOut}
                          onChange={(e) => handleDateChange('checkOut', e.target.value)}
                          required
                        />
                        {errors.checkOut && <div className="invalid-feedback d-block">{errors.checkOut}</div>}
                      </div>
                    </div>

                    {/* Guests */}
                    <div className="col-md-2">
                      <label className="form-label fw-medium text-dark mb-2">Guests</label>
                      <div className="input-group input-group-lg rounded-3">
                        <button
                          type="button"
                          className="btn btn-outline-secondary rounded-start-3"
                          onClick={decrementGuests}
                          style={{ borderColor: '#dee2e6', color: '#1a1a2e' }}
                          aria-label="Decrease guests"
                        >
                          <i className="bi bi-dash"></i>
                        </button>
                        <input
                          type="number"
                          className="form-control text-center fw-bold"
                          value={guests}
                          onChange={(e) => setGuests(Math.max(1, Math.min(10, parseInt(e.target.value) || 1)))}
                          min="1"
                          max="10"
                          readOnly
                          style={{ borderColor: '#dee2e6' }}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-secondary rounded-end-3"
                          onClick={incrementGuests}
                          style={{ borderColor: '#dee2e6', color: '#1a1a2e' }}
                          aria-label="Increase guests"
                        >
                          <i className="bi bi-plus"></i>
                        </button>
                      </div>
                    </div>

                    {/* Rooms */}
                    <div className="col-md-2">
                      <label className="form-label fw-medium text-dark mb-2">Rooms</label>
                      <div className="input-group input-group-lg rounded-3">
                        <button
                          type="button"
                          className="btn btn-outline-secondary rounded-start-3"
                          onClick={decrementRooms}
                          style={{ borderColor: '#dee2e6', color: '#1a1a2e' }}
                          aria-label="Decrease rooms"
                        >
                          <i className="bi bi-dash"></i>
                        </button>
                        <input
                          type="number"
                          className="form-control text-center fw-bold"
                          value={rooms}
                          onChange={(e) => setRooms(Math.max(1, Math.min(5, parseInt(e.target.value) || 1)))}
                          min="1"
                          max="5"
                          readOnly
                          style={{ borderColor: '#dee2e6' }}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-secondary rounded-end-3"
                          onClick={incrementRooms}
                          style={{ borderColor: '#dee2e6', color: '#1a1a2e' }}
                          aria-label="Increase rooms"
                        >
                          <i className="bi bi-plus"></i>
                        </button>
                      </div>
                    </div>

                    {/* Search Button */}
                    <div className="col-md-2">
                      <button
                        type="submit"
                        className="btn w-100 py-3 rounded-3 fw-semibold"
                        style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e', fontSize: '1.1rem' }}
                      >
                        <i className="bi bi-search me-2"></i>Search
                      </button>
                    </div>
                  </div>
                </form>

              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-4" style={{ backgroundColor: '#fff' }}>
        <div className="container px-4 px-lg-5">
          <div className="row g-3">
            {features.map((feature, index) => (
              <div key={index} className="col-md-6 col-lg-3">
                <div className="d-flex align-items-center justify-content-center gap-3 py-2">
                  <i className={`${feature.icon} fs-4`} style={{ color: '#173451' }}></i>
                  <h6 className="fw-semibold mb-0" style={{ color: '#173451', fontSize: '0.82rem' }}>
                    {feature.title}
                  </h6>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Signature Rooms */}
      <section className="py-5 py-lg-6" style={{ backgroundColor: '#fbfaf7' }}>
        <div className="container px-4 px-lg-5">
          <div className="d-flex justify-content-between align-items-end mb-4">
            <div>
              <p className="text-uppercase fw-semibold mb-2 small" style={{ color: '#b38b3d', letterSpacing: '2px' }}>Accommodations</p>
              <h2 className="fw-bold mb-2" style={{ color: '#173451', fontFamily: 'Libre Baskerville, serif', fontSize: 'clamp(2rem, 4vw, 3rem)' }}>Signature Rooms &amp; Suites</h2>
              <p className="text-muted mb-0">Sunlit coastal sanctuaries crafted with natural limestone, warm linen, and private terraces overlooking the bay.</p>
            </div>
            <Link to="/rooms" className="text-decoration-none fw-semibold small text-nowrap ms-4" style={{ color: '#b38b3d' }}>
              View All 18 Suites <i className="bi bi-arrow-right ms-1"></i>
            </Link>
          </div>

          <div className="row g-4">
            {[
              {
                name: 'Oceanfront Suite',
                price: '$480',
                image: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=900&q=80',
                details: '84 m² · 2 Guests · King Bed · Private Terrace',
                description: 'Panoramic floor-to-ceiling sea views paired with a deep soaking tub.'
              },
              {
                name: 'Garden Villa',
                price: '$640',
                image: 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=900&q=80',
                details: '112 m² · 4 Guests · King Bed · Garden Pool',
                description: 'Secluded courtyard sanctuary framed by palms, outdoor rain shower, and heated stone pool.'
              },
              {
                name: 'Panoramic King',
                price: '$380',
                image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=900&q=80',
                details: '58 m² · 2 Guests · King Bed · Cliff View',
                description: 'Quiet upper-floor retreat with brushed oak, ocean-facing balcony, and artisan bath.'
              }
            ].map(room => (
              <div key={room.name} className="col-md-6 col-lg-4">
                <article className="card h-100 border-0 rounded-3 overflow-hidden shadow-sm" style={{ backgroundColor: '#fff' }}>
                  <img src={room.image} alt={room.name} className="card-img-top" style={{ height: '260px', objectFit: 'cover' }} />
                  <div className="card-body p-4 d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <h3 className="h5 fw-bold mb-0" style={{ color: '#173451', fontFamily: 'Libre Baskerville, serif' }}>{room.name}</h3>
                      <span className="fw-bold small" style={{ color: '#173451' }}>{room.price}<small className="text-muted fw-normal">/night</small></span>
                    </div>
                    <p className="text-muted small mb-2">{room.details}</p>
                    <p className="text-muted small grow">{room.description}</p>
                    <div className="d-flex justify-content-between align-items-center pt-3 border-top">
                      <small className="text-muted">Breakfast included</small>
                      <Link to="/rooms" className="btn btn-sm rounded-2 fw-semibold px-3" style={{ backgroundColor: '#d8b66a', borderColor: '#d8b66a', color: '#173451' }}>Reserve Suite</Link>
                    </div>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Resort Experience */}
      <section className="py-5 py-lg-6" style={{ backgroundColor: '#fbfaf7' }}>
        <div className="container px-4 px-lg-5">
          <div className="row g-4 align-items-stretch">
            <div className="col-lg-7">
              <div className="position-relative h-100 overflow-hidden rounded-3" style={{ minHeight: '360px' }}>
                <img
                  src="https://images.unsplash.com/photo-1575429198097-0414ec08e8cd?w=1200&q=80"
                  alt="Infinity pool and thermal spa"
                  className="w-100 h-100"
                  style={{ objectFit: 'cover', position: 'absolute', inset: 0 }}
                />
                <div className="position-absolute bottom-0 inset-s-0 w-100 p-4 p-lg-5 text-white" style={{ background: 'linear-gradient(transparent, rgba(23,52,81,0.95))' }}>
                  <p className="text-uppercase small mb-2" style={{ color: '#d8b66a', letterSpacing: '2px' }}>Wellness &amp; Leisure</p>
                  <h2 className="h2 fw-bold mb-0" style={{ fontFamily: 'Libre Baskerville, serif' }}>Horizon Infinity Pool &amp; Thermal Spa</h2>
                </div>
              </div>
            </div>
            <div className="col-lg-5">
              <div className="rounded-3 overflow-hidden mb-4">
                <img
                  src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=900&q=80"
                  alt="Candlelit resort dining"
                  className="w-100"
                  style={{ height: '180px', objectFit: 'cover' }}
                />
              </div>
              <div>
                <p className="text-uppercase fw-semibold small mb-2" style={{ color: '#b38b3d', letterSpacing: '2px' }}>Culinary &amp; Sanctuary</p>
                <h2 className="fw-bold mb-3" style={{ color: '#173451', fontFamily: 'Libre Baskerville, serif', lineHeight: 1.15 }}>Designed around<br />unhurried coastal living</h2>
                <p className="text-muted">Begin mornings with your terrace, spend afternoons beside the heated saltwater pool, and dine on line-caught Mediterranean dishes at Saltfin &amp; Salt.</p>
                <Link to="/facilities" className="btn rounded-3 fw-semibold px-4 py-2" style={{ backgroundColor: '#173451', borderColor: '#173451', color: '#fff' }}>
                  Explore Resort Experiences
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}