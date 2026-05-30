import { NextResponse } from 'next/server'
import { capturePayPalOrder } from '@/lib/paypal'
import { db } from '@/lib/db'

export async function POST(request: Request) {
  try {
    const { orderId, bookId, buyerEmail, amount } = await request.json()

    if (!orderId || !bookId || !buyerEmail || !amount) {
      return NextResponse.json(
        { error: 'orderId, bookId, buyerEmail, and amount are required' },
        { status: 400 }
      )
    }

    const captureResult = await capturePayPalOrder(orderId)

    if (captureResult.status === 'COMPLETED') {
      // Save order to database
      const order = await db.order.create({
        data: {
          bookId,
          buyerEmail,
          paypalOrderId: orderId,
          amount,
          status: 'completed',
        },
      })

      // Increment download count
      await db.book.update({
        where: { id: bookId },
        data: { downloads: { increment: 1 } },
      })

      return NextResponse.json({ success: true, order })
    } else {
      return NextResponse.json(
        { error: 'Payment capture failed', details: captureResult },
        { status: 400 }
      )
    }
  } catch (error) {
    console.error('Error capturing PayPal order:', error)
    return NextResponse.json(
      { error: 'Failed to capture PayPal order' },
      { status: 500 }
    )
  }
}
