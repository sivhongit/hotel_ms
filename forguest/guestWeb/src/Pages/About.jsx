export default function About() {
  return (
    <div className="min-vh-100" style={{ backgroundColor: '#fafafa' }}>
      <section className="py-5 py-lg-6 position-relative text-white text-center" style={{
        backgroundImage: 'linear-gradient(rgba(26, 26, 46, 0.8), rgba(26, 26, 46, 0.9)), url("https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1920&q=80")',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}>
        <div className="container px-4">
          <h1 className="display-3 fw-bold mb-3">About HotelsHub</h1>
          <p className="lead text-white-50">Redefining hospitality with luxury, comfort, and exceptional service</p>
        </div>
      </section>

      <section className="py-5">
        <div className="container px-4">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <h2 className="fw-bold mb-4" style={{ color: '#1a1a2e' }}>Our Story</h2>
              <p className="text-muted lead mb-4">Founded with a vision to provide unforgettable hospitality experiences worldwide.</p>
              <p className="text-muted">At HotelsHub, we believe that true luxury lies in the details. From our carefully designed suites to our personalized guest services, every aspect of your stay is crafted with care.</p>
            </div>
            <div className="col-lg-6">
              <img src="https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80" alt="About HotelsHub" className="rounded-4 shadow-sm w-100" />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}