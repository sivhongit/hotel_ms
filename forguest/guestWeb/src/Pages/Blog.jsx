export default function Blog() {
  const posts = [
    { title: 'Top 10 Travel Destinations for 2027', date: 'Nov 25, 2026', image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80' },
    { title: 'Essential Tips for a Relaxing Hotel Stay', date: 'Nov 18, 2026', image: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=600&q=80' },
    { title: 'Exploring Local Culinary Experiences', date: 'Nov 10, 2026', image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80' }
  ]

  return (
    <div className="min-vh-100" style={{ backgroundColor: '#fafafa' }}>
      <section className="py-5 py-lg-6 position-relative text-white text-center" style={{
        backgroundImage: 'linear-gradient(rgba(26, 26, 46, 0.8), rgba(26, 26, 46, 0.9)), url("https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1920&q=80")',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}>
        <div className="container px-4">
          <h1 className="display-3 fw-bold mb-3">Latest News & Travel Guides</h1>
          <p className="lead text-white-50">Insights, travel inspiration, and hotel updates</p>
        </div>
      </section>

      <section className="py-5">
        <div className="container px-4">
          <div className="row g-4">
            {posts.map((post, idx) => (
              <div key={idx} className="col-md-4">
                <div className="bg-white rounded-4 overflow-hidden shadow-sm h-100 border border-light">
                  <img src={post.image} alt={post.title} className="w-100" style={{ height: '200px', objectFit: 'cover' }} />
                  <div className="p-4">
                    <small className="text-muted mb-2 d-block">{post.date}</small>
                    <h5 className="fw-bold mb-2" style={{ color: '#1a1a2e' }}>{post.title}</h5>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}