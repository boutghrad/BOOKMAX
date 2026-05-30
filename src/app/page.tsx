'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BookOpen, Search, Star, Download, ShoppingCart, Heart, Menu, X,
  Crown, Gift, ChevronLeft, ChevronRight, Filter, Eye, Trash2,
  Plus, Minus, Check, AlertCircle, Loader2, Home, Settings,
  Library, Sparkles, TrendingUp, Users, BookMarked, ArrowLeft,
  Package, CreditCard, Shield, Zap, Globe, DollarSign, BarChart3,
  RefreshCw, Mail, Calendar, Clock, ChevronDown, Edit, Ban, 
  CheckCircle, XCircle, RotateCcw, Activity, PieChart, ArrowUpRight,
  ArrowDownRight, MoreVertical, Pencil
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'
import { useBookmaxStore, ViewType } from '@/lib/store'

// PayPal Client ID
const PAYPAL_CLIENT_ID = 'AcOVmshoUsmjFDncvxwJuGQ0cp7nCApuVZqLsWV9SqTYoVzLeOXSsFCrj-qjbN3ncuR0JmU52T4_XTX7'

// Load PayPal SDK script dynamically
function loadPayPalSDK(): Promise<void> {
  return new Promise((resolve, reject) => {
    if ((window as any).paypal) {
      resolve()
      return
    }
    const existingScript = document.getElementById('paypal-sdk')
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve())
      return
    }
    const script = document.createElement('script')
    script.id = 'paypal-sdk'
    script.src = `https://www.paypal.com/sdk/js?client-id=${PAYPAL_CLIENT_ID}&currency=USD&intent=capture`
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load PayPal SDK'))
    document.body.appendChild(script)
  })
}

// PayPal Buttons Component
function PayPalButtons({ amount, bookTitle, bookId, buyerEmail, onSuccess }: {
  amount: number
  bookTitle: string
  bookId: string
  buyerEmail: string
  onSuccess: (orderId: string) => void
}) {
  const paypalRef = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    let mounted = true
    
    const renderButtons = async () => {
      try {
        await loadPayPalSDK()
        if (!mounted || !paypalRef.current) return
        
        const paypal = (window as any).paypal
        if (!paypal) {
          setError('PayPal SDK not available')
          setLoading(false)
          return
        }

        // Clear previous buttons
        paypalRef.current.innerHTML = ''

        paypal.Buttons({
          style: {
            layout: 'vertical',
            color: 'gold',
            shape: 'rect',
            label: 'pay',
            height: 45,
          },
          // Call backend to create order
          createOrder: async () => {
            try {
              const res = await fetch('/api/paypal/create-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ amount, bookTitle, bookId }),
              })
              const data = await res.json()
              if (!data.orderId) {
                throw new Error('No order ID returned')
              }
              return data.orderId
            } catch (err) {
              console.error('Create order error:', err)
              toast({
                title: 'خطأ في إنشاء الطلب',
                description: 'يرجى المحاولة مرة أخرى.',
                variant: 'destructive',
              })
              throw err
            }
          },
          // Call backend to capture payment
          onApprove: async (data: any) => {
            try {
              const res = await fetch('/api/paypal/capture-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  orderId: data.orderID,
                  bookId,
                  buyerEmail,
                  amount,
                }),
              })
              const result = await res.json()
              if (result.success) {
                toast({
                  title: 'تم الدفع بنجاح!',
                  description: `تم شراء "${bookTitle}" بنجاح`,
                })
                onSuccess(result.order?.id)
              } else {
                toast({
                  title: 'فشل الدفع',
                  description: result.error || 'يرجى المحاولة مرة أخرى.',
                  variant: 'destructive',
                })
              }
            } catch (err) {
              console.error('Capture error:', err)
              toast({
                title: 'خطأ في تأكيد الدفع',
                description: 'إذا تم الدفع، ستصلك رسالة تأكيد.',
              })
            }
          },
          onError: (err: any) => {
            console.error('PayPal button error:', err)
            toast({
              title: 'خطأ في PayPal',
              description: 'حدث خطأ. يرجى المحاولة مرة أخرى.',
              variant: 'destructive',
            })
          },
          onCancel: () => {
            toast({
              title: 'تم إلغاء الدفع',
              description: 'لم يتم خصم أي مبلغ.',
            })
          },
        }).render(paypalRef.current)
        
        if (mounted) setLoading(false)
      } catch (err) {
        console.error('PayPal SDK load error:', err)
        if (mounted) {
          setError('فشل تحميل PayPal. يرجى تحديث الصفحة.')
          setLoading(false)
        }
      }
    }

    renderButtons()
    return () => { mounted = false }
  }, [amount, bookTitle, bookId, buyerEmail])

  if (error) {
    return (
      <div className="p-4 bg-destructive/10 rounded-xl text-center">
        <AlertCircle className="w-6 h-6 text-destructive mx-auto mb-2" />
        <p className="text-sm text-destructive">{error}</p>
      </div>
    )
  }

  return (
    <div>
      {loading && (
        <div className="flex items-center justify-center py-4 gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
          <span className="text-sm text-muted-foreground">جاري تحميل PayPal...</span>
        </div>
      )}
      <div ref={paypalRef} className="min-h-[45px]" />
    </div>
  )
}

// Types
interface Book {
  id: string
  title: string
  titleAr: string
  author: string
  authorAr: string
  description: string
  descriptionAr: string
  price: number
  isFree: boolean
  category: string
  categoryAr: string
  coverImage: string
  fileUrl: string
  rating: number
  downloads: number
  pages: number
  language: string
  featured: boolean
  createdAt: string
}

const categories = [
  { id: 'all', nameAr: 'الكل', icon: Library },
  { id: 'programming', nameAr: 'برمجة', icon: CodeIcon },
  { id: 'ai', nameAr: 'ذكاء اصطناعي', icon: Sparkles },
  { id: 'literature', nameAr: 'أدب', icon: BookOpen },
  { id: 'business', nameAr: 'أعمال', icon: TrendingUp },
  { id: 'design', nameAr: 'تصميم', icon: PaletteIcon },
  { id: 'datascience', nameAr: 'علم البيانات', icon: Globe },
  { id: 'selfhelp', nameAr: 'تطوير الذات', icon: Heart },
]

function CodeIcon(props: any) { return <BookOpen {...props} /> }
function PaletteIcon(props: any) { return <BookOpen {...props} /> }

// Cover color mapping for placeholder covers
const coverColors: Record<string, string> = {
  programming: 'from-emerald-600 to-teal-700',
  ai: 'from-purple-600 to-violet-700',
  literature: 'from-amber-600 to-orange-700',
  business: 'from-blue-600 to-indigo-700',
  design: 'from-pink-600 to-rose-700',
  datascience: 'from-cyan-600 to-sky-700',
  selfhelp: 'from-yellow-600 to-amber-700',
}

const coverPatterns: Record<string, string> = {
  programming: '</>',
  ai: 'AI',
  literature: 'رواية',
  business: '$',
  design: '🎨',
  datascience: '📊',
  selfhelp: '✨',
}

// ==================== HEADER ====================
function Header() {
  const { currentView, setCurrentView, cart, setSelectedBookId, setSearchQuery, setSelectedCategory } = useBookmaxStore()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [localSearch, setLocalSearch] = useState('')

  const handleSearch = () => {
    setSearchQuery(localSearch)
    setCurrentView('search')
    setSearchOpen(false)
  }

  const navigateHome = () => {
    setCurrentView('home')
    setSelectedBookId(null)
    setSearchQuery('')
    setSelectedCategory('all')
  }

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <button onClick={navigateHome} className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg group-hover:shadow-emerald-300/50 transition-shadow">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-l from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                BOOKMAX
              </h1>
              <p className="text-[10px] text-muted-foreground -mt-1">مكتبة الكتب الإلكترونية</p>
            </div>
          </button>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {[
              { view: 'home' as ViewType, label: 'الرئيسية', icon: Home },
              { view: 'myBooks' as ViewType, label: 'كتبي', icon: Library },
              { view: 'admin' as ViewType, label: 'لوحة التحكم', icon: Settings },
            ].map((item) => (
              <button
                key={item.view}
                onClick={() => {
                  setCurrentView(item.view)
                  setSelectedBookId(null)
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  currentView === item.view
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {/* Search */}
            <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <Search className="w-5 h-5" />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md" dir="rtl">
                <DialogHeader>
                  <DialogTitle>البحث عن كتاب</DialogTitle>
                </DialogHeader>
                <div className="flex gap-2">
                  <Input
                    placeholder="ابحث عن كتاب، مؤلف..."
                    value={localSearch}
                    onChange={(e) => setLocalSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    className="flex-1"
                  />
                  <Button onClick={handleSearch} className="bg-emerald-600 hover:bg-emerald-700">
                    <Search className="w-4 h-4 ml-2" />
                    بحث
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {/* Cart */}
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full relative"
              onClick={() => setCurrentView('checkout')}
            >
              <ShoppingCart className="w-5 h-5" />
              {cart.length > 0 && (
                <span className="absolute -top-1 -left-1 w-5 h-5 bg-emerald-500 text-white text-xs rounded-full flex items-center justify-center">
                  {cart.length}
                </span>
              )}
            </Button>

            {/* Mobile menu */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden rounded-full"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden overflow-hidden"
            >
              <div className="pb-4 space-y-1">
                {[
                  { view: 'home' as ViewType, label: 'الرئيسية', icon: Home },
                  { view: 'myBooks' as ViewType, label: 'كتبي', icon: Library },
                  { view: 'admin' as ViewType, label: 'لوحة التحكم', icon: Settings },
                  { view: 'checkout' as ViewType, label: `السلة (${cart.length})`, icon: ShoppingCart },
                ].map((item) => (
                  <button
                    key={item.view}
                    onClick={() => {
                      setCurrentView(item.view)
                      setSelectedBookId(null)
                      setMobileMenuOpen(false)
                    }}
                    className={`flex items-center gap-3 w-full px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                      currentView === item.view
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  )
}

// ==================== HERO ====================
function Hero() {
  const { setCurrentView, setSelectedCategory } = useBookmaxStore()

  return (
    <section className="relative overflow-hidden bg-gradient-to-bl from-emerald-50 via-white to-teal-50">
      <div className="absolute inset-0 opacity-5">
        <div className="absolute top-10 right-10 text-9xl font-bold text-emerald-600 rotate-12">📚</div>
        <div className="absolute bottom-10 left-10 text-7xl font-bold text-teal-600 -rotate-12">📖</div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 relative">
        <div className="text-center max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Badge className="mb-4 bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0 px-4 py-1.5">
              <Sparkles className="w-3.5 h-3.5 ml-1.5" />
              أكثر من 10,000 كتاب إلكتروني
            </Badge>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground mb-6 leading-tight">
              اكتشف عالم{' '}
              <span className="bg-gradient-to-l from-emerald-600 to-teal-500 bg-clip-text text-transparent">
                القراءة الرقمية
              </span>
            </h2>
            <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
              مكتبة إلكترونية شاملة تضم آلاف الكتب في مختلف المجالات.
              كتب مجانية ومدفوعة بأسعار تنافسية مع إمكانية الدفع الآمن عبر PayPal.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                size="lg"
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 h-12 rounded-xl shadow-lg shadow-emerald-200"
                onClick={() => {
                  setSelectedCategory('all')
                  setCurrentView('home')
                }}
              >
                <BookOpen className="w-5 h-5 ml-2" />
                تصفح الكتب
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="px-8 h-12 rounded-xl border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                onClick={() => {
                  setSelectedCategory('all')
                  setCurrentView('home')
                }}
              >
                <Gift className="w-5 h-5 ml-2" />
                الكتب المجانية
              </Button>
            </div>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-16 grid grid-cols-2 sm:grid-cols-4 gap-6"
          >
            {[
              { label: 'كتاب إلكتروني', value: '+10,000', icon: BookOpen },
              { label: 'كتاب مجاني', value: '+3,500', icon: Gift },
              { label: 'مستخدم نشط', value: '+50,000', icon: Users },
              { label: 'تحميل يومي', value: '+2,000', icon: Download },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <stat.icon className="w-6 h-6 mx-auto text-emerald-600 mb-2" />
                <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  )
}

// ==================== BOOK CARD ====================
function BookCard({ book, onClick }: { book: Book; onClick: () => void }) {
  const [isHovered, setIsHovered] = useState(false)
  const gradient = coverColors[book.category] || 'from-gray-600 to-gray-700'

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      whileHover={{ y: -4 }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
    >
      <Card
        className="overflow-hidden cursor-pointer group border-0 shadow-md hover:shadow-xl transition-all duration-300 h-full"
        onClick={onClick}
      >
        {/* Cover */}
        <div className={`relative h-52 bg-gradient-to-bl ${gradient} overflow-hidden`}>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-white/20 text-8xl font-bold">{coverPatterns[book.category]}</span>
          </div>
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
          
          {/* Badges */}
          <div className="absolute top-3 right-3 flex gap-2">
            {book.isFree ? (
              <Badge className="bg-green-500 text-white border-0 shadow-lg">
                <Gift className="w-3 h-3 ml-1" />
                مجاني
              </Badge>
            ) : (
              <Badge className="bg-amber-500 text-white border-0 shadow-lg">
                <Crown className="w-3 h-3 ml-1" />
                مدفوع
              </Badge>
            )}
            {book.featured && (
              <Badge className="bg-purple-500 text-white border-0 shadow-lg">
                <Star className="w-3 h-3 ml-1" />
                مميز
              </Badge>
            )}
          </div>

          {/* Price */}
          <div className="absolute bottom-3 left-3">
            {book.isFree ? (
              <span className="text-white font-bold text-lg">مجاني</span>
            ) : (
              <span className="bg-white/90 backdrop-blur-sm text-gray-900 font-bold px-3 py-1 rounded-lg text-lg shadow">
                ${book.price.toFixed(2)}
              </span>
            )}
          </div>

          {/* Quick view overlay */}
          <AnimatePresence>
            {isHovered && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/30 flex items-center justify-center"
              >
                <Button size="sm" className="bg-white text-gray-900 hover:bg-white/90 rounded-full shadow-lg">
                  <Eye className="w-4 h-4 ml-1.5" />
                  عرض التفاصيل
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <CardContent className="p-4">
          <h3 className="font-bold text-foreground text-base mb-1 line-clamp-1">{book.titleAr}</h3>
          <p className="text-sm text-muted-foreground mb-2">{book.authorAr}</p>
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{book.descriptionAr}</p>
        </CardContent>

        <CardFooter className="px-4 pb-4 pt-0">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-1">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span className="text-sm font-medium">{book.rating}</span>
            </div>
            <div className="flex items-center gap-1 text-muted-foreground">
              <Download className="w-3.5 h-3.5" />
              <span className="text-xs">{book.downloads.toLocaleString()}</span>
            </div>
            <Badge variant="secondary" className="text-xs">
              {book.categoryAr}
            </Badge>
          </div>
        </CardFooter>
      </Card>
    </motion.div>
  )
}

// ==================== BOOK DETAIL ====================
function BookDetail({ book, onBack }: { book: Book; onBack: () => void }) {
  const [paymentSuccess, setPaymentSuccess] = useState(false)
  const [downloadOrderId, setDownloadOrderId] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [buyerEmail, setBuyerEmail] = useState('')
  const { addToCart, cart } = useBookmaxStore()
  const { toast } = useToast()
  const gradient = coverColors[book.category] || 'from-gray-600 to-gray-700'
  const inCart = cart.find((item) => item.bookId === book.id)

  // Real file download
  const handleDownload = async (orderId?: string) => {
    setDownloading(true)
    try {
      let url = `/api/download/${book.id}`
      if (orderId) url += `?orderId=${orderId}`
      
      const response = await fetch(url)
      if (!response.ok) {
        throw new Error('Download failed')
      }
      
      const blob = await response.blob()
      const downloadUrl = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = downloadUrl
      a.download = `${book.titleAr.replace(/\s+/g, '_')}.txt`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(downloadUrl)
      document.body.removeChild(a)
      
      toast({
        title: 'تم التحميل بنجاح!',
        description: `تم تحميل كتاب "${book.titleAr}" بنجاح`,
      })
    } catch {
      toast({
        title: 'خطأ في التحميل',
        description: 'حدث خطأ أثناء تحميل الكتاب. يرجى المحاولة مرة أخرى.',
        variant: 'destructive',
      })
    } finally {
      setDownloading(false)
    }
  }

  const handleFreeDownload = () => {
    handleDownload()
  }

  const handlePaymentSuccess = (orderId: string) => {
    setPaymentSuccess(true)
    setDownloadOrderId(orderId)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        العودة للكتب
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Book Cover & Info */}
        <div className="lg:col-span-1">
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            className={`rounded-2xl overflow-hidden shadow-2xl bg-gradient-to-bl ${gradient}`}
          >
            <div className="h-80 flex items-center justify-center relative">
              <span className="text-white/20 text-9xl font-bold">{coverPatterns[book.category]}</span>
              <div className="absolute top-4 right-4 flex gap-2">
                {book.isFree ? (
                  <Badge className="bg-green-500 text-white border-0 text-base px-4 py-1">
                    <Gift className="w-4 h-4 ml-1.5" />
                    مجاني
                  </Badge>
                ) : (
                  <Badge className="bg-amber-500 text-white border-0 text-base px-4 py-1">
                    <Crown className="w-4 h-4 ml-1.5" />
                    ${book.price.toFixed(2)}
                  </Badge>
                )}
              </div>
            </div>
          </motion.div>

          {/* Action buttons */}
          <div className="mt-6 space-y-3">
            {paymentSuccess ? (
              <Button 
                className="w-full h-12 bg-green-600 hover:bg-green-700 text-white rounded-xl text-base"
                onClick={() => handleDownload(downloadOrderId || undefined)}
                disabled={downloading}
              >
                {downloading ? (
                  <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                ) : (
                  <Download className="w-5 h-5 ml-2" />
                )}
                {downloading ? 'جاري التحميل...' : 'تحميل الكتاب الآن'}
              </Button>
            ) : book.isFree ? (
              <Button
                className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-base"
                onClick={handleFreeDownload}
                disabled={downloading}
              >
                {downloading ? (
                  <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                ) : (
                  <Download className="w-5 h-5 ml-2" />
                )}
                {downloading ? 'جاري التحميل...' : 'تحميل مجاني'}
              </Button>
            ) : (
              <>
                {/* Email input */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">البريد الإلكتروني (لإرسال الكتاب)</label>
                  <Input
                    type="email"
                    placeholder="أدخل بريدك الإلكتروني"
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    className="h-11"
                  />
                </div>
                
                {/* PayPal Smart Buttons */}
                {buyerEmail ? (
                  <PayPalButtons
                    amount={book.price}
                    bookTitle={book.titleAr}
                    bookId={book.id}
                    buyerEmail={buyerEmail}
                    onSuccess={handlePaymentSuccess}
                  />
                ) : (
                  <div className="p-4 bg-amber-50 rounded-xl text-center">
                    <CreditCard className="w-6 h-6 text-amber-500 mx-auto mb-2" />
                    <p className="text-sm text-amber-700">أدخل بريدك الإلكتروني أولاً لعرض أزرار الدفع</p>
                  </div>
                )}
                
                {!inCart && (
                  <Button
                    variant="outline"
                    className="w-full h-12 rounded-xl text-base border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                    onClick={() => {
                      addToCart(book.id, book.titleAr, book.price)
                      toast({ title: 'تمت الإضافة للسلة', description: `تمت إضافة "${book.titleAr}" للسلة` })
                    }}
                  >
                    <ShoppingCart className="w-5 h-5 ml-2" />
                    أضف للسلة
                  </Button>
                )}
              </>
            )}
          </div>

          {/* Book metadata */}
          <Card className="mt-6 border-0 shadow-md">
            <CardContent className="p-4 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">التقييم</span>
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span className="font-bold">{book.rating}</span>
                </div>
              </div>
              <Separator />
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">عدد الصفحات</span>
                <span className="font-medium">{book.pages} صفحة</span>
              </div>
              <Separator />
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">التحميلات</span>
                <span className="font-medium">{book.downloads.toLocaleString()}</span>
              </div>
              <Separator />
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">اللغة</span>
                <span className="font-medium">{book.language === 'arabic' ? 'العربية' : 'English'}</span>
              </div>
              <Separator />
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">التصنيف</span>
                <Badge variant="secondary">{book.categoryAr}</Badge>
              </div>
            </CardContent>
          </Card>

          {/* PayPal security badge */}
          {!book.isFree && (
            <div className="mt-4 p-4 bg-muted/50 rounded-xl flex items-center gap-3">
              <Shield className="w-8 h-8 text-emerald-600 shrink-0" />
              <div>
                <p className="text-sm font-medium">دفع آمن 100%</p>
                <p className="text-xs text-muted-foreground">جميع المعاملات محمية عبر PayPal</p>
              </div>
            </div>
          )}
        </div>

        {/* Book Details */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-2"
        >
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">{book.titleAr}</h1>
          <p className="text-lg text-muted-foreground mb-2">{book.title}</p>
          <p className="text-base text-muted-foreground mb-6">
            بقلم <span className="font-medium text-foreground">{book.authorAr}</span>
          </p>

          <Separator className="mb-6" />

          <div className="prose prose-lg max-w-none">
            <h3 className="text-xl font-bold mb-4">نبذة عن الكتاب</h3>
            <p className="text-base leading-relaxed text-muted-foreground mb-6">{book.descriptionAr}</p>
          </div>

          {/* Features */}
          <Card className="border-0 shadow-md mt-6">
            <CardContent className="p-6">
              <h3 className="text-lg font-bold mb-4">مميزات الكتاب</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { icon: BookOpen, text: 'نسخة PDF عالية الجودة' },
                  { icon: Download, text: 'تحميل فوري بعد الشراء' },
                  { icon: Shield, text: 'دفع آمن ومشفر' },
                  { icon: Zap, text: 'قراءة على جميع الأجهزة' },
                ].map((feature, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                      <feature.icon className="w-5 h-5 text-emerald-600" />
                    </div>
                    <span className="text-sm">{feature.text}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}

// ==================== HOME VIEW ====================
function HomeView() {
  const { setSelectedBookId, setCurrentView, selectedCategory, setSelectedCategory } = useBookmaxStore()
  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(true)
  const [filterType, setFilterType] = useState<'all' | 'free' | 'paid'>('all')

  useEffect(() => {
    fetchBooks()
  }, [selectedCategory, filterType])

  const fetchBooks = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (selectedCategory !== 'all') params.set('category', selectedCategory)
      if (filterType === 'free') params.set('isFree', 'true')
      if (filterType === 'paid') params.set('isFree', 'false')
      
      const res = await fetch(`/api/books?${params.toString()}`)
      const data = await res.json()
      setBooks(data)
    } catch (error) {
      console.error('Error fetching books:', error)
    } finally {
      setLoading(false)
    }
  }

  const featuredBooks = books.filter((b) => b.featured)
  const freeBooks = books.filter((b) => b.isFree)
  const paidBooks = books.filter((b) => !b.isFree)

  return (
    <div>
      <Hero />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Category filters */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-2 scrollbar-hide">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200'
                    : 'bg-muted text-muted-foreground hover:bg-emerald-50 hover:text-emerald-700'
                }`}
              >
                <cat.icon className="w-4 h-4" />
                {cat.nameAr}
              </button>
            ))}
          </div>

          {/* Filter tabs */}
          <div className="flex gap-2">
            {[
              { key: 'all' as const, label: 'الكل', icon: Library },
              { key: 'free' as const, label: 'مجاني', icon: Gift },
              { key: 'paid' as const, label: 'مدفوع', icon: Crown },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilterType(tab.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  filterType === tab.key
                    ? 'bg-foreground text-background'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Featured Books */}
        {selectedCategory === 'all' && filterType === 'all' && featuredBooks.length > 0 && (
          <section className="mb-16">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-1 h-8 bg-emerald-600 rounded-full" />
              <h2 className="text-2xl font-bold">كتب مميزة</h2>
              <Sparkles className="w-5 h-5 text-amber-500" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredBooks.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  onClick={() => {
                    setSelectedBookId(book.id)
                    setCurrentView('bookDetail')
                  }}
                />
              ))}
            </div>
          </section>
        )}

        {/* All Books */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1 h-8 bg-teal-600 rounded-full" />
            <h2 className="text-2xl font-bold">
              {filterType === 'free' ? 'الكتب المجانية' : filterType === 'paid' ? 'الكتب المدفوعة' : 'جميع الكتب'}
            </h2>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <Card key={i} className="overflow-hidden border-0 shadow-md">
                  <div className="h-52 bg-muted animate-pulse" />
                  <CardContent className="p-4 space-y-3">
                    <div className="h-4 bg-muted rounded animate-pulse w-3/4" />
                    <div className="h-3 bg-muted rounded animate-pulse w-1/2" />
                    <div className="h-3 bg-muted rounded animate-pulse w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : books.length === 0 ? (
            <div className="text-center py-20">
              <BookOpen className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-lg text-muted-foreground">لا توجد كتب في هذا التصنيف</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {books.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  onClick={() => {
                    setSelectedBookId(book.id)
                    setCurrentView('bookDetail')
                  }}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

// ==================== CHECKOUT VIEW ====================
function CheckoutView() {
  const { cart, removeFromCart, clearCart, setCurrentView } = useBookmaxStore()
  const [buyerEmail, setBuyerEmail] = useState('')
  const { toast } = useToast()
  const total = cart.reduce((sum, item) => sum + item.price, 0)

  const handlePaymentSuccess = async (paypalOrderId: string) => {
    // Process each book in cart
    for (const item of cart) {
      try {
        await fetch('/api/paypal/capture-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: paypalOrderId,
            bookId: item.bookId,
            buyerEmail: buyerEmail,
            amount: item.price,
          }),
        })
      } catch {
        // continue
      }
    }
    toast({
      title: 'تمت عملية الدفع بنجاح!',
      description: 'يمكنك الآن العثور على كتبك في صفحة "كتبي"',
    })
    clearCart()
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-8">سلة التسوق</h1>

      {cart.length === 0 ? (
        <div className="text-center py-20">
          <ShoppingCart className="w-20 h-20 text-muted-foreground/20 mx-auto mb-4" />
          <p className="text-xl text-muted-foreground mb-4">سلتك فارغة</p>
          <Button
            className="bg-emerald-600 hover:bg-emerald-700"
            onClick={() => setCurrentView('home')}
          >
            تصفح الكتب
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {cart.map((item) => (
              <Card key={item.bookId} className="border-0 shadow-md">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold">{item.title}</h3>
                    <p className="text-emerald-600 font-bold">${item.price.toFixed(2)}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:bg-destructive/10"
                    onClick={() => removeFromCart(item.bookId)}
                  >
                    <Trash2 className="w-5 h-5" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="border-0 shadow-lg h-fit sticky top-24">
            <CardContent className="p-6">
              <h3 className="text-lg font-bold mb-4">ملخص الطلب</h3>
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span>عدد الكتب</span>
                  <span>{cart.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>المجموع الفرعي</span>
                  <span>${total.toFixed(2)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>الإجمالي</span>
                  <span className="text-emerald-600">${total.toFixed(2)}</span>
                </div>
              </div>
              {/* Email input */}
              <div className="space-y-2 mb-4">
                <label className="text-sm font-medium">البريد الإلكتروني</label>
                <Input
                  type="email"
                  placeholder="أدخل بريدك الإلكتروني"
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  className="h-11"
                />
              </div>
              {/* PayPal Smart Buttons */}
              {buyerEmail && cart.length > 0 ? (
                <PayPalButtons
                  amount={total}
                  bookTitle={`${cart.length} كتب من BOOKMAX`}
                  bookId={cart[0].bookId}
                  buyerEmail={buyerEmail}
                  onSuccess={handlePaymentSuccess}
                />
              ) : (
                <div className="p-4 bg-amber-50 rounded-xl text-center">
                  <CreditCard className="w-6 h-6 text-amber-500 mx-auto mb-2" />
                  <p className="text-sm text-amber-700">أدخل بريدك الإلكتروني أولاً</p>
                </div>
              )}
              <div className="mt-3 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Shield className="w-3.5 h-3.5" />
                دفع آمن ومشفر عبر PayPal
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

// ==================== MY BOOKS VIEW ====================
function MyBooksView() {
  const [email, setEmail] = useState('')
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const { toast } = useToast()

  const handleSearch = async () => {
    if (!email) return
    setLoading(true)
    try {
      const res = await fetch(`/api/orders?email=${encodeURIComponent(email)}`)
      const data = await res.json()
      setOrders(data)
      setSearched(true)
    } catch (error) {
      console.error('Error fetching orders:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDownloadBook = async (bookId: string, orderId: string, title: string) => {
    setDownloadingId(bookId)
    try {
      const response = await fetch(`/api/download/${bookId}?orderId=${orderId}`)
      if (!response.ok) throw new Error('Download failed')
      
      const blob = await response.blob()
      const downloadUrl = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = downloadUrl
      a.download = `${title.replace(/\s+/g, '_')}.txt`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(downloadUrl)
      document.body.removeChild(a)
      
      toast({ title: 'تم التحميل!', description: `تم تحميل "${title}" بنجاح` })
    } catch {
      toast({ title: 'خطأ في التحميل', description: 'يرجى المحاولة مرة أخرى', variant: 'destructive' })
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-8">كتبي</h1>

      <Card className="border-0 shadow-md mb-8">
        <CardContent className="p-6">
          <h3 className="text-lg font-bold mb-4">ابحث عن مشترياتك</h3>
          <p className="text-sm text-muted-foreground mb-4">أدخل بريدك الإلكتروني للعثور على الكتب التي اشتريتها وتحميلها</p>
          <div className="flex gap-2">
            <Input
              placeholder="أدخل بريدك الإلكتروني"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="flex-1"
            />
            <Button onClick={handleSearch} className="bg-emerald-600 hover:bg-emerald-700" disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4 ml-2" />}
              بحث
            </Button>
          </div>
        </CardContent>
      </Card>

      {searched && orders.length === 0 ? (
        <div className="text-center py-16">
          <Package className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
          <p className="text-lg text-muted-foreground">لا توجد مشتريات مرتبطة بهذا البريد</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id} className="border-0 shadow-md">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <h3 className="font-bold">{order.book?.titleAr}</h3>
                  <p className="text-sm text-muted-foreground">{order.book?.authorAr}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    تاريخ الشراء: {new Date(order.createdAt).toLocaleDateString('ar-SA')}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-left">
                    <Badge className="bg-green-100 text-green-700 border-0 mb-2">مكتمل</Badge>
                    <p className="text-emerald-600 font-bold">${order.amount.toFixed(2)}</p>
                  </div>
                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                    onClick={() => handleDownloadBook(order.bookId, order.id, order.book?.titleAr)}
                    disabled={downloadingId === order.bookId}
                  >
                    {downloadingId === order.bookId ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4 ml-1" />
                    )}
                    {downloadingId === order.bookId ? 'جاري التحميل...' : 'تحميل'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

// ==================== ADMIN VIEW ====================
function AdminView() {
  const [activeTab, setActiveTab] = useState<'overview' | 'books' | 'orders'>('overview')
  const [stats, setStats] = useState<any>(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [books, setBooks] = useState<Book[]>([])
  const [booksLoading, setBooksLoading] = useState(true)
  const [orders, setOrders] = useState<any[]>([])
  const [ordersLoading, setOrdersLoading] = useState(true)
  const [ordersFilter, setOrdersFilter] = useState('all')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingBook, setEditingBook] = useState<Book | null>(null)
  const [formData, setFormData] = useState({
    title: '', titleAr: '', author: '', authorAr: '',
    description: '', descriptionAr: '', price: 0, isFree: false,
    category: 'programming', categoryAr: 'برمجة', pages: 0, language: 'arabic',
    featured: false,
  })
  const { toast } = useToast()

  const categoryMap: Record<string, string> = {
    programming: 'برمجة', ai: 'ذكاء اصطناعي', literature: 'أدب',
    business: 'أعمال', design: 'تصميم', datascience: 'علم البيانات',
    selfhelp: 'تطوير الذات',
  }

  const categoryColors: Record<string, string> = {
    programming: 'bg-emerald-500', ai: 'bg-purple-500', literature: 'bg-amber-500',
    business: 'bg-blue-500', design: 'bg-pink-500', datascience: 'bg-cyan-500',
    selfhelp: 'bg-yellow-500',
  }

  // Fetch stats
  const fetchStats = async () => {
    setStatsLoading(true)
    try {
      const res = await fetch('/api/admin/stats')
      const data = await res.json()
      setStats(data)
    } catch (error) {
      console.error('Error fetching stats:', error)
    } finally {
      setStatsLoading(false)
    }
  }

  // Fetch books
  const fetchBooks = async () => {
    setBooksLoading(true)
    try {
      const res = await fetch('/api/books')
      const data = await res.json()
      setBooks(data)
    } catch (error) {
      console.error('Error fetching books:', error)
    } finally {
      setBooksLoading(false)
    }
  }

  // Fetch orders
  const fetchOrders = async (status?: string) => {
    setOrdersLoading(true)
    try {
      const params = new URLSearchParams()
      if (status && status !== 'all') params.set('status', status)
      params.set('limit', '50')
      const res = await fetch(`/api/admin/orders?${params.toString()}`)
      const data = await res.json()
      setOrders(data.orders || [])
    } catch (error) {
      console.error('Error fetching orders:', error)
    } finally {
      setOrdersLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  useEffect(() => {
    if (activeTab === 'books' && books.length === 0) fetchBooks()
    if (activeTab === 'orders') fetchOrders(ordersFilter)
  }, [activeTab])

  useEffect(() => {
    if (activeTab === 'orders') fetchOrders(ordersFilter)
  }, [ordersFilter])

  // Book CRUD
  const handleSave = async () => {
    try {
      if (editingBook) {
        await fetch(`/api/books/${editingBook.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        })
        toast({ title: 'تم التحديث', description: 'تم تحديث الكتاب بنجاح' })
      } else {
        await fetch('/api/books', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formData,
            coverImage: '/covers/default.jpg',
            fileUrl: '/books/default.pdf',
            rating: 0,
            downloads: 0,
          }),
        })
        toast({ title: 'تمت الإضافة', description: 'تمت إضافة الكتاب بنجاح' })
      }
      setShowAddForm(false)
      setEditingBook(null)
      fetchBooks()
      fetchStats()
    } catch {
      toast({ title: 'خطأ', description: 'حدث خطأ أثناء الحفظ', variant: 'destructive' })
    }
  }

  const handleDeleteBook = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الكتاب؟')) return
    try {
      await fetch(`/api/books/${id}`, { method: 'DELETE' })
      toast({ title: 'تم الحذف', description: 'تم حذف الكتاب بنجاح' })
      fetchBooks()
      fetchStats()
    } catch {
      toast({ title: 'خطأ', description: 'حدث خطأ أثناء الحذف', variant: 'destructive' })
    }
  }

  const startEdit = (book: Book) => {
    setEditingBook(book)
    setFormData({
      title: book.title, titleAr: book.titleAr, author: book.author, authorAr: book.authorAr,
      description: book.description, descriptionAr: book.descriptionAr,
      price: book.price, isFree: book.isFree, category: book.category,
      categoryAr: book.categoryAr, pages: book.pages, language: book.language, featured: book.featured,
    })
    setShowAddForm(true)
  }

  // Order status update
  const updateOrderStatus = async (orderId: string, status: string) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const data = await res.json()
      if (data.success) {
        toast({ title: 'تم التحديث', description: `تم تحديث حالة الطلب إلى "${status === 'completed' ? 'مكتمل' : status === 'cancelled' ? 'ملغي' : status === 'refunded' ? 'مسترد' : 'معلق'}"` })
        fetchOrders(ordersFilter)
        fetchStats()
      }
    } catch {
      toast({ title: 'خطأ', description: 'حدث خطأ أثناء تحديث الحالة', variant: 'destructive' })
    }
  }

  const deleteOrder = async (orderId: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الطلب؟')) return
    try {
      await fetch(`/api/admin/orders/${orderId}`, { method: 'DELETE' })
      toast({ title: 'تم الحذف', description: 'تم حذف الطلب بنجاح' })
      fetchOrders(ordersFilter)
      fetchStats()
    } catch {
      toast({ title: 'خطأ', description: 'حدث خطأ أثناء الحذف', variant: 'destructive' })
    }
  }

  // Status badge helper
  const statusBadge = (status: string) => {
    const map: Record<string, { label: string; className: string; icon: any }> = {
      completed: { label: 'مكتمل', className: 'bg-green-100 text-green-700 border-0', icon: CheckCircle },
      pending: { label: 'معلق', className: 'bg-amber-100 text-amber-700 border-0', icon: Clock },
      cancelled: { label: 'ملغي', className: 'bg-red-100 text-red-700 border-0', icon: XCircle },
      refunded: { label: 'مسترد', className: 'bg-blue-100 text-blue-700 border-0', icon: RotateCcw },
    }
    const s = map[status] || map.pending
    return (
      <Badge className={`${s.className} gap-1`}>
        <s.icon className="w-3 h-3" />
        {s.label}
      </Badge>
    )
  }

  // Simple bar chart component
  function SimpleBarChart({ data, maxValue, color = 'bg-emerald-500' }: { data: number[]; maxValue: number; color?: string }) {
    return (
      <div className="flex items-end gap-1.5 h-32">
        {data.map((value, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <div className="w-full relative" style={{ height: '120px' }}>
              <div
                className={`absolute bottom-0 w-full rounded-t-sm ${color} transition-all duration-500`}
                style={{ height: `${maxValue > 0 ? (value / maxValue) * 100 : 0}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    )
  }

  // ========== RENDER ==========

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
              <Settings className="w-5 h-5 text-white" />
            </div>
            لوحة التحكم
          </h1>
          <p className="text-muted-foreground mt-1 mr-13">إدارة الكتب والطلبات والمحتوى</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => { fetchStats(); if (activeTab === 'books') fetchBooks(); if (activeTab === 'orders') fetchOrders(ordersFilter); }}>
            <RefreshCw className="w-4 h-4 ml-1.5" />
            تحديث
          </Button>
          <Button
            className="bg-emerald-600 hover:bg-emerald-700"
            onClick={() => {
              setEditingBook(null)
              setFormData({
                title: '', titleAr: '', author: '', authorAr: '',
                description: '', descriptionAr: '', price: 0, isFree: false,
                category: 'programming', categoryAr: 'برمجة', pages: 0, language: 'arabic',
                featured: false,
              })
              setShowAddForm(true)
            }}
          >
            <Plus className="w-4 h-4 ml-2" />
            إضافة كتاب
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-8 bg-muted rounded-xl p-1">
        {[
          { key: 'overview' as const, label: 'نظرة عامة', icon: BarChart3 },
          { key: 'books' as const, label: 'إدارة الكتب', icon: BookOpen },
          { key: 'orders' as const, label: 'إدارة الطلبات', icon: Package },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all flex-1 justify-center ${
              activeTab === tab.key
                ? 'bg-white shadow-sm text-emerald-700'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* ===== OVERVIEW TAB ===== */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Main Stats Cards */}
          {statsLoading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <Card key={i} className="border-0 shadow-md"><CardContent className="p-5"><div className="h-16 bg-muted animate-pulse rounded" /></CardContent></Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'إجمالي الإيرادات', value: `$${(stats?.revenue?.total || 0).toFixed(2)}`, icon: DollarSign, color: 'from-emerald-500 to-teal-600', change: stats?.orders?.completed > 0 ? `+${stats.orders.completed} عملية` : '', up: true },
                { label: 'إجمالي الطلبات', value: stats?.orders?.total || 0, icon: Package, color: 'from-blue-500 to-indigo-600', change: `${stats?.orders?.pending || 0} معلق`, up: false },
                { label: 'إجمالي الكتب', value: stats?.books?.total || 0, icon: BookOpen, color: 'from-purple-500 to-violet-600', change: `${stats?.books?.free || 0} مجاني`, up: true },
                { label: 'إجمالي التحميلات', value: (stats?.downloads || 0).toLocaleString(), icon: Download, color: 'from-amber-500 to-orange-600', change: 'جميع الكتب', up: true },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <Card className="border-0 shadow-md overflow-hidden relative">
                    <div className={`absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl ${stat.color} opacity-10 rounded-bl-full`} />
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">{stat.label}</p>
                          <p className="text-2xl font-bold">{stat.value}</p>
                          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                            {stat.up ? <ArrowUpRight className="w-3 h-3 text-emerald-500" /> : <ArrowDownRight className="w-3 h-3 text-amber-500" />}
                            {stat.change}
                          </p>
                        </div>
                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-lg`}>
                          <stat.icon className="w-5 h-5 text-white" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Revenue Chart */}
            <Card className="border-0 shadow-md lg:col-span-2">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="font-bold text-lg">الإيرادات الشهرية</h3>
                    <p className="text-sm text-muted-foreground">آخر 6 أشهر</p>
                  </div>
                  <Badge variant="secondary" className="gap-1">
                    <TrendingUp className="w-3 h-3" />
                    الإيرادات
                  </Badge>
                </div>
                {statsLoading ? (
                  <div className="h-32 bg-muted animate-pulse rounded" />
                ) : (
                  <>
                    <SimpleBarChart
                      data={(stats?.monthlyRevenue || []).map((m: any) => m.revenue)}
                      maxValue={Math.max(...(stats?.monthlyRevenue || []).map((m: any) => m.revenue), 1)}
                      color="bg-emerald-500"
                    />
                    <div className="flex gap-1.5 mt-2">
                      {(stats?.monthlyRevenue || []).map((m: any, i: number) => (
                        <div key={i} className="flex-1 text-center">
                          <span className="text-[10px] text-muted-foreground">{m.month}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Category Distribution */}
            <Card className="border-0 shadow-md">
              <CardContent className="p-6">
                <h3 className="font-bold text-lg mb-4">توزيع التصنيفات</h3>
                {statsLoading ? (
                  <div className="space-y-3">{[...Array(5)].map((_, i) => (<div key={i} className="h-6 bg-muted animate-pulse rounded" />))}</div>
                ) : (
                  <div className="space-y-3">
                    {(stats?.categoryDistribution || []).map((cat: any) => {
                      const total = stats?.books?.total || 1
                      const pct = Math.round((cat.count / total) * 100)
                      return (
                        <div key={cat.category}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium">{categoryMap[cat.category] || cat.category}</span>
                            <span className="text-xs text-muted-foreground">{cat.count} كتاب ({pct}%)</span>
                          </div>
                          <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${categoryColors[cat.category] || 'bg-gray-500'}`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Bottom Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Books */}
            <Card className="border-0 shadow-md">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-lg">الكتب الأكثر تحميلاً</h3>
                  <Badge variant="secondary" className="gap-1">
                    <Crown className="w-3 h-3" />
                    الأفضل
                  </Badge>
                </div>
                {statsLoading ? (
                  <div className="space-y-3">{[...Array(5)].map((_, i) => (<div key={i} className="h-10 bg-muted animate-pulse rounded" />))}</div>
                ) : (stats?.topBooks || []).length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">لا توجد بيانات بعد</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(stats?.topBooks || []).map((book: any, i: number) => (
                      <div key={book.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm ${
                          i === 0 ? 'bg-amber-500' : i === 1 ? 'bg-gray-400' : i === 2 ? 'bg-amber-700' : 'bg-muted text-muted-foreground'
                        }`}>
                          {i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{book.titleAr}</p>
                          <p className="text-xs text-muted-foreground">{book.categoryAr} {book.isFree ? '· مجاني' : `· $${book.price}`}</p>
                        </div>
                        <div className="flex items-center gap-1 text-sm">
                          <Download className="w-3.5 h-3.5 text-muted-foreground" />
                          <span className="font-medium">{book.downloads.toLocaleString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Orders */}
            <Card className="border-0 shadow-md">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-lg">آخر الطلبات</h3>
                  <Button variant="ghost" size="sm" className="text-emerald-600" onClick={() => setActiveTab('orders')}>
                    عرض الكل
                    <ChevronLeft className="w-4 h-4 mr-1" />
                  </Button>
                </div>
                {statsLoading ? (
                  <div className="space-y-3">{[...Array(5)].map((_, i) => (<div key={i} className="h-12 bg-muted animate-pulse rounded" />))}</div>
                ) : (stats?.recentOrders || []).length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Package className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">لا توجد طلبات بعد</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(stats?.recentOrders || []).map((order: any) => (
                      <div key={order.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors">
                        <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                          <CreditCard className="w-4 h-4 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{order.book?.titleAr || 'كتاب'}</p>
                          <p className="text-xs text-muted-foreground">{order.buyerEmail}</p>
                        </div>
                        <div className="text-left">
                          {statusBadge(order.status)}
                          <p className="text-xs font-medium mt-1">${order.amount.toFixed(2)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Quick Stats Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card className="border-0 shadow-sm bg-green-50">
              <CardContent className="p-4 text-center">
                <Gift className="w-6 h-6 mx-auto text-green-600 mb-1" />
                <p className="text-2xl font-bold text-green-700">{stats?.books?.free || 0}</p>
                <p className="text-xs text-green-600">كتاب مجاني</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm bg-amber-50">
              <CardContent className="p-4 text-center">
                <Crown className="w-6 h-6 mx-auto text-amber-600 mb-1" />
                <p className="text-2xl font-bold text-amber-700">{stats?.books?.paid || 0}</p>
                <p className="text-xs text-amber-600">كتاب مدفوع</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm bg-blue-50">
              <CardContent className="p-4 text-center">
                <CheckCircle className="w-6 h-6 mx-auto text-blue-600 mb-1" />
                <p className="text-2xl font-bold text-blue-700">{stats?.orders?.completed || 0}</p>
                <p className="text-xs text-blue-600">طلب مكتمل</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm bg-purple-50">
              <CardContent className="p-4 text-center">
                <Star className="w-6 h-6 mx-auto text-purple-600 mb-1" />
                <p className="text-2xl font-bold text-purple-700">{stats?.books?.featured || 0}</p>
                <p className="text-xs text-purple-600">كتاب مميز</p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* ===== BOOKS TAB ===== */}
      {activeTab === 'books' && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="flex items-center gap-3">
            <div className="flex-1 relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="البحث عن كتاب..." className="pr-10" />
            </div>
            <Badge variant="secondary" className="gap-1 h-9 px-3">
              <BookOpen className="w-3.5 h-3.5" />
              {books.length} كتاب
            </Badge>
          </div>

          {/* Books Table */}
          {booksLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
            </div>
          ) : books.length === 0 ? (
            <div className="text-center py-20">
              <BookOpen className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
              <p className="text-lg text-muted-foreground mb-2">لا توجد كتب بعد</p>
              <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setShowAddForm(true)}>
                <Plus className="w-4 h-4 ml-2" />
                إضافة أول كتاب
              </Button>
            </div>
          ) : (
            <Card className="border-0 shadow-md overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">الكتاب</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">التصنيف</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">السعر</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">التقييم</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">التحميلات</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">الحالة</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {books.map((book) => (
                      <tr key={book.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-12 rounded-md bg-gradient-to-bl ${coverColors[book.category] || 'from-gray-500 to-gray-600'} flex items-center justify-center text-white text-xs font-bold shadow-sm`}>
                              {coverPatterns[book.category]}
                            </div>
                            <div>
                              <p className="font-medium text-sm">{book.titleAr}</p>
                              <p className="text-xs text-muted-foreground">{book.authorAr}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="secondary" className="text-xs">{book.categoryAr}</Badge>
                        </td>
                        <td className="py-3 px-4">
                          {book.isFree ? (
                            <Badge className="bg-green-100 text-green-700 border-0 text-xs">مجاني</Badge>
                          ) : (
                            <span className="font-medium text-sm">${book.price.toFixed(2)}</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span className="text-sm">{book.rating}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-sm text-muted-foreground">{book.downloads.toLocaleString()}</td>
                        <td className="py-3 px-4">
                          <div className="flex gap-1">
                            {book.featured && <Badge className="bg-purple-100 text-purple-700 border-0 text-xs">مميز</Badge>}
                            {book.isFree && <Badge className="bg-green-100 text-green-700 border-0 text-xs">مجاني</Badge>}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-blue-50 hover:text-blue-600" onClick={() => startEdit(book)}>
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleDeleteBook(book.id)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ===== ORDERS TAB ===== */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex items-center gap-3 flex-wrap">
            {[
              { key: 'all', label: 'الكل', count: stats?.orders?.total || 0 },
              { key: 'completed', label: 'مكتمل', count: stats?.orders?.completed || 0 },
              { key: 'pending', label: 'معلق', count: stats?.orders?.pending || 0 },
            ].map((filter) => (
              <button
                key={filter.key}
                onClick={() => setOrdersFilter(filter.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  ordersFilter === filter.key
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                {filter.label}
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                  ordersFilter === filter.key ? 'bg-white/20' : 'bg-background'
                }`}>
                  {filter.count}
                </span>
              </button>
            ))}
          </div>

          {/* Orders Table */}
          {ordersLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-20">
              <Package className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
              <p className="text-lg text-muted-foreground mb-2">لا توجد طلبات</p>
              <p className="text-sm text-muted-foreground">ستظهر الطلبات هنا عند قيام العملاء بشراء الكتب</p>
            </div>
          ) : (
            <Card className="border-0 shadow-md overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">الطلب</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">الكتاب</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">المشتري</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">المبلغ</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">الحالة</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">التاريخ</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order: any) => (
                      <tr key={order.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-mono text-xs text-muted-foreground">{order.id.slice(0, 12)}...</p>
                          {order.paypalOrderId && (
                            <p className="text-[10px] text-muted-foreground mt-0.5">PayPal: {order.paypalOrderId.slice(0, 15)}...</p>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div>
                            <p className="font-medium text-sm">{order.book?.titleAr || 'غير معروف'}</p>
                            <p className="text-xs text-muted-foreground">{order.book?.categoryAr || ''}</p>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                            <span className="text-sm">{order.buyerEmail}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-emerald-600">${order.amount.toFixed(2)}</span>
                        </td>
                        <td className="py-3 px-4">
                          {statusBadge(order.status)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Calendar className="w-3.5 h-3.5" />
                            {new Date(order.createdAt).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' })}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex gap-1">
                            {order.status === 'pending' && (
                              <Button variant="ghost" size="icon" className="h-7 w-7 hover:bg-green-50 hover:text-green-600" title="تأكيد الطلب" onClick={() => updateOrderStatus(order.id, 'completed')}>
                                <CheckCircle className="w-3.5 h-3.5" />
                              </Button>
                            )}
                            {order.status === 'completed' && (
                              <Button variant="ghost" size="icon" className="h-7 w-7 hover:bg-blue-50 hover:text-blue-600" title="استرداد" onClick={() => updateOrderStatus(order.id, 'refunded')}>
                                <RotateCcw className="w-3.5 h-3.5" />
                              </Button>
                            )}
                            {(order.status === 'pending' || order.status === 'completed') && (
                              <Button variant="ghost" size="icon" className="h-7 w-7 hover:bg-red-50 hover:text-red-600" title="إلغاء" onClick={() => updateOrderStatus(order.id, 'cancelled')}>
                                <Ban className="w-3.5 h-3.5" />
                              </Button>
                            )}
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10" title="حذف" onClick={() => deleteOrder(order.id)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Add/Edit Book Dialog */}
      <Dialog open={showAddForm} onOpenChange={setShowAddForm}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              {editingBook ? <Pencil className="w-5 h-5 text-emerald-600" /> : <Plus className="w-5 h-5 text-emerald-600" />}
              {editingBook ? 'تعديل كتاب' : 'إضافة كتاب جديد'}
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">عنوان الكتاب (عربي) *</label>
              <Input placeholder="مثال: فن البرمجة" value={formData.titleAr} onChange={(e) => setFormData({ ...formData, titleAr: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">عنوان الكتاب (إنجليزي) *</label>
              <Input placeholder="e.g. The Art of Programming" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">المؤلف (عربي) *</label>
              <Input placeholder="اسم المؤلف بالعربية" value={formData.authorAr} onChange={(e) => setFormData({ ...formData, authorAr: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">المؤلف (إنجليزي) *</label>
              <Input placeholder="Author name in English" value={formData.author} onChange={(e) => setFormData({ ...formData, author: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-medium mb-1.5 block">الوصف (عربي)</label>
              <textarea
                className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="وصف الكتاب بالعربية..."
                value={formData.descriptionAr}
                onChange={(e) => setFormData({ ...formData, descriptionAr: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-medium mb-1.5 block">الوصف (إنجليزي)</label>
              <textarea
                className="w-full min-h-[60px] rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Book description in English..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">السعر ($)</label>
              <Input type="number" step="0.01" placeholder="0.00" value={formData.price} onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">عدد الصفحات</label>
              <Input type="number" placeholder="0" value={formData.pages} onChange={(e) => setFormData({ ...formData, pages: parseInt(e.target.value) || 0 })} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">التصنيف</label>
              <select
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value, categoryAr: categoryMap[e.target.value] || '' })}
              >
                {Object.entries(categoryMap).map(([key, value]) => (
                  <option key={key} value={key}>{value}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">اللغة</label>
              <select
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                value={formData.language}
                onChange={(e) => setFormData({ ...formData, language: e.target.value })}
              >
                <option value="arabic">العربية</option>
                <option value="english">English</option>
              </select>
            </div>
            <div className="flex items-center gap-6 sm:col-span-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={formData.isFree} onChange={(e) => setFormData({ ...formData, isFree: e.target.checked, price: e.target.checked ? 0 : formData.price })} className="rounded" />
                <span className="text-sm">كتاب مجاني</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={formData.featured} onChange={(e) => setFormData({ ...formData, featured: e.target.checked })} className="rounded" />
                <span className="text-sm">كتاب مميز</span>
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => { setShowAddForm(false); setEditingBook(null); }}>إلغاء</Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={handleSave} disabled={!formData.titleAr || !formData.authorAr}>
              {editingBook ? 'تحديث الكتاب' : 'إضافة الكتاب'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ==================== SEARCH VIEW ====================
function SearchView() {
  const { searchQuery, setSelectedBookId, setCurrentView } = useBookmaxStore()
  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (searchQuery) {
      fetchBooks()
    }
  }, [searchQuery])

  const fetchBooks = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/books?search=${encodeURIComponent(searchQuery)}`)
      const data = await res.json()
      setBooks(data)
    } catch (error) {
      console.error('Error searching books:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-2">نتائج البحث</h1>
      <p className="text-muted-foreground mb-8">البحث عن: &quot;{searchQuery}&quot;</p>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        </div>
      ) : books.length === 0 ? (
        <div className="text-center py-20">
          <Search className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
          <p className="text-lg text-muted-foreground">لا توجد نتائج للبحث</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {books.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              onClick={() => {
                setSelectedBookId(book.id)
                setCurrentView('bookDetail')
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ==================== FOOTER ====================
function Footer() {
  return (
    <footer className="bg-foreground text-background mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold">BOOKMAX</h3>
                <p className="text-xs text-background/60">مكتبة الكتب الإلكترونية</p>
              </div>
            </div>
            <p className="text-sm text-background/70 leading-relaxed">
              مكتبة إلكترونية شاملة تضم آلاف الكتب في مختلف المجالات. كتب مجانية ومدفوعة بأسعار تنافسية.
            </p>
          </div>

          <div>
            <h4 className="font-bold mb-4">روابط سريعة</h4>
            <ul className="space-y-2 text-sm text-background/70">
              <li><span className="hover:text-background cursor-pointer transition-colors">الرئيسية</span></li>
              <li><span className="hover:text-background cursor-pointer transition-colors">الكتب المجانية</span></li>
              <li><span className="hover:text-background cursor-pointer transition-colors">الكتب المدفوعة</span></li>
              <li><span className="hover:text-background cursor-pointer transition-colors">كتبي</span></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold mb-4">التصنيفات</h4>
            <ul className="space-y-2 text-sm text-background/70">
              <li><span className="hover:text-background cursor-pointer transition-colors">برمجة</span></li>
              <li><span className="hover:text-background cursor-pointer transition-colors">ذكاء اصطناعي</span></li>
              <li><span className="hover:text-background cursor-pointer transition-colors">أدب</span></li>
              <li><span className="hover:text-background cursor-pointer transition-colors">تطوير الذات</span></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold mb-4">طرق الدفع</h4>
            <div className="flex items-center gap-2 mb-4">
              <div className="bg-blue-600 text-white px-3 py-1.5 rounded text-xs font-bold">PayPal</div>
            </div>
            <p className="text-sm text-background/70 leading-relaxed">
              جميع المعاملات المالية محمية ومشفرة بالكامل عبر PayPal.
            </p>
          </div>
        </div>

        <Separator className="my-8 bg-background/10" />

        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-background/50">
          <p>© 2026 BOOKMAX. جميع الحقوق محفوظة.</p>
          <div className="flex items-center gap-1">
            <Shield className="w-4 h-4" />
            <span>دفع آمن عبر PayPal</span>
          </div>
        </div>
      </div>
    </footer>
  )
}

// ==================== BOOK DETAIL WRAPPER ====================
function BookDetailWrapper({ bookId, onBack }: { bookId: string; onBack: () => void }) {
  const [book, setBook] = useState<Book | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    fetch(`/api/books/${bookId}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          setBook(data)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [bookId])

  if (loading || !book) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-center py-40">
          <Loader2 className="w-10 h-10 animate-spin text-emerald-600" />
        </div>
      </div>
    )
  }

  return <BookDetail book={book} onBack={onBack} />
}

// ==================== MAIN PAGE ====================
export default function BookmaxPage() {
  const { currentView, selectedBookId, setCurrentView, setSelectedBookId } = useBookmaxStore()

  const handleBackFromDetail = () => {
    setSelectedBookId(null)
    setCurrentView('home')
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <AnimatePresence mode="wait">
          {currentView === 'home' && (
            <motion.div key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <HomeView />
            </motion.div>
          )}
          {currentView === 'bookDetail' && selectedBookId && (
            <motion.div key="detail" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <BookDetailWrapper bookId={selectedBookId} onBack={handleBackFromDetail} />
            </motion.div>
          )}
          {currentView === 'checkout' && (
            <motion.div key="checkout" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <CheckoutView />
            </motion.div>
          )}
          {currentView === 'myBooks' && (
            <motion.div key="mybooks" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <MyBooksView />
            </motion.div>
          )}
          {currentView === 'admin' && (
            <motion.div key="admin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <AdminView />
            </motion.div>
          )}
          {currentView === 'search' && (
            <motion.div key="search" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <SearchView />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      <Footer />
    </div>
  )
}
