import { NextResponse } from 'next/server'
import { capturePayPalOrder, verifyPayPalOrder } from '@/lib/paypal'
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

    // Capture the PayPal order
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

      return NextResponse.json({ 
        success: true, 
        order,
        downloadUrl: `/api/download/${bookId}?orderId=${order.id}`
      })
    } else {
      // Save as failed order
      await db.order.create({
        data: {
          bookId,
          buyerEmail,
          paypalOrderId: orderId,
          amount,
          status: 'failed',
        },
      })

      return NextResponse.json(
        { error: 'Payment capture failed', status: captureResult.status },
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

// Verify endpoint - check if an order was paid
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const paypalOrderId = searchParams.get('paypalOrderId')

    if (!paypalOrderId) {
      return NextResponse.json({ error: 'paypalOrderId is required' }, { status: 400 })
    }

    const orderDetails = await verifyPayPalOrder(paypalOrderId)
    
    return NextResponse.json({
      status: orderDetails.status,
      orderId: orderDetails.id,
    })
  } catch (error) {
    console.error('Error verifying order:', error)
    return NextResponse.json({ error: 'Failed to verify order' }, { status: 500 })
  }
}
