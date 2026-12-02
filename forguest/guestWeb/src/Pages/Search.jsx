import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useSearch } from '../context/SearchContext'
import { api } from '../utils/api'

export default function Search() {
  const { searchParams, updateSearchParams } = useSearch()

  const [checkIn, setCheckIn] = useState(searchParams.checkIn || new Date().toISOString().split('T')[0])
  const [checkOut, setCheckOut] = useState(() => {
    if (searchParams.checkOut) return searchParams.checkOut
    const today = new Date()
    today.setDate(today.getDate() + 2)
    return today.toISOString().split('T')[0]
  })
  const [guests, setGuests] = useState(searchParams.guests || 2)
  const [maxPrice, setMaxPrice] = useState(600)
  const [selectedType, setSelectedType] = useState('all')
  const [allRooms, setAllRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.rooms.getAll()
      .then(rooms => {
        if (active) setAllRooms(rooms.filter(room => room.status !== 'MAINTENANCE'))
      })
      .catch(err => {
        if (active) setError(err.message || 'Could not load rooms')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const filteredRooms = useMemo(() => {
    return allRooms.filter(room => {
      const price = Number(room.pricePerNight)
      const type = room.roomTypeName?.toLowerCase().includes('suite') ? 'suite' :
        room.roomTypeName?.toLowerCase().includes('deluxe') ? 'deluxe' : 'standard'
      if (!Number.isFinite(price) || price > maxPrice) return false
      if (selectedType !== 'all' && type !== selectedType) return false
      return true
    })
  }, [allRooms, maxPrice, selectedType])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    updateSearchParams({ checkIn, checkOut, guests })
  }

  return (
    <div className="min-vh-100" style={{ backgroundColor: '#fafafa' }}>
      {/* Search Header Bar */}
      <section className="py-4 bg-white border-bottom shadow-sm">
        <div className="container px-4 px-lg-5">
          <form onSubmit={handleSearchSubmit} className="row g-3 align-items-center">
            <div className="col-md-3">
              <label className="form-label small fw-medium text-muted mb-1">Check-in</label>
              <input
                type="date"
                className="form-control form-control-sm"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-medium text-muted mb-1">Check-out</label>
              <input
                type="date"
                className="form-control form-control-sm"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-medium text-muted mb-1">Guests</label>
              <select
                className="form-select form-select-sm"
                value={guests}
                onChange={(e) => setGuests(parseInt(e.target.value))}
              >
                {[1, 2, 3, 4, 5].map(n => (
                  <option key={n} value={n}>{n} Guest{n > 1 ? 's' : ''}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3 d-flex align-items-end">
              <button
                type="submit"
                className="btn btn-sm w-100 fw-semibold py-2 rounded-pill"
                style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e' }}
              >
                <i className="bi bi-search me-1"></i>Update Search
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Results Section */}
      <section className="py-5">
        <div className="container px-4 px-lg-5">
          {loading && (
            <div className="text-center py-5" role="status">
              <span className="spinner-border text-warning"></span>
              <span className="visually-hidden">Loading rooms...</span>
            </div>
          )}
          {error && <div className="alert alert-danger" role="alert">{error}</div>}
          {!loading && !error && (
          <div className="row g-4">
            {/* Filters */}
            <div className="col-lg-3">
              <div className="p-4 bg-white rounded-4 shadow-sm border border-light">
                <h5 className="fw-bold mb-4" style={{ color: '#1a1a2e' }}>Filter Search</h5>

                <div className="mb-4">
                  <label className="form-label small fw-medium text-dark">Room Type</label>
                  {['all', 'standard', 'deluxe', 'suite'].map(type => (
                    <div key={type} className="form-check">
                      <input
                        type="radio"
                        className="form-check-input"
                        id={`search-type-${type}`}
                        name="searchType"
                        checked={selectedType === type}
                        onChange={() => setSelectedType(type)}
                        style={{ accentColor: '#c9a84c' }}
                      />
                      <label className="form-check-label small text-muted text-capitalize" htmlFor={`search-type-${type}`}>
                        {type === 'all' ? 'All Types' : type}
                      </label>
                    </div>
                  ))}
                </div>

                <div className="mb-4">
                  <div className="d-flex justify-content-between small mb-1">
                    <span className="fw-medium text-dark">Max Price</span>
                    <span className="fw-bold" style={{ color: '#c9a84c' }}>${maxPrice}</span>
                  </div>
                  <input
                    type="range"
                    className="form-range"
                    min="100"
                    max="600"
                    step="50"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(parseInt(e.target.value))}
                    style={{ accentColor: '#c9a84c' }}
                  />
                </div>
              </div>
            </div>

            {/* Results Grid */}
            <div className="col-lg-9">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <h4 className="fw-bold mb-0" style={{ color: '#1a1a2e' }}>
                  Rooms matching your filters ({filteredRooms.length})
                </h4>
                <span className="text-muted small">
                  {checkIn} to {checkOut} ({guests} guests)
                </span>
              </div>

              {filteredRooms.length === 0 ? (
                <div className="text-center py-5 bg-white rounded-4 shadow-sm">
                  <i className="bi bi-calendar-x fs-1 text-muted mb-3"></i>
                  <h5 className="text-muted mb-2">No rooms available for selected criteria</h5>
                  <p className="text-muted small mb-3">Try widening your price filter or changing dates.</p>
                </div>
              ) : (
                <div className="row g-4">
                  {filteredRooms.map(room => (
                    <div key={room.id} className="col-12">
                      <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
                        <div className="row g-0 align-items-center">
                          <div className="col-md-4">
                            <img src={room.images?.[0] || 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&q=80'} alt={room.roomTypeName} className="w-100 h-100 object-fit-cover" style={{ minHeight: '200px' }} />
                          </div>
                          <div className="col-md-8">
                            <div className="card-body p-4">
                              <div className="d-flex justify-content-between align-items-start mb-2">
                                <div>
                                  <h4 className="fw-bold mb-1" style={{ color: '#1a1a2e' }}>{room.roomTypeName} · Room {room.roomNumber}</h4>
                                  <div className="text-muted small mb-2">{room.maxOccupancy} guests · {room.bedConfiguration || `${room.bedCount} bed(s)`}</div>
                                </div>
                                <div className="text-end">
                                  <span className="display-6 fw-bold" style={{ color: '#c9a84c' }}>${room.pricePerNight}</span>
                                  <span className="text-muted small"> / night</span>
                                </div>
                              </div>
                              <p className="text-muted small mb-3">{room.description}</p>
                              <div className="d-flex justify-content-between align-items-center">
                                <span className="badge bg-light text-muted">{room.status}</span>
                                <Link
                                  to={`/rooms/${room.id}`}
                                  className="btn rounded-pill px-4 fw-semibold"
                                  style={{ backgroundColor: '#1a1a2e', borderColor: '#1a1a2e', color: '#fff' }}
                                >
                                  View Details & Book
                                </Link>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          )}
        </div>
      </section>
    </div>
  )
}