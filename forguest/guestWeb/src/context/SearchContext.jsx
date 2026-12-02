import { createContext, useState, useContext, useEffect } from 'react'
import { api } from '../utils/api'

const SearchContext = createContext(null)

const initialSearchParams = {
  checkIn: '',
  checkOut: '',
  guests: 1,
  rooms: 1,
  roomType: ''
}

export function SearchProvider({ children }) {
  const [searchParams, setSearchParams] = useState(() => {
    const storedParams = localStorage.getItem('hotel_search_params')
    if (storedParams) {
      try {
        return { ...initialSearchParams, ...JSON.parse(storedParams) }
      } catch {
        localStorage.removeItem('hotel_search_params')
      }
    }
    return initialSearchParams
  })
  const [searchResults, setSearchResults] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    localStorage.setItem('hotel_search_params', JSON.stringify(searchParams))
  }, [searchParams])

  const updateSearchParams = (params) => {
    setSearchParams(prev => ({ ...prev, ...params }))
  }

  const searchRooms = async (params = searchParams) => {
    setLoading(true)
    try {
      const rooms = await api.rooms.getAll()
      const filteredRooms = rooms.filter(room => {
        if (room.status === 'MAINTENANCE') return false
        if (params.roomType && room.roomTypeName !== params.roomType) return false
        if (params.guests && room.maxOccupancy < params.guests) return false
        return true
      })
      setSearchResults(filteredRooms)
      return filteredRooms
    } finally {
      setLoading(false)
    }
  }

  const clearSearch = () => {
    setSearchParams(initialSearchParams)
    setSearchResults([])
  }

  const value = {
    searchParams,
    updateSearchParams,
    searchRooms,
    searchResults,
    loading,
    clearSearch
  }

  return (
    <SearchContext.Provider value={value}>
      {children}
    </SearchContext.Provider>
  )
}

export function useSearch() {
  const context = useContext(SearchContext)
  if (!context) {
    throw new Error('useSearch must be used within a SearchProvider')
  }
  return context
}