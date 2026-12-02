import { createContext, useState, useContext, useEffect, useCallback } from 'react'
import { api, ApiError } from '../utils/api'

const AuthContext = createContext(null)

const normalizeUser = (userData) => ({
  ...userData,
  name: userData.name || [userData.firstName, userData.lastName].filter(Boolean).join(' ') || userData.username,
})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Initialize auth state from localStorage on mount
  useEffect(() => {
    const initAuth = async () => {
      const storedUser = localStorage.getItem('hotel_user')
      const accessToken = localStorage.getItem('accessToken')
      const refreshToken = localStorage.getItem('refreshToken')

      if (storedUser && accessToken) {
        let userData
        try {
          userData = await api.auth.me()
        } catch (error) {
          if (error instanceof ApiError && error.status === 401 && refreshToken) {
            try {
              const { accessToken: newAccessToken, refreshToken: newRefreshToken } = await api.auth.refresh(refreshToken)
              localStorage.setItem('accessToken', newAccessToken)
              localStorage.setItem('refreshToken', newRefreshToken)
              userData = await api.auth.me()
            } catch (refreshError) {
              setError(refreshError instanceof ApiError ? refreshError.message : 'Session refresh failed')
              localStorage.removeItem('hotel_user')
              localStorage.removeItem('accessToken')
              localStorage.removeItem('refreshToken')
            }
          } else if (error instanceof ApiError && error.status === 401) {
            localStorage.removeItem('hotel_user')
            localStorage.removeItem('accessToken')
            localStorage.removeItem('refreshToken')
          } else {
            setError(error instanceof Error ? error.message : 'Could not verify your session')
          }
        }
        if (userData?.role === 'CUSTOMER') {
          const currentUser = normalizeUser(userData)
          setUser(currentUser)
          localStorage.setItem('hotel_user', JSON.stringify(currentUser))
        } else if (userData) {
          setError('This account is not a guest account')
          localStorage.removeItem('hotel_user')
          localStorage.removeItem('accessToken')
          localStorage.removeItem('refreshToken')
        }
      }
      setLoading(false)
    }

    initAuth()
  }, [])

  const login = useCallback(async (email, password) => {
    setError(null)
    try {
      const { accessToken, refreshToken, user: responseUser } = await api.auth.login(email, password)
      if (responseUser.role !== 'CUSTOMER') {
        throw new Error('Please use a guest account to sign in here.')
      }
      const userData = normalizeUser(responseUser)

      localStorage.setItem('accessToken', accessToken)
      localStorage.setItem('refreshToken', refreshToken)
      localStorage.setItem('hotel_user', JSON.stringify(userData))

      setUser(userData)
      return userData
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Login failed'
      setError(message)
      throw err
    }
  }, [])

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem('refreshToken')
    if (refreshToken) {
      try {
        await api.auth.logout(refreshToken)
      } catch (err) {
        // Ignore logout errors
        console.warn('Logout API call failed:', err)
      }
    }

    localStorage.removeItem('hotel_user')
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    setUser(null)
  }, [])

  const register = useCallback(async (userData) => {
    setError(null)
    try {
      const { accessToken, refreshToken, user: responseUser } = await api.auth.register(userData)
      const newUser = normalizeUser(responseUser)

      localStorage.setItem('accessToken', accessToken)
      localStorage.setItem('refreshToken', refreshToken)
      localStorage.setItem('hotel_user', JSON.stringify(newUser))

      setUser(newUser)
      return newUser
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Registration failed'
      setError(message)
      throw err
    }
  }, [])

  const updateProfile = useCallback(async (updates) => {
    if (!user) return

    try {
      const profile = await api.guests.updateMe({
        firstName: updates.firstName ?? updates.name?.split(' ')[0],
        lastName: updates.lastName ?? updates.name?.split(' ').slice(1).join(' '),
        email: updates.email,
        phone: updates.phone,
        address: updates.address,
        city: updates.city,
        country: updates.country,
        postalCode: updates.postalCode,
        preferences: updates.preferences,
      })
      const updatedUser = normalizeUser({
        ...user,
        ...updates,
        guestId: profile.id,
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: profile.email,
        phone: profile.phone,
        address: profile.address,
        city: profile.city,
        country: profile.country,
        postalCode: profile.postalCode,
        preferences: profile.preferences,
      })
      setUser(updatedUser)
      localStorage.setItem('hotel_user', JSON.stringify(updatedUser))
      return updatedUser
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Profile update failed'
      setError(message)
      throw err
    }
  }, [user])

  const value = {
    user,
    login,
    logout,
    register,
    updateProfile,
    isAuthenticated: !!user,
    loading,
    error,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}