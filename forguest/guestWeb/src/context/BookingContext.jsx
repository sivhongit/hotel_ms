import { createContext, useState, useContext, useEffect, useCallback } from 'react'
import { api } from '../utils/api'
import { useAuth } from './AuthContext'

const BookingContext = createContext(null)

export function BookingProvider({ children }) {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const [bookings, setBookings] = useState([])
  const [loadedUserId, setLoadedUserId] = useState(null)
  const [error, setError] = useState(null)

  const fetchBookings = useCallback(async () => {
    if (!isAuthenticated || !user?.id) return

    try {
      const data = await api.rooms.getBookings()
      setBookings(data || [])
      setError(null)
    } catch (err) {
      console.error('Failed to fetch bookings:', err)
      setError(err.message || 'Failed to load bookings')
      setBookings([])
    } finally {
      setLoadedUserId(user.id)
    }
  }, [isAuthenticated, user?.id])

  useEffect(() => {
    if (authLoading || !isAuthenticated || !user?.id) return

    let active = true
    api.rooms.getBookings()
      .then(data => {
        if (!active) return
        setBookings(data || [])
        setError(null)
      })
      .catch(err => {
        if (!active) return
        console.error('Failed to fetch bookings:', err)
        setError(err.message || 'Failed to load bookings')
        setBookings([])
      })
      .finally(() => {
        if (active) setLoadedUserId(user.id)
      })

    return () => { active = false }
  }, [authLoading, isAuthenticated, user?.id])

  const loading = authLoading || (isAuthenticated && loadedUserId !== user?.id)

  const addBooking = async (bookingData) => {
    try {
      const booking = await api.rooms.createBooking(bookingData)
      setBookings(prev => [...prev, booking])
      return booking
    } catch (err) {
      console.error('Failed to create booking:', err)
      throw err
    }
  }

  const cancelBooking = async (bookingId) => {
    try {
      await api.rooms.cancel(bookingId)
      setBookings(prev => prev.map(b =>
        b.id === bookingId ? { ...b, status: 'CANCELED' } : b
      ))
    } catch (err) {
      console.error('Failed to cancel booking:', err)
      throw err
    }
  }

  const getUserBookings = useCallback(() => {
    if (!isAuthenticated || !user) return []
    if (user.role === 'CUSTOMER') return bookings.filter(booking => booking.guestId === user.guestId)
    return bookings
  }, [bookings, isAuthenticated, user])

  const value = {
    bookings,
    loading,
    error,
    addBooking,
    cancelBooking,
    getUserBookings,
    refetch: fetchBookings
  }

  return (
    <BookingContext.Provider value={value}>
      {children}
    </BookingContext.Provider>
  )
}

export function useBooking() {
  const context = useContext(BookingContext)
  if (!context) {
    throw new Error('useBooking must be used within a BookingProvider')
  }
  return context
}