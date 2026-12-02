import { Link } from 'react-router-dom'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  const footerLinks = {
    quickLinks: [
      { label: 'Home', path: '/' },
      { label: 'About Us', path: '/about' },
      { label: 'Our Rooms', path: '/rooms' },
      { label: 'Facilities', path: '/facilities' },
      { label: 'Blog', path: '/blog' },
      { label: 'Contact', path: '/contact' }
    ],
    services: [
      { label: 'Room Booking', path: '/search' },
      { label: 'Special Offers', path: '/offers' },
      { label: 'Group Booking', path: '/group-booking' },
      { label: 'Event Spaces', path: '/events' },
      { label: 'Gift Cards', path: '/gift-cards' }
    ],
    support: [
      { label: 'FAQs', path: '/faq' },
      { label: 'Cancellation Policy', path: '/cancellation' },
      { label: 'Privacy Policy', path: '/privacy' },
      { label: 'Terms of Service', path: '/terms' },
      { label: 'Accessibility', path: '/accessibility' }
    ],
    contact: {
      address: '123 Luxury Avenue, Hotel District, HD 10001',
      phone: '+1 (555) 123-4567',
      email: 'info@hotelshub.com'
    }
  }

  const socialLinks = [
    { icon: 'bi-facebook', url: '#', label: 'Facebook' },
    { icon: 'bi-instagram', url: '#', label: 'Instagram' },
    { icon: 'bi-twitter', url: '#', label: 'Twitter' },
    { icon: 'bi-linkedin', url: '#', label: 'LinkedIn' },
    { icon: 'bi-youtube', url: '#', label: 'YouTube' }
  ]

  return (
    <footer className="footer pt-5 pb-4" style={{ backgroundColor: '#173451', color: '#fff' }}>
      <div className="container px-4 px-lg-5">
        <div className="row g-4 mb-5">
          <div className="col-lg-4 col-md-6">
            <Link to="/" className="d-inline-block mb-3 text-decoration-none">
              <span className="fw-bold fs-2" style={{ color: '#fff', fontFamily: 'Libre Baskerville, serif' }}>AuraStay</span>
            </Link>
            <p className="text-muted mb-3" style={{ lineHeight: 1.8 }}>
              Experience luxury and comfort at AuraStay. We provide exceptional
              hospitality services with world-class amenities and personalized care.
            </p>
            <div className="d-flex gap-3">
              {socialLinks.map(social => (
                <a
                  key={social.icon}
                  href={social.url}
                  className="text-muted"
                  style={{ fontSize: '1.25rem', transition: 'color 0.3s ease' }}
                  aria-label={social.label}
                  onMouseEnter={(e) => e.target.style.color = '#c9a84c'}
                  onMouseLeave={(e) => e.target.style.color = '#adb5bd'}
                >
                  <i className={`bi ${social.icon}`}></i>
                </a>
              ))}
            </div>
          </div>

          <div className="col-lg-2 col-md-6">
            <h5 className="fw-bold mb-3" style={{ color: '#fff' }}>Quick Links</h5>
            <ul className="list-unstyled">
              {footerLinks.quickLinks.map(link => (
                <li key={link.path} className="mb-2">
                  <Link to={link.path} className="text-muted text-decoration-none hover-gold transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-lg-2 col-md-6">
            <h5 className="fw-bold mb-3" style={{ color: '#fff' }}>Services</h5>
            <ul className="list-unstyled">
              {footerLinks.services.map(link => (
                <li key={link.path} className="mb-2">
                  <Link to={link.path} className="text-muted text-decoration-none hover-gold transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-lg-2 col-md-6">
            <h5 className="fw-bold mb-3" style={{ color: '#fff' }}>Support</h5>
            <ul className="list-unstyled">
              {footerLinks.support.map(link => (
                <li key={link.path} className="mb-2">
                  <Link to={link.path} className="text-muted text-decoration-none hover-gold transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-lg-2 col-md-6">
            <h5 className="fw-bold mb-3" style={{ color: '#fff' }}>Contact Us</h5>
            <ul className="list-unstyled text-muted" style={{ lineHeight: 2 }}>
              <li className="mb-2 d-flex align-items-start gap-2">
                <i className="bi bi-geo-alt fs-6 mt-1" style={{ color: '#c9a84c' }}></i>
                <span>{footerLinks.contact.address}</span>
              </li>
              <li className="mb-2 d-flex align-items-center gap-2">
                <i className="bi bi-telephone fs-6" style={{ color: '#c9a84c' }}></i>
                <a href={`tel:${footerLinks.contact.phone}`} className="text-muted text-decoration-none hover-gold transition-colors">
                  {footerLinks.contact.phone}
                </a>
              </li>
              <li className="d-flex align-items-center gap-2">
                <i className="bi bi-envelope fs-6" style={{ color: '#c9a84c' }}></i>
                <a href={`mailto:${footerLinks.contact.email}`} className="text-muted text-decoration-none hover-gold transition-colors">
                  {footerLinks.contact.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-top pt-4" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
          <div className="row align-items-center">
            <div className="col-md-6 text-center text-md-start mb-3 mb-md-0">
              <p className="text-muted mb-0 small">
                &copy; {currentYear} AuraStay. All rights reserved.
              </p>
            </div>
            <div className="col-md-6 text-center text-md-end">
              <p className="text-muted mb-0 small">
                Designed with <i className="bi bi-heart-fill text-danger ms-1"></i> for your comfort
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}