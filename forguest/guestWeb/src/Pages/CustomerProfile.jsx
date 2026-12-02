import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { api } from '../utils/api'

export default function CustomerProfile() {
  const { user, isAuthenticated, updateProfile, logout, loading: authLoading } = useAuth()
  const [activeTab, setActiveTab] = useState('profile')
  const [formData, setFormData] = useState(() => {
    const nameParts = user?.name?.split(' ') || ['', '']
    return {
      firstName: nameParts[0] || '',
      lastName: nameParts.slice(1).join(' ') || '',
      email: user?.email || '',
      phone: user?.phone || '',
      address: user?.address || '',
      city: user?.city || '',
      country: user?.country || '',
      postalCode: user?.postalCode || '',
      preferences: user?.preferences || { newsletter: true, smsUpdates: false, specialOffers: true }
    }
  })
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [errors, setErrors] = useState({})
  const [passwordErrors, setPasswordErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [requestError, setRequestError] = useState('')

  const validateProfile = () => {
    const newErrors = {}
    if (!formData.firstName.trim()) newErrors.firstName = 'First name is required'
    if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required'
    if (!formData.email) newErrors.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Invalid email format'
    if (formData.phone && !/^\+?[\d\s-]{10,}$/.test(formData.phone)) newErrors.phone = 'Invalid phone number'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const validatePassword = () => {
    const newErrors = {}
    if (!passwordData.currentPassword) newErrors.currentPassword = 'Current password is required'
    if (!passwordData.newPassword) newErrors.newPassword = 'New password is required'
    else if (passwordData.newPassword.length < 8) newErrors.newPassword = 'Password must be at least 8 characters'
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(passwordData.newPassword)) {
      newErrors.newPassword = 'Password must contain uppercase, lowercase, and number'
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }
    setPasswordErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleProfileSubmit = async (e) => {
    e.preventDefault()
    if (!validateProfile()) return

    setSaving(true)
    setSuccessMessage('')
    setRequestError('')
    try {
      await updateProfile({
        name: `${formData.firstName} ${formData.lastName}`,
        email: formData.email,
        phone: formData.phone,
        address: formData.address,
        city: formData.city,
        country: formData.country,
        postalCode: formData.postalCode,
        preferences: formData.preferences
      })
      setSuccessMessage('Profile updated successfully!')
      setTimeout(() => setSuccessMessage(''), 3000)
    } catch (err) {
      setRequestError(err.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    if (!validatePassword()) return

    setPasswordSaving(true)
    setRequestError('')
    try {
      await api.auth.changePassword(passwordData.currentPassword, passwordData.newPassword)
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setSuccessMessage('Password changed successfully!')
      setTimeout(() => setSuccessMessage(''), 3000)
    } catch (err) {
      setRequestError(err.message || 'Failed to change password')
    } finally {
      setPasswordSaving(false)
    }
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    if (name.startsWith('preferences.')) {
      const prefName = name.split('.')[1]
      setFormData(prev => ({
        ...prev,
        preferences: { ...prev.preferences, [prefName]: type === 'checkbox' ? checked : value }
      }))
    } else {
      setFormData(prev => ({ ...prev, [name]: value }))
    }
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }))
  }

  const handlePasswordChange = (e) => {
    const { name, value } = e.target
    setPasswordData(prev => ({ ...prev, [name]: value }))
    if (passwordErrors[name]) setPasswordErrors(prev => ({ ...prev, [name]: '' }))
  }

  if (!isAuthenticated) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center py-5" style={{ backgroundColor: '#fafafa' }}>
        <div className="container px-4">
          <div className="row justify-content-center">
            <div className="col-md-8 col-lg-6">
              <div className="text-center p-5 rounded-4" style={{ backgroundColor: '#fff', border: '1px solid rgba(0,0,0,0.03)' }}>
                <i className="bi bi-lock fs-1 text-muted mb-3"></i>
                <h3 className="fw-bold mb-3" style={{ color: '#1a1a2e' }}>Sign In Required</h3>
                <p className="text-muted mb-4">Please sign in to access your profile and manage your account settings.</p>
                <a href="/login" className="btn btn-lg rounded-pill px-5" style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e' }}>
                  <i className="bi bi-box-arrow-in-right me-2"></i>Sign In
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (authLoading) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ backgroundColor: '#fafafa' }}>
        <div className="spinner-border text-warning" role="status" style={{ width: '3rem', height: '3rem' }}>
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    )
  }

  const nameParts = user.name?.split(' ') || ['', '']
  const initials = (nameParts[0]?.[0] || '') + (nameParts[1]?.[0] || '')

  return (
    <div className="min-vh-100" style={{ backgroundColor: '#fafafa' }}>
      {/* Page Header */}
      <section className="page-header py-5 py-lg-6 position-relative" style={{
        backgroundImage: 'linear-gradient(rgba(26, 26, 46, 0.8), rgba(26, 26, 46, 0.9)), url("https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1920&q=80")',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}>
        <div className="container px-4 px-lg-5">
          <div className="row">
            <div className="col-lg-8 text-white">
              <h1 className="display-3 fw-bold mb-3">My Profile</h1>
              <p className="lead mb-0" style={{ color: 'rgba(255,255,255,0.8)' }}>
                Manage your personal information and preferences
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Profile Content */}
      <section className="py-5 py-lg-6">
        <div className="container px-4 px-lg-5">
          <div className="row">
            {/* Sidebar */}
            <div className="col-lg-3 mb-4 mb-lg-0">
              <div className="profile-sidebar sticky-top p-4 rounded-4" style={{
                top: '100px',
                backgroundColor: '#fff',
                boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                border: '1px solid rgba(0,0,0,0.03)'
              }}>
                {/* Avatar */}
                <div className="text-center mb-4">
                  <div className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3" style={{
                    width: '100px',
                    height: '100px',
                    backgroundColor: 'rgba(201, 168, 76, 0.1)',
                    color: '#c9a84c',
                    fontSize: '2.5rem',
                    fontWeight: 'bold'
                  }}>
                    {initials || 'U'}
                  </div>
                  <h5 className="fw-bold mb-1" style={{ color: '#1a1a2e' }}>{user.name}</h5>
                  <p className="text-muted small mb-0">{user.email}</p>
                  <span className="badge px-3 py-1 rounded-pill mt-2" style={{ backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                    Member since {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                  </span>
                </div>

                {/* Navigation Tabs */}
                <nav className="nav flex-column">
                  {[
                    { id: 'profile', label: 'Personal Info', icon: 'bi-person' },
                    { id: 'password', label: 'Password & Security', icon: 'bi-shield-lock' },
                    { id: 'preferences', label: 'Preferences', icon: 'bi-sliders' },
                    { id: 'bookings', label: 'My Bookings', icon: 'bi-list-check' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      className={`nav-link d-flex align-items-center gap-3 p-3 rounded-3 ${activeTab === tab.id ? 'active' : ''}`}
                      style={{
                        color: activeTab === tab.id ? '#c9a84c' : '#1a1a2e',
                        backgroundColor: activeTab === tab.id ? 'rgba(201, 168, 76, 0.1)' : 'transparent',
                        border: '1px solid',
                        borderColor: activeTab === tab.id ? 'rgba(201, 168, 76, 0.3)' : 'transparent',
                        marginBottom: '8px',
                        textAlign: 'left'
                      }}
                      onClick={() => setActiveTab(tab.id)}
                    >
                      <i className={`bi ${tab.icon} fs-5`} style={{ width: '24px' }}></i>
                      <span className="fw-medium">{tab.label}</span>
                    </button>
                  ))}

                  <hr className="my-3" />

                  <button
                    onClick={logout}
                    className="nav-link d-flex align-items-center gap-3 p-3 rounded-3 text-danger"
                    style={{ border: '1px solid', borderColor: 'transparent', marginBottom: '8px', textAlign: 'left' }}
                  >
                    <i className="bi bi-box-arrow-right fs-5" style={{ width: '24px' }}></i>
                    <span className="fw-medium">Sign Out</span>
                  </button>
                </nav>
              </div>
            </div>

            {/* Main Content */}
            <div className="col-lg-9">
              {successMessage && (
                <div className="alert alert-success border-0 rounded-3 alert-dismissible fade show mb-4" style={{ backgroundColor: '#d4edda', border: '1px solid #c3e6cb', color: '#155724' }} role="alert">
                  <i className="bi bi-check-circle-fill me-2"></i>
                  {successMessage}
                  <button type="button" className="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
                </div>
              )}
              {requestError && (
                <div className="alert alert-danger border-0 rounded-3 mb-4" role="alert">
                  {requestError}
                </div>
              )}

              {/* Personal Info Tab */}
              {activeTab === 'profile' && (
                <div className="profile-card p-4 p-lg-5 rounded-4" style={{ backgroundColor: '#fff', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', border: '1px solid rgba(0,0,0,0.03)' }}>
                  <form onSubmit={handleProfileSubmit}>
                    <h4 className="fw-bold mb-4" style={{ color: '#1a1a2e' }}>Personal Information</h4>

                    <div className="row g-4">
                      <div className="col-md-6">
                        <label htmlFor="firstName" className="form-label fw-medium" style={{ color: '#1a1a2e' }}>First Name</label>
                        <input
                          type="text"
                          className={`form-control form-control-lg rounded-3 ${errors.firstName ? 'is-invalid' : ''}`}
                          id="firstName"
                          name="firstName"
                          value={formData.firstName}
                          onChange={handleChange}
                          disabled={saving}
                        />
                        {errors.firstName && <div className="invalid-feedback d-block">{errors.firstName}</div>}
                      </div>
                      <div className="col-md-6">
                        <label htmlFor="lastName" className="form-label fw-medium" style={{ color: '#1a1a2e' }}>Last Name</label>
                        <input
                          type="text"
                          className={`form-control form-control-lg rounded-3 ${errors.lastName ? 'is-invalid' : ''}`}
                          id="lastName"
                          name="lastName"
                          value={formData.lastName}
                          onChange={handleChange}
                          disabled={saving}
                        />
                        {errors.lastName && <div className="invalid-feedback d-block">{errors.lastName}</div>}
                      </div>
                      <div className="col-md-6">
                        <label htmlFor="email" className="form-label fw-medium" style={{ color: '#1a1a2e' }}>Email Address</label>
                        <div className="position-relative">
                          <i className="bi bi-envelope position-absolute top-50 inset-s-3 translate-middle-y text-muted"></i>
                          <input
                            type="email"
                            className={`form-control form-control-lg rounded-3 ps-5 ${errors.email ? 'is-invalid' : ''}`}
                            id="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            disabled={saving}
                          />
                          {errors.email && <div className="invalid-feedback d-block">{errors.email}</div>}
                        </div>
                      </div>
                      <div className="col-md-6">
                        <label htmlFor="phone" className="form-label fw-medium" style={{ color: '#1a1a2e' }}>Phone Number</label>
                        <div className="position-relative">
                          <i className="bi bi-telephone position-absolute top-50 inset-s-3 translate-middle-y text-muted"></i>
                          <input
                            type="tel"
                            className={`form-control form-control-lg rounded-3 ps-5 ${errors.phone ? 'is-invalid' : ''}`}
                            id="phone"
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            placeholder="+1 (555) 123-4567"
                            disabled={saving}
                          />
                          {errors.phone && <div className="invalid-feedback d-block">{errors.phone}</div>}
                        </div>
                      </div>
                    </div>

                    <hr className="my-4" />

                    <h5 className="fw-bold mb-4" style={{ color: '#1a1a2e' }}>Address (Optional)</h5>
                    <div className="row g-4">
                      <div className="col-12">
                        <label htmlFor="address" className="form-label fw-medium" style={{ color: '#1a1a2e' }}>Street Address</label>
                        <input
                          type="text"
                          className="form-control form-control-lg rounded-3"
                          id="address"
                          name="address"
                          value={formData.address}
                          onChange={handleChange}
                          placeholder="123 Main Street"
                          disabled={saving}
                        />
                      </div>
                      <div className="col-md-4">
                        <label htmlFor="city" className="form-label fw-medium" style={{ color: '#1a1a2e' }}>City</label>
                        <input
                          type="text"
                          className="form-control form-control-lg rounded-3"
                          id="city"
                          name="city"
                          value={formData.city}
                          onChange={handleChange}
                          placeholder="New York"
                          disabled={saving}
                        />
                      </div>
                      <div className="col-md-4">
                        <label htmlFor="country" className="form-label fw-medium" style={{ color: '#1a1a2e' }}>Country</label>
                        <input
                          type="text"
                          className="form-control form-control-lg rounded-3"
                          id="country"
                          name="country"
                          value={formData.country}
                          onChange={handleChange}
                          placeholder="United States"
                          disabled={saving}
                        />
                      </div>
                      <div className="col-md-4">
                        <label htmlFor="postalCode" className="form-label fw-medium" style={{ color: '#1a1a2e' }}>Postal Code</label>
                        <input
                          type="text"
                          className="form-control form-control-lg rounded-3"
                          id="postalCode"
                          name="postalCode"
                          value={formData.postalCode}
                          onChange={handleChange}
                          placeholder="10001"
                          disabled={saving}
                        />
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-top">
                      <button
                        type="submit"
                        className="btn btn-lg rounded-3 fw-semibold px-5"
                        style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e' }}
                        disabled={saving}
                      >
                        {saving ? (
                          <span className="d-flex align-items-center justify-content-center gap-2">
                            <span className="spinner-border spinner-border-sm" role="status"></span>
                            Saving...
                          </span>
                        ) : (
                          'Save Changes'
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Password & Security Tab */}
              {activeTab === 'password' && (
                <div className="profile-card p-4 p-lg-5 rounded-4" style={{ backgroundColor: '#fff', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', border: '1px solid rgba(0,0,0,0.03)' }}>
                  <h4 className="fw-bold mb-4" style={{ color: '#1a1a2e' }}>Password & Security</h4>

                  <div className="mb-5 p-4 rounded-3" style={{ backgroundColor: '#f8f9fa', border: '1px solid #e9ecef' }}>
                    <h6 className="fw-bold mb-3 d-flex align-items-center gap-2" style={{ color: '#1a1a2e' }}>
                      <i className="bi bi-shield-check" style={{ color: '#c9a84c' }}></i>
                      Two-Factor Authentication
                    </h6>
                    <p className="text-muted mb-3">Add an extra layer of security to your account.</p>
                    <button className="btn rounded-pill px-4" style={{ backgroundColor: '#fff', borderColor: '#dee2e6', color: '#1a1a2e' }}>
                      <i className="bi bi-shield-plus me-2"></i>Enable 2FA
                    </button>
                  </div>

                  <form onSubmit={handlePasswordSubmit}>
                    <h5 className="fw-bold mb-4" style={{ color: '#1a1a2e' }}>Change Password</h5>

                    <div className="mb-4">
                      <label htmlFor="currentPassword" className="form-label fw-medium" style={{ color: '#1a1a2e' }}>Current Password</label>
                      <div className="position-relative">
                        <i className="bi bi-lock position-absolute top-50 inset-s-3 translate-middle-y text-muted"></i>
                        <input
                          type={showCurrentPassword ? 'text' : 'password'}
                          className={`form-control form-control-lg rounded-3 ps-5 pe-5 ${passwordErrors.currentPassword ? 'is-invalid' : ''}`}
                          id="currentPassword"
                          name="currentPassword"
                          value={passwordData.currentPassword}
                          onChange={handlePasswordChange}
                          autoComplete="current-password"
                          disabled={passwordSaving}
                        />
                        <button
                          type="button"
                          className="btn position-absolute top-50 inset-e-0 translate-middle-y me-3 p-0 border-0 bg-transparent"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                          style={{ color: '#6c757d' }}
                        >
                          <i className={`bi ${showCurrentPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                        </button>
                        {passwordErrors.currentPassword && <div className="invalid-feedback d-block">{passwordErrors.currentPassword}</div>}
                      </div>
                    </div>

                    <div className="mb-4">
                      <label htmlFor="newPassword" className="form-label fw-medium" style={{ color: '#1a1a2e' }}>New Password</label>
                      <div className="position-relative">
                        <i className="bi bi-lock position-absolute top-50 inset-s-3 translate-middle-y text-muted"></i>
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          className={`form-control form-control-lg rounded-3 ps-5 pe-5 ${passwordErrors.newPassword ? 'is-invalid' : ''}`}
                          id="newPassword"
                          name="newPassword"
                          value={passwordData.newPassword}
                          onChange={handlePasswordChange}
                          autoComplete="new-password"
                          disabled={passwordSaving}
                        />
                        <button
                          type="button"
                          className="btn position-absolute top-50 inset-e-0 translate-middle-y me-3 p-0 border-0 bg-transparent"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          style={{ color: '#6c757d' }}
                        >
                          <i className={`bi ${showNewPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                        </button>
                        {passwordErrors.newPassword && <div className="invalid-feedback d-block">{passwordErrors.newPassword}</div>}
                      </div>
                      <div className="form-text text-muted small mt-1">
                        At least 8 characters with uppercase, lowercase, and number
                      </div>
                    </div>

                    <div className="mb-4">
                      <label htmlFor="confirmPassword" className="form-label fw-medium" style={{ color: '#1a1a2e' }}>Confirm New Password</label>
                      <div className="position-relative">
                        <i className="bi bi-lock position-absolute top-50 inset-s-3 translate-middle-y text-muted"></i>
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          className={`form-control form-control-lg rounded-3 ps-5 ${passwordErrors.confirmPassword ? 'is-invalid' : ''}`}
                          id="confirmPassword"
                          name="confirmPassword"
                          value={passwordData.confirmPassword}
                          onChange={handlePasswordChange}
                          autoComplete="new-password"
                          disabled={passwordSaving}
                        />
                        {passwordErrors.confirmPassword && <div className="invalid-feedback d-block">{passwordErrors.confirmPassword}</div>}
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="btn btn-lg rounded-3 fw-semibold px-5"
                      style={{ backgroundColor: '#1a1a2e', borderColor: '#1a1a2e', color: '#fff' }}
                      disabled={passwordSaving}
                    >
                      {passwordSaving ? (
                        <span className="d-flex align-items-center justify-content-center gap-2">
                          <span className="spinner-border spinner-border-sm" role="status"></span>
                          Updating...
                        </span>
                      ) : (
                        'Update Password'
                      )}
                    </button>
                  </form>
                </div>
              )}

              {/* Preferences Tab */}
              {activeTab === 'preferences' && (
                <div className="profile-card p-4 p-lg-5 rounded-4" style={{ backgroundColor: '#fff', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', border: '1px solid rgba(0,0,0,0.03)' }}>
                  <h4 className="fw-bold mb-4" style={{ color: '#1a1a2e' }}>Communication Preferences</h4>

                  <div className="mb-5 p-4 rounded-3" style={{ backgroundColor: '#f8f9fa', border: '1px solid #e9ecef' }}>
                    <div className="d-flex align-items-start gap-3">
                      <div className="d-flex align-items-center justify-content-center rounded-3 shrink-0" style={{ width: '48px', height: '48px', backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                        <i className="bi bi-envelope"></i>
                      </div>
                      <div className="grow">
                        <h6 className="fw-bold mb-1" style={{ color: '#1a1a2e' }}>Email Newsletter</h6>
                        <p className="text-muted small mb-2">Receive exclusive offers, travel tips, and hotel updates.</p>
                        <div className="form-check form-switch">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="newsletter"
                            name="preferences.newsletter"
                            checked={formData.preferences.newsletter}
                            onChange={handleChange}
                            style={{ borderColor: '#c9a84c' }}
                          />
                          <label className="form-check-label fw-medium" htmlFor="newsletter" style={{ color: '#1a1a2e' }}>
                            Subscribe to newsletter
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mb-5 p-4 rounded-3" style={{ backgroundColor: '#f8f9fa', border: '1px solid #e9ecef' }}>
                    <div className="d-flex align-items-start gap-3">
                      <div className="d-flex align-items-center justify-content-center rounded-3 shrink-0" style={{ width: '48px', height: '48px', backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                        <i className="bi bi-phone"></i>
                      </div>
                      <div className="grow">
                        <h6 className="fw-bold mb-1" style={{ color: '#1a1a2e' }}>SMS Updates</h6>
                        <p className="text-muted small mb-2">Receive booking confirmations and reminders via SMS.</p>
                        <div className="form-check form-switch">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="smsUpdates"
                            name="preferences.smsUpdates"
                            checked={formData.preferences.smsUpdates}
                            onChange={handleChange}
                            style={{ borderColor: '#c9a84c' }}
                          />
                          <label className="form-check-label fw-medium" htmlFor="smsUpdates" style={{ color: '#1a1a2e' }}>
                            Enable SMS notifications
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mb-5 p-4 rounded-3" style={{ backgroundColor: '#f8f9fa', border: '1px solid #e9ecef' }}>
                    <div className="d-flex align-items-start gap-3">
                      <div className="d-flex align-items-center justify-content-center rounded-3 shrink-0" style={{ width: '48px', height: '48px', backgroundColor: 'rgba(201, 168, 76, 0.1)', color: '#c9a84c' }}>
                        <i className="bi bi-tag"></i>
                      </div>
                      <div className="grow">
                        <h6 className="fw-bold mb-1" style={{ color: '#1a1a2e' }}>Special Offers</h6>
                        <p className="text-muted small mb-2">Receive personalized deals and promotions.</p>
                        <div className="form-check form-switch">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="specialOffers"
                            name="preferences.specialOffers"
                            checked={formData.preferences.specialOffers}
                            onChange={handleChange}
                            style={{ borderColor: '#c9a84c' }}
                          />
                          <label className="form-check-label fw-medium" htmlFor="specialOffers" style={{ color: '#1a1a2e' }}>
                            Receive special offers
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-lg rounded-3 fw-semibold px-5"
                    style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e' }}
                    onClick={() => {
                      updateProfile({ preferences: formData.preferences })
                      setSuccessMessage('Preferences saved successfully!')
                      setTimeout(() => setSuccessMessage(''), 3000)
                    }}
                  >
                    Save Preferences
                  </button>
                </div>
              )}

              {/* My Bookings Tab */}
              {activeTab === 'bookings' && (
                <div className="profile-card p-4 p-lg-5 rounded-4" style={{ backgroundColor: '#fff', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', border: '1px solid rgba(0,0,0,0.03)' }}>
                  <div className="d-flex justify-content-between align-items-center mb-4">
                    <h4 className="fw-bold mb-0" style={{ color: '#1a1a2e' }}>My Bookings</h4>
                    <a href="/rooms" className="btn rounded-pill px-4" style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e' }}>
                      <i className="bi bi-plus me-2"></i>Book New Stay
                    </a>
                  </div>
                  <p className="text-muted mb-4">View and manage all your bookings in the <a href="/my-bookings" className="text-decoration-none fw-medium" style={{ color: '#c9a84c' }}>My Bookings</a> page.</p>
                  <div className="text-center py-5">
                    <i className="bi bi-calendar-check fs-1 text-muted mb-3"></i>
                    <h5 className="text-muted mb-2">No recent bookings to show here</h5>
                    <p className="text-muted mb-4">Visit the My Bookings page for a complete list of your reservations.</p>
                    <a href="/my-bookings" className="btn btn-lg rounded-pill px-5" style={{ backgroundColor: '#1a1a2e', borderColor: '#1a1a2e', color: '#fff' }}>
                      <i className="bi bi-list-check me-2"></i>View All Bookings
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}