import { useState, useEffect, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../utils/api'

export default function Rooms() {
  const [searchParams] = useSearchParams()
  const [priceRange, setPriceRange] = useState(600)
  const [selectedType, setSelectedType] = useState(searchParams.get('type') || 'all')
  const [sortBy, setSortBy] = useState('recommended')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [allRooms, setAllRooms] = useState([])

  useEffect(() => {
    const fetchRooms = async () => {
      setLoading(true)
      setError(null)
      try {
        const roomsData = await api.dashboard.getRooms()
        const enhancedRooms = roomsData
          .filter(room => room.status !== 'MAINTENANCE')
          .map(room => ({
            id: room.id,
            roomNumber: room.roomNumber,
            name: room.roomTypeName,
            type: room.roomTypeName.toLowerCase().includes('suite') ? 'suite' :
                  room.roomTypeName.toLowerCase().includes('deluxe') ? 'deluxe' : 'standard',
            price: room.pricePerNight,
            description: room.description || `A comfortable ${room.roomTypeName.toLowerCase()} with modern amenities.`,
            image: room.images?.[0] || 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&q=80',
            status: room.status,
            floor: room.floor,
            bedCount: room.bedCount,
            bedConfiguration: room.bedConfiguration,
            maxOccupancy: room.maxOccupancy,
            amenities: Array.isArray(room.amenities)
              ? room.amenities.map(item => typeof item === 'string' ? item : item?.name || item?.label).filter(Boolean)
              : [],
          }))

        setAllRooms(enhancedRooms)
      } catch (err) {
        console.error('Failed to fetch rooms:', err)
        setError('Failed to load rooms. Please try again later.')
      } finally {
        setLoading(false)
      }
    }
    fetchRooms()
  }, [])

  const filteredRooms = useMemo(() => {
    return allRooms.filter(room => {
      const price = parseFloat(room.price)
      if (!Number.isFinite(price) || price > priceRange) return false
      if (selectedType !== 'all' && room.type !== selectedType) return false
      if (searchQuery.trim() && !room.name.toLowerCase().includes(searchQuery.toLowerCase()) && !room.description.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false
      }
      return true
    }).sort((a, b) => {
      const priceA = parseFloat(a.price)
      const priceB = parseFloat(b.price)
      if (sortBy === 'price-low') return priceA - priceB
      if (sortBy === 'price-high') return priceB - priceA
      return 0
    })
  }, [allRooms, priceRange, selectedType, sortBy, searchQuery])

  if (loading) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ backgroundColor: '#fafafa' }}>
        <div className="spinner-border text-warning" role="status" style={{ width: '3rem', height: '3rem' }}>
          <span className="visually-hidden">Loading rooms...</span>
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

  return (
    <div className="min-vh-100" style={{ backgroundColor: '#fafafa' }}>
      {/* Page Header */}
      <section className="py-5 position-relative text-center" style={{
        backgroundImage: 'linear-gradient(rgba(26, 26, 46, 0.8), rgba(26, 26, 46, 0.9)), url("https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1920&q=80")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        minHeight: '220px',
        display: 'flex',
        alignItems: 'center'
      }}>
        <div className="container px-4 px-lg-5">
          <h1 className="display-5 fw-bold mb-2 text-white" style={{ fontFamily: 'Libre Baskerville, serif' }}>Our Rooms</h1>
          <p className="mb-0 small" style={{ color: 'rgba(255,255,255,0.75)' }}>Home &gt; Rooms</p>
        </div>
      </section>

      {/* Rooms Content */}
      <section className="py-5 py-lg-6">
        <div className="container px-4 px-lg-5">
          <div className="row g-4">
            {/* Sidebar Filters */}
            <div className="col-lg-3">
              <div className="p-4 rounded-3 bg-white shadow-sm border border-light">
                <h5 className="fw-bold mb-4" style={{ color: '#1a1a2e' }}>Filter Rooms</h5>

                {/* Search by keyword */}
                <div className="mb-4">
                  <label className="form-label fw-medium text-dark small">Search</label>
                  <div className="position-relative">
                    <i className="bi bi-search position-absolute top-50 inset-s-0 translate-middle-y ms-3 text-muted"></i>
                    <input
                      type="text"
                      className="form-control ps-5 rounded-3"
                      placeholder="Room name..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>

                {/* Room Type */}
                <div className="mb-4">
                  <label className="form-label fw-medium text-dark small">Room Type</label>
                  <div className="d-flex flex-column gap-2">
                    {[
                      { id: 'all', label: 'All Rooms' },
                      { id: 'standard', label: 'Standard Rooms' },
                      { id: 'deluxe', label: 'Deluxe Rooms' },
                      { id: 'suite', label: 'Suites' }
                    ].map(type => (
                      <div key={type.id} className="form-check">
                        <input
                          type="radio"
                          className="form-check-input"
                          id={`type-${type.id}`}
                          name="roomType"
                          checked={selectedType === type.id}
                          onChange={() => setSelectedType(type.id)}
                          style={{ accentColor: '#c9a84c' }}
                        />
                        <label className="form-check-label text-muted small" htmlFor={`type-${type.id}`}>
                          {type.label}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Price Range */}
                <div className="mb-4">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <label className="form-label fw-medium text-dark small mb-0">Max Price</label>
                    <span className="fw-bold" style={{ color: '#c9a84c' }}>${priceRange}</span>
                  </div>
                  <input
                    type="range"
                    className="form-range"
                    min="100"
                    max="600"
                    step="50"
                    value={priceRange}
                    onChange={(e) => setPriceRange(parseInt(e.target.value))}
                    style={{ accentColor: '#c9a84c' }}
                  />
                  <div className="d-flex justify-content-between text-muted small mt-1">
                    <span>$100</span>
                    <span>$600+</span>
                  </div>
                </div>

                {/* Reset Filters */}
                <button
                  onClick={() => {
                    setSelectedType('all')
                    setPriceRange(600)
                    setSearchQuery('')
                    setSortBy('recommended')
                  }}
                  className="btn btn-outline-secondary w-100 rounded-pill btn-sm"
                >
                  Reset Filters
                </button>
              </div>
            </div>

            {/* Room List */}
            <div className="col-lg-9">
              {/* Sort Bar */}
              <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 p-3 rounded-4 bg-white shadow-sm border border-light">
                <span className="text-muted small">
                  Showing <strong className="text-dark">{filteredRooms.length}</strong> rooms
                </span>
                <div className="d-flex align-items-center gap-2">
                  <label className="text-muted small mb-0">Sort by:</label>
                  <select
                    className="form-select form-select-sm rounded-pill border-0 bg-light px-3"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="recommended">Recommended</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                  </select>
                </div>
              </div>

              {/* Rooms Grid */}
              {filteredRooms.length === 0 ? (
                <div className="text-center py-5 bg-white rounded-4 shadow-sm">
                  <i className="bi bi-search fs-1 text-muted mb-3"></i>
                  <h4 className="text-muted mb-2">No rooms match your filters</h4>
                  <p className="text-muted small mb-4">Try adjusting your price range or room type selection.</p>
                  <button
                    onClick={() => {
                      setSelectedType('all')
                      setPriceRange(600)
                      setSearchQuery('')
                    }}
                    className="btn rounded-pill px-4 fw-semibold"
                    style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e' }}
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="row g-4">
                  {filteredRooms.map(room => (
                    <div key={room.id} className="col-md-6 col-xl-4">
                      <div className="card h-100 border-0 shadow-sm rounded-3 overflow-hidden">
                        <div className="position-relative">
                          <img
                            src={room.image}
                            alt={room.name}
                            className="card-img-top"
                            style={{ height: '180px', objectFit: 'cover' }}
                          />
                          <span className="position-absolute top-0 inset-e-0 m-3 badge px-3 py-2 rounded-pill fw-semibold" style={{ backgroundColor: 'rgba(26, 26, 46, 0.8)', color: '#fff' }}>
                            ${room.price} <small className="fw-normal">/ night</small>
                          </span>
                        </div>
                        <div className="card-body p-3 d-flex flex-column">
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <h5 className="card-title fw-bold mb-0" style={{ color: '#1a1a2e' }}>{room.name}</h5>
                            <span className="badge bg-success-subtle text-success">{room.status}</span>
                          </div>
                          <p className="card-text text-muted small mb-3 grow">{room.description}</p>

                          <div className="d-flex flex-wrap gap-1 mb-4">
                            {room.amenities.map((amenity, idx) => (
                              <span key={idx} className="badge bg-light text-muted fw-normal px-2 py-1 rounded-2 small">
                                {amenity}
                              </span>
                            ))}
                          </div>

                          <Link
                            to={`/rooms/${room.id}`}
                            className="btn w-100 rounded-3 fw-semibold py-2"
                            style={{ backgroundColor: '#173451', borderColor: '#173451', color: '#fff', fontSize: '0.82rem' }}
                          >
                            View Details & Book
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}