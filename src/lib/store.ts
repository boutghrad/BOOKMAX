import { create } from 'zustand'

export type ViewType = 'home' | 'bookDetail' | 'admin' | 'checkout' | 'myBooks' | 'search'

interface BookmaxState {
  currentView: ViewType
  selectedBookId: string | null
  searchQuery: string
  selectedCategory: string
  cart: { bookId: string; title: string; price: number }[]
  
  setCurrentView: (view: ViewType) => void
  setSelectedBookId: (id: string | null) => void
  setSearchQuery: (query: string) => void
  setSelectedCategory: (category: string) => void
  addToCart: (bookId: string, title: string, price: number) => void
  removeFromCart: (bookId: string) => void
  clearCart: () => void
}

export const useBookmaxStore = create<BookmaxState>((set) => ({
  currentView: 'home',
  selectedBookId: null,
  searchQuery: '',
  selectedCategory: 'all',
  cart: [],

  setCurrentView: (view) => set({ currentView: view }),
  setSelectedBookId: (id) => set({ selectedBookId: id }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSelectedCategory: (category) => set({ selectedCategory: category }),
  addToCart: (bookId, title, price) =>
    set((state) => {
      if (state.cart.find((item) => item.bookId === bookId)) return state
      return { cart: [...state.cart, { bookId, title, price }] }
    }),
  removeFromCart: (bookId) =>
    set((state) => ({
      cart: state.cart.filter((item) => item.bookId !== bookId),
    })),
  clearCart: () => set({ cart: [] }),
}))
