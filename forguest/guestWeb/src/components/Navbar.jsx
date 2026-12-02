import { Link, NavLink } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  const navLinks = [
    { path: '/', label: 'Home' },
    { path: '/about', label: 'About' },
    { path: '/rooms', label: 'Our Rooms' },
    { path: '/facilities', label: 'Facilities' },
    { path: '/blog', label: 'Blog' },
    { path: '/contact', label: 'Contact' }
  ]

  return (
    <nav className="navbar navbar-expand-lg sticky-top w-100 px-lg-2" style={{ backgroundColor: '#173451', minHeight: '72px', zIndex: 1030 }}>
      <div className="container-fluid px-3 px-lg-5">
        <Link to="/" onClick={closeMenu} className="navbar-brand d-flex align-items-center text-decoration-none me-lg-4">
          <span className="d-inline-flex align-items-center justify-content-center rounded-circle me-2" style={{ width: '38px', height: '38px', border: '1px solid #d8b66a', color: '#d8b66a' }}>
            <i className="bi bi-flower1 fs-5"></i>
          </span>
          <span>
            <span className="d-block fw-bold lh-1" style={{ color: '#fff', fontFamily: 'Libre Baskerville, serif', fontSize: '1.05rem' }}>AuraStay</span>
            <span className="d-block text-uppercase mt-1" style={{ color: '#d8b66a', fontSize: '0.48rem', letterSpacing: '1.5px' }}>Hotel &amp; Resort</span>
          </span>
        </Link>
        <button
          className="navbar-toggler border-0 text-white"
          type="button"
          aria-controls="navbarNav"
          aria-expanded={menuOpen}
          aria-label="Toggle navigation"
          onClick={() => setMenuOpen(open => !open)}
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className={`collapse navbar-collapse ${menuOpen ? 'show' : ''}`} id="navbarNav">
          <ul className="navbar-nav mx-auto align-items-lg-center gap-lg-1">
            {navLinks.map(link => (
              <li key={link.path} className="nav-item">
                <NavLink
                  to={link.path}
                  className={({ isActive }) =>
                    `nav-link px-3 py-2 rounded ${isActive ? 'active fw-medium' : ''}`}
                  onClick={closeMenu}
                  style={({ isActive }) => ({
                    color: isActive ? '#f0d58b' : '#fff',
                    backgroundColor: isActive ? 'rgba(216, 182, 106, 0.16)' : 'transparent',
                    transition: 'all 0.3s ease'
                  })}
                  end={link.path === '/'}
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="d-flex align-items-center gap-3">
            {isAuthenticated ? (
              <div className="dropdown">
                <button
                  className="btn dropdown-toggle d-flex align-items-center gap-2 py-2 px-3 rounded-pill border-0"
                  style={{ backgroundColor: '#f8f9fa', color: '#1a1a2e' }}
                  type="button"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                >
                  <i className="bi bi-person-circle fs-5" style={{ color: '#c9a84c' }}></i>
                  <span className="fw-medium d-none d-md-inline">{user?.name || 'Guest'}</span>
                </button>
                <ul className="dropdown-menu dropdown-menu-end shadow-lg border-0 rounded-3">
                  <li>
                    <NavLink to="/profile" onClick={closeMenu} className="dropdown-item d-flex align-items-center gap-2 py-2">
                      <i className="bi bi-person"></i> My Profile
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/my-bookings" onClick={closeMenu} className="dropdown-item d-flex align-items-center gap-2 py-2">
                      <i className="bi bi-calendar-check"></i> My Bookings
                    </NavLink>
                  </li>
                  <li><hr className="dropdown-divider" /></li>
                  <li>
                    <button
                      onClick={() => {
                        closeMenu()
                        logout()
                      }}
                      className="dropdown-item d-flex align-items-center gap-2 py-2 text-danger"
                    >
                      <i className="bi bi-box-arrow-right"></i> Logout
                    </button>
                  </li>
                </ul>
              </div>
            ) : (
              <>
                <NavLink
                  to="/login"
                  onClick={closeMenu}
                  className="btn btn-outline-warning fw-medium py-2 px-4 rounded-pill"
                  style={{ borderColor: '#c9a84c', color: '#c9a84c' }}
                >
                  Login
                </NavLink>
                <NavLink
                  to="/register"
                  onClick={closeMenu}
                  className="btn fw-medium py-2 px-4 rounded-pill"
                  style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#fff' }}
                >
                  Register
                </NavLink>
              </>
            )}
            <NavLink
              to="/search"
              onClick={closeMenu}
              className="btn fw-medium py-2 px-4 rounded-pill ms-2"
              style={{ backgroundColor: '#1a1a2e', borderColor: '#1a1a2e', color: '#fff' }}
            >
              <i className="bi bi-calendar me-1"></i> Book Now
            </NavLink>
          </div>
        </div>
      </div>
    </nav>
  )
}