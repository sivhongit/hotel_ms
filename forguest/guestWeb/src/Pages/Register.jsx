import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const navigate = useNavigate()
  const location = useLocation()
  const { register } = useAuth()
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    idNumber: '',
    emergencyContact: '',
    password: '',
    confirmPassword: ''
  })
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [termsAccepted, setTermsAccepted] = useState(false)

  const validateForm = () => {
    const newErrors = {}
    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required'
    } else if (formData.firstName.trim().length < 2) {
      newErrors.firstName = 'First name must be at least 2 characters'
    }
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required'
    } else if (formData.lastName.trim().length < 2) {
      newErrors.lastName = 'Last name must be at least 2 characters'
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address'
    }
    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required'
    } else if (!/^\+?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/.test(formData.phone)) {
      newErrors.phone = 'Please enter a valid phone number'
    }
    if (!formData.idNumber.trim()) {
      newErrors.idNumber = 'Passport or ID number is required'
    }
    if (!formData.emergencyContact.trim()) {
      newErrors.emergencyContact = 'Emergency contact is required'
    }
    if (!formData.password) {
      newErrors.password = 'Password is required'
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters'
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/.test(formData.password)) {
      newErrors.password = 'Password must contain uppercase, lowercase, number & special character'
    }
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password'
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }
    if (!termsAccepted) {
      newErrors.terms = 'You must accept the Terms of Service and Privacy Policy'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    if (!validateForm()) return

    setIsSubmitting(true)

    try {
      // Use firstName + lastName as username, or email prefix
      const username = `${formData.firstName.trim()} ${formData.lastName.trim()}`.trim() || formData.email.split('@')[0]

      await register({
        username,
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        phone: formData.phone.trim(),
        idNumber: formData.idNumber.trim(),
        emergencyContact: formData.emergencyContact.trim(),
      })

      setSuccessMessage('Account created successfully! Redirecting...')

      // Redirect after short delay
      setTimeout(() => {
        const from = location.state?.from?.pathname || '/booking-confirmation'
        navigate(from, { replace: true, state: { registered: true } })
      }, 1500)
    } catch (err) {
      setErrorMessage(err.message || 'Registration failed. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const getPasswordStrength = (password) => {
    let strength = 0
    if (password.length >= 8) strength++
    if (/[A-Z]/.test(password)) strength++
    if (/[a-z]/.test(password)) strength++
    if (/[0-9]/.test(password)) strength++
    if (/[@$!%*?&]/.test(password)) strength++
    return strength
  }

  const strengthLabels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong']
  const strengthColors = ['#dc3545', '#fd7e14', '#ffc107', '#198754', '#0d6efd']
  const passwordStrength = getPasswordStrength(formData.password)

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center py-5" style={{ backgroundColor: '#fafafa' }}>
      <div className="container px-4">
        <div className="row justify-content-center">
          <div className="col-md-10 col-lg-8 col-xl-7">
            <div className="card border-0 shadow-sm" style={{ border: '1px solid rgba(0,0,0,0.03)' }}>
              <div className="card-body p-4 p-lg-5">
                {/* Header */}
                <div className="text-center mb-4">
                  <Link to="/" className="text-decoration-none d-inline-block mb-4">
                    <span className="fw-bold fs-2" style={{ color: '#1a1a2e' }}>HotelsHub</span>
                    <span className="fw-light fs-2 ms-1" style={{ color: '#c9a84c' }}>.</span>
                  </Link>
                  <h2 className="fw-bold mb-1" style={{ color: '#1a1a2e' }}>Create Your Account</h2>
                  <p className="text-muted mb-0">Join HotelsHub and start booking amazing stays</p>
                </div>

                {/* Error Message */}
                {errorMessage && (
                  <div className="alert alert-danger alert-dismissible fade show rounded-3 mb-4" role="alert" style={{ border: 'none', backgroundColor: '#fef2f2', color: '#dc2626' }}>
                    <i className="bi bi-exclamation-circle me-2"></i>
                    {errorMessage}
                    <button type="button" className="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
                  </div>
                )}

                {/* Success Message */}
                {successMessage && (
                  <div className="alert alert-success alert-dismissible fade show rounded-3 mb-4" role="alert" style={{ border: 'none', backgroundColor: '#f0fdf4', color: '#16a34a' }}>
                    <i className="bi bi-check-circle me-2"></i>
                    {successMessage}
                  </div>
                )}

                {/* Registration Form */}
                <form onSubmit={handleSubmit} noValidate>
                  {/* Name Row */}
                  <div className="row g-3 mb-4">
                    <div className="col-md-6">
                      <label htmlFor="firstName" className="form-label fw-medium text-dark">First Name</label>
                      <div className="position-relative">
                        <i className="bi bi-person position-absolute top-50 inset-s-0 translate-middle-y ms-3 text-muted"></i>
                        <input
                          type="text"
                          id="firstName"
                          name="firstName"
                          className={`form-control form-control-lg ps-5 rounded-3 ${errors.firstName ? 'is-invalid' : ''}`}
                          placeholder="John"
                          value={formData.firstName}
                          onChange={handleChange}
                          autoComplete="given-name"
                          required
                          disabled={isSubmitting}
                        />
                        {errors.firstName && <div className="invalid-feedback d-block">{errors.firstName}</div>}
                      </div>
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="lastName" className="form-label fw-medium text-dark">Last Name</label>
                      <div className="position-relative">
                        <i className="bi bi-person position-absolute top-50 inset-s-0 translate-middle-y ms-3 text-muted"></i>
                        <input
                          type="text"
                          id="lastName"
                          name="lastName"
                          className={`form-control form-control-lg ps-5 rounded-3 ${errors.lastName ? 'is-invalid' : ''}`}
                          placeholder="Doe"
                          value={formData.lastName}
                          onChange={handleChange}
                          autoComplete="family-name"
                          required
                          disabled={isSubmitting}
                        />
                        {errors.lastName && <div className="invalid-feedback d-block">{errors.lastName}</div>}
                      </div>
                    </div>
                  </div>

                  {/* Email */}
                  <div className="mb-4">
                    <label htmlFor="email" className="form-label fw-medium text-dark">Email Address</label>
                    <div className="position-relative">
                      <i className="bi bi-envelope position-absolute top-50 inset-s-0 translate-middle-y ms-3 text-muted"></i>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        className={`form-control form-control-lg ps-5 rounded-3 ${errors.email ? 'is-invalid' : ''}`}
                        placeholder="you@example.com"
                        value={formData.email}
                        onChange={handleChange}
                        autoComplete="email"
                        required
                        disabled={isSubmitting}
                      />
                      {errors.email && <div className="invalid-feedback d-block">{errors.email}</div>}
                    </div>
                  </div>

                  {/* Phone */}
                  <div className="mb-4">
                    <label htmlFor="phone" className="form-label fw-medium text-dark">Phone Number</label>
                    <div className="position-relative">
                      <i className="bi bi-phone position-absolute top-50 inset-s-0 translate-middle-y ms-3 text-muted"></i>
                      <input
                        type="tel"
                        id="phone"
                        name="phone"
                        className={`form-control form-control-lg ps-5 rounded-3 ${errors.phone ? 'is-invalid' : ''}`}
                        placeholder="+1 (555) 123-4567"
                        value={formData.phone}
                        onChange={handleChange}
                        autoComplete="tel"
                        required
                        disabled={isSubmitting}
                      />
                      {errors.phone && <div className="invalid-feedback d-block">{errors.phone}</div>}
                    </div>
                  </div>

                  {/* Password */}
                  <div className="row g-3 mb-4">
                    <div className="col-md-6">
                      <label htmlFor="idNumber" className="form-label fw-medium text-dark">Passport or ID Number</label>
                      <input
                        type="text"
                        id="idNumber"
                        name="idNumber"
                        className={`form-control form-control-lg rounded-3 ${errors.idNumber ? 'is-invalid' : ''}`}
                        value={formData.idNumber}
                        onChange={handleChange}
                        autoComplete="off"
                        required
                        disabled={isSubmitting}
                      />
                      {errors.idNumber && <div className="invalid-feedback d-block">{errors.idNumber}</div>}
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="emergencyContact" className="form-label fw-medium text-dark">Emergency Contact</label>
                      <input
                        type="text"
                        id="emergencyContact"
                        name="emergencyContact"
                        className={`form-control form-control-lg rounded-3 ${errors.emergencyContact ? 'is-invalid' : ''}`}
                        placeholder="Name and phone number"
                        value={formData.emergencyContact}
                        onChange={handleChange}
                        autoComplete="off"
                        required
                        disabled={isSubmitting}
                      />
                      {errors.emergencyContact && <div className="invalid-feedback d-block">{errors.emergencyContact}</div>}
                    </div>
                  </div>

                  {/* Password */}
                  <div className="mb-4">
                    <label htmlFor="password" className="form-label fw-medium text-dark">Password</label>
                    <div className="position-relative">
                      <i className="bi bi-lock position-absolute top-50 inset-s-0 translate-middle-y ms-3 text-muted"></i>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        id="password"
                        name="password"
                        className={`form-control form-control-lg ps-5 pe-5 rounded-3 ${errors.password ? 'is-invalid' : ''}`}
                        placeholder="Create a strong password"
                        value={formData.password}
                        onChange={handleChange}
                        autoComplete="new-password"
                        required
                        disabled={isSubmitting}
                      />
                      <button
                        type="button"
                        className="position-absolute top-50 inset-e-0 translate-middle-y me-3 text-muted"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        style={{ border: 'none', background: 'none', cursor: 'pointer' }}
                        disabled={isSubmitting}
                      >
                        <i className={showPassword ? 'bi bi-eye-slash' : 'bi bi-eye'} style={{ fontSize: '1.1rem' }}></i>
                      </button>
                      {errors.password && <div className="invalid-feedback d-block">{errors.password}</div>}
                    </div>

                    {/* Password Strength Meter */}
                    {formData.password && (
                      <div className="mt-2">
                        <div className="d-flex gap-1 mb-1" style={{ height: '4px' }}>
                          {[1, 2, 3, 4, 5].map((level) => (
                            <div
                              key={level}
                              className="grow rounded"
                              style={{
                                backgroundColor: level <= passwordStrength ? strengthColors[passwordStrength - 1] : '#e9ecef',
                                transition: 'background-color 0.3s ease'
                              }}
                            />
                          ))}
                        </div>
                        <p className="text-muted small mb-0">Password strength: <span style={{ color: strengthColors[passwordStrength - 1] }}>{strengthLabels[passwordStrength - 1]}</span></p>
                      </div>
                    )}

                    <div className="form-text text-muted small mt-2">
                      Must be at least 8 characters with uppercase, lowercase, number & special character
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="mb-4">
                    <label htmlFor="confirmPassword" className="form-label fw-medium text-dark">Confirm Password</label>
                    <div className="position-relative">
                      <i className="bi bi-lock-fill position-absolute top-50 inset-s-0 translate-middle-y ms-3 text-muted"></i>
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        id="confirmPassword"
                        name="confirmPassword"
                        className={`form-control form-control-lg ps-5 pe-5 rounded-3 ${errors.confirmPassword ? 'is-invalid' : ''}`}
                        placeholder="Confirm your password"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        autoComplete="new-password"
                        required
                        disabled={isSubmitting}
                      />
                      <button
                        type="button"
                        className="position-absolute top-50 inset-e-0 translate-middle-y me-3 text-muted"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                        aria-pressed={showConfirmPassword}
                        style={{ border: 'none', background: 'none', cursor: 'pointer' }}
                        disabled={isSubmitting}
                      >
                        <i className={showConfirmPassword ? 'bi bi-eye-slash' : 'bi bi-eye'} style={{ fontSize: '1.1rem' }}></i>
                      </button>
                      {errors.confirmPassword && <div className="invalid-feedback d-block">{errors.confirmPassword}</div>}
                    </div>
                  </div>

                  {/* Terms & Conditions */}
                  <div className="mb-4">
                    <div className="form-check">
                      <input
                        type="checkbox"
                        className={`form-check-input ${errors.terms ? 'is-invalid' : ''}`}
                        id="terms"
                        name="terms"
                        checked={termsAccepted}
                        onChange={(e) => setTermsAccepted(e.target.checked)}
                        style={{ accentColor: '#c9a84c' }}
                        disabled={isSubmitting}
                      />
                      <label className="form-check-label text-muted small" htmlFor="terms">
                        I agree to the{' '}
                        <Link to="/terms" className="text-decoration-none" style={{ color: '#c9a84c' }}>
                          Terms of Service
                        </Link>{' '}
                        and{' '}
                        <Link to="/privacy" className="text-decoration-none" style={{ color: '#c9a84c' }}>
                          Privacy Policy
                        </Link>
                        <span className="text-danger">*</span>
                      </label>
                    </div>
                    {errors.terms && <div className="invalid-feedback d-block">{errors.terms}</div>}
                  </div>

                  {/* Newsletter Opt-in */}
                  <div className="mb-4">
                    <div className="form-check">
                      <input
                        type="checkbox"
                        className="form-check-input"
                        id="newsletter"
                        name="newsletter"
                        checked={true}
                        style={{ accentColor: '#c9a84c' }}
                        disabled={isSubmitting}
                      />
                      <label className="form-check-label text-muted small" htmlFor="newsletter">
                        Subscribe to our newsletter for exclusive deals and travel tips
                      </label>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    className="btn w-100 py-3 rounded-3 fw-semibold mb-4"
                    style={{ backgroundColor: '#c9a84c', borderColor: '#c9a84c', color: '#1a1a2e', fontSize: '1.05rem' }}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Creating Account...
                      </>
                    ) : (
                      'Create Account'
                    )}
                  </button>
                </form>

                {/* Divider */}
                <div className="text-center mb-4 position-relative">
                  <div className="position-relative">
                    <div className="border-top" style={{ borderColor: '#e9ecef' }}></div>
                    <span className="position-absolute top-50 inset-s-50 translate-middle px-3 text-muted small" style={{ backgroundColor: '#fff' }}>Or sign up with</span>
                  </div>
                </div>

                {/* Social Register */}
                <div className="d-grid gap-2 mb-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-3 d-flex align-items-center justify-content-center gap-2"
                    style={{ borderColor: '#dee2e6', color: '#1a1a2e' }}
                    disabled={isSubmitting}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    <span>Google</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary rounded-3 d-flex align-items-center justify-content-center gap-2"
                    style={{ borderColor: '#dee2e6', color: '#1a1a2e' }}
                    disabled={isSubmitting}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.37 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.855 1.23 1.92 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
                    </svg>
                    <span>GitHub</span>
                  </button>
                </div>

                {/* Login Link */}
                <p className="text-center text-muted mb-0">
                  Already have an account?{' '}
                  <Link to="/login" className="fw-semibold text-decoration-none" style={{ color: '#c9a84c' }}>
                    Sign In
                  </Link>
                </p>
              </div>
            </div>

            {/* Trust Badges */}
            <div className="text-center mt-4">
              <p className="text-muted small mb-2">Why join HotelsHub?</p>
              <div className="d-flex flex-wrap justify-content-center gap-3 text-muted small">
                <span><i className="bi bi-tag me-1"></i>Best Price Guarantee</span>
                <span><i className="bi bi-shield-check me-1"></i>Secure Booking</span>
                <span><i className="bi bi-credit-card-2-front me-1"></i>Flexible Payments</span>
                <span><i className="bi bi-headset me-1"></i>24/7 Support</span>
                <span><i className="bi bi-heart me-1"></i>Member Rewards</span>
                <span><i className="bi bi-arrow-counterclockwise me-1"></i>Free Cancellation</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}