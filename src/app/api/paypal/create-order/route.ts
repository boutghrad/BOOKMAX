import { NextResponse } from 'next/server'
import { createPayPalOrder } from '@/lib/paypal'

export async function POST(request: Request) {
  try {
    const { amount, bookTitle } = await request.json()

    if (!amount || !bookTitle) {
      return NextResponse.json(
        { error: 'Amount and bookTitle are required' },
        { status: 400 }
      )
    }

    const orderId = await createPayPalOrder(amount, bookTitle)

    return NextResponse.json({ orderId })
  } catch (error) {
    console.error('Error creating PayPal order:', error)
    return NextResponse.json(
      { error: 'Failed to create PayPal order' },
      { status: 500 }
    )
  }
}
