export default function Facilities() {
  const facilities = [
    { title: 'Swimming Pool', icon: 'bi bi-water', description: 'Infinity pool overlooking city skyline.' },
    { title: 'Fitness Center', icon: 'bi bi-heart-pulse', description: 'State of the art gym equipment available 24/7.' },
    { title: 'Luxury Spa', icon: 'bi bi-flower1', description: 'Rejuvenating massage and wellness treatments.' },
    { title: 'Fine Dining', icon: 'bi bi-cup-straw', description: 'Award winning restaurant and lounge bar.' }
  ]

  return (
    <div className="min-vh-100" style={{ backgroundColor: '#fafafa' }}>
      <section className="py-5 py-lg-6 position-relative text-white text-center" style={{
        backgroundImage: 'linear-gradient(rgba(26, 26, 46, 0.8), rgba(26, 26, 46, 0.9)), url("https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=1920&q=80")',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}>
        <div className="container px-4">
          <h1 className="display-3 fw-bold mb-3">Hotel Facilities</h1>
          <p className="lead text-white-50">World-class amenities designed for your comfort and relaxation</p>
        </div>
      </section>

      <section className="py-5">
        <div className="container px-4">
          <div className="row g-4">
            {facilities.map((fac, idx) => (
              <div key={idx} className="col-md-6 col-lg-3">
                <div className="bg-white p-4 rounded-4 shadow-sm text-center h-100 border border-light">
                  <div className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3" style={{ width: '60px', height: '60px', backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                    <i className={`${fac.icon} fs-3`}></i>
                  </div>
                  <h5 className="fw-bold mb-2" style={{ color: '#1a1a2e' }}>{fac.title}</h5>
                  <p className="text-muted small mb-0">{fac.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}