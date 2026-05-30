import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    // Total books
    const totalBooks = await db.book.count()
    
    // Free books
    const freeBooks = await db.book.count({ where: { isFree: true } })
    
    // Paid books
    const paidBooks = await db.book.count({ where: { isFree: false } })
    
    // Featured books
    const featuredBooks = await db.book.count({ where: { featured: true } })
    
    // Total downloads
    const books = await db.book.findMany({ select: { downloads: true } })
    const totalDownloads = books.reduce((sum, b) => sum + b.downloads, 0)
    
    // Orders stats
    const totalOrders = await db.order.count()
    const completedOrders = await db.order.count({ where: { status: 'completed' } })
    const pendingOrders = await db.order.count({ where: { status: 'pending' } })
    
    // Total revenue from completed orders
    const orders = await db.order.findMany({
      where: { status: 'completed' },
      select: { amount: true, createdAt: true },
    })
    const totalRevenue = orders.reduce((sum, o) => sum + o.amount, 0)
    
    // Revenue by month (last 6 months)
    const now = new Date()
    const monthlyRevenue: { month: string; revenue: number; orders: number }[] = []
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 1)
      const monthOrders = orders.filter(o => {
        const d = new Date(o.createdAt)
        return d >= monthStart && d < monthEnd
      })
      const monthName = monthStart.toLocaleDateString('ar-EG', { month: 'long' })
      monthlyRevenue.push({
        month: monthName,
        revenue: monthOrders.reduce((s, o) => s + o.amount, 0),
        orders: monthOrders.length,
      })
    }
    
    // Category distribution
    const categoryStats = await db.book.groupBy({
      by: ['category'],
      _count: { category: true },
    })
    const categoryDistribution = categoryStats.map(c => ({
      category: c.category,
      count: c._count.category,
    }))
    
    // Recent orders (last 10)
    const recentOrders = await db.order.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { book: { select: { titleAr: true, title: true, categoryAr: true } } },
    })
    
    // Top downloaded books
    const topBooks = await db.book.findMany({
      take: 5,
      orderBy: { downloads: 'desc' },
      select: {
        id: true,
        titleAr: true,
        title: true,
        downloads: true,
        price: true,
        isFree: true,
        categoryAr: true,
      },
    })
    
    return NextResponse.json({
      books: { total: totalBooks, free: freeBooks, paid: paidBooks, featured: featuredBooks },
      downloads: totalDownloads,
      orders: { total: totalOrders, completed: completedOrders, pending: pendingOrders },
      revenue: { total: totalRevenue },
      monthlyRevenue,
      categoryDistribution,
      recentOrders,
      topBooks,
    })
  } catch (error) {
    console.error('Error fetching admin stats:', error)
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 })
  }
}
