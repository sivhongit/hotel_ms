import { useState } from 'react'

export default function Contact() {
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' })
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    setSubmitted(true)
    setTimeout(() => setSubmitted(false), 3000)
  }

  return (
    <div className="min-vh-100" style={{ backgroundColor: '#fafafa' }}>
      <section className="py-5 py-lg-6 position-relative text-white text-center" style={{
        backgroundImage: 'linear-gradient(rgba(26, 26, 46, 0.8), rgba(26, 26, 46, 0.9)), url("https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=1920&q=80")',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}>
        <div className="container px-4">
          <h1 className="display-3 fw-bold mb-3">Contact Us</h1>
          <p className="lead text-white-50">We'd love to hear from you. Get in touch with our team.</p>
        </div>
      </section>

      <section className="py-5">
        <div className="container px-4">
          <div className="row g-5">
            <div className="col-lg-5">
              <h3 className="fw-bold mb-4" style={{ color: '#1a1a2e' }}>Get in Touch</h3>
              <p className="text-muted mb-5">Have questions about your booking or need assistance? Our team is here to help.</p>

              <div className="d-flex flex-column gap-4">
                <div className="d-flex gap-3">
                  <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '50px', height: '50px', backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                    <i className="bi bi-telephone fs-4"></i>
                  </div>
                  <div>
                    <h6 className="fw-bold mb-1" style={{ color: '#1a1a2e' }}>Call Us</h6>
                    <p className="text-muted mb-0">+1 (800) 123-4567</p>
                  </div>
                </div>
                <div className="d-flex gap-3">
                  <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '50px', height: '50px', backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                    <i className="bi bi-envelope fs-4"></i>
                  </div>
                  <div>
                    <h6 className="fw-bold mb-1" style={{ color: '#1a1a2e' }}>Email Us</h6>
                    <p className="text-muted mb-0">support@hotelshub.com</p>
                  </div>
                </div>
                <div className="d-flex gap-3">
                  <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '50px', height: '50px', backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                    <i className="bi bi-geo-alt fs-4"></i>
                  </div>
                  <div>
                    <h6 className="fw-bold mb-1" style={{ color: '#1a1a2e' }}>Visit Us</h6>
                    <p className="text-muted mb-0">123 Luxury Ave, New York, NY 10001</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-lg-7">
              <div className="bg-white p-4 p-lg-5 rounded-4 shadow-sm border border-light">
                <h3 className="fw-bold mb-4" style={{ color: '#1a1a2e' }}>Send Us a Message</h3>
                {submitted && (
                  <div className="alert alert-success rounded-3 mb-4" style={{ backgroundColor: '#f0fdf4', color: '#16a34a', border: 'none' }}>
                    <i className="bi bi-check-circle me-2"></i>Thank you for your message! We'll get back to you within 24 hours.
                  </div>
                )}
                <form onSubmit={handleSubmit}>
                  <div className="row g-3 mb-3">
                    <div className="col-md-6">
                      <input type="text" className="form-control rounded-3" placeholder="Your Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
                    </div>
                    <div className="col-md-6">
                      <input type="email" className="form-control rounded-3" placeholder="Email Address" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required />
                    </div>
                  </div>
                  <div className="mb-3">
                    <select className="form-select rounded-3" value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} required>
                      <option value="">Select Subject</option>
                      <option value="booking">Booking Inquiry</option>
                      <option value="modify">Modify Reservation</option>
                      <option value="cancel">Cancellation</option>
                      <option value="general">General Question</option>
                      <option value="feedback">Feedback</option>
                    </select>
                  </div>
                  <div className="mb-4">
                    <textarea className="form-control rounded-3" rows="5" placeholder="Your Message" value={formData.message} onChange={e => setFormData({...formData, message: e.target.value})} required></textarea>
                  </div>
                  <button type="submit" className="btn w-100 py-3 rounded-pill fw-semibold" style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e' }}>
                    Send Message
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}