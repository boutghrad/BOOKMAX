import { NextResponse } from 'next/server'
import { createPayPalOrder } from '@/lib/paypal'

export async function POST(request: Request) {
  try {
    const { amount, bookTitle, bookId } = await request.json()

    if (!amount || !bookTitle || !bookId) {
      return NextResponse.json(
        { error: 'Amount, bookTitle, and bookId are required' },
        { status: 400 }
      )
    }

    const orderId = await createPayPalOrder(amount, bookTitle, bookId)

    return NextResponse.json({ orderId })
  } catch (error) {
    console.error('Error creating PayPal order:', error)
    return NextResponse.json(
      { error: 'Failed to create PayPal order' },
      { status: 500 }
    )
  }
}
