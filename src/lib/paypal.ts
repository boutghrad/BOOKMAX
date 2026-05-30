// PayPal Live configuration
export const PAYPAL_CLIENT_ID = 'ASY1Xcl-BtLYssHLZMtfwNY3UrDwHJ5YgQ-HM8Sn3-2BeFhMgeQ14Pcdk2YaczD4rr1kAK779MHmglmE';
export const PAYPAL_SECRET = 'EKaVf_2YZWagNnMxReYKeX6foEgD3yBagRDQsA28vnvCIuvkGNShMGbiRUnXFOFAK4b3E3vpvnvBy3qQ';
// LIVE PayPal API (not sandbox)
export const PAYPAL_BASE = 'https://api-m.paypal.com';

// Get PayPal Access Token
export async function getPayPalAccessToken(): Promise<string> {
  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_SECRET}`).toString('base64');
  
  const response = await fetch(`${PAYPAL_BASE}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!response.ok) {
    const errorData = await response.text();
    console.error('PayPal auth error:', errorData);
    throw new Error('Failed to get PayPal access token');
  }

  const data = await response.json();
  return data.access_token;
}

// Create PayPal Order
export async function createPayPalOrder(amount: number, bookTitle: string, bookId: string): Promise<{ orderId: string; approvalUrl: string }> {
  const accessToken = await getPayPalAccessToken();
  
  const response = await fetch(`${PAYPAL_BASE}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: bookId,
          amount: {
            currency_code: 'USD',
            value: amount.toFixed(2),
          },
          description: `BOOKMAX - ${bookTitle}`,
        },
      ],
      application_context: {
        brand_name: 'BOOKMAX',
        landing_page: 'BILLING',
        user_action: 'PAY_NOW',
        return_url: `${process.env.NEXT_PUBLIC_BASE_URL || ''}/?payment=success&bookId=${bookId}`,
        cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL || ''}/?payment=cancel`,
      },
    }),
  });

  if (!response.ok) {
    const errorData = await response.text();
    console.error('PayPal create order error:', errorData);
    throw new Error('Failed to create PayPal order');
  }

  const data = await response.json();
  
  // Extract approval URL
  const approvalUrl = data.links?.find((link: any) => link.rel === 'approve')?.href || '';
  
  return { orderId: data.id, approvalUrl };
}

// Capture PayPal Order
export async function capturePayPalOrder(orderId: string): Promise<any> {
  const accessToken = await getPayPalAccessToken();
  
  const response = await fetch(`${PAYPAL_BASE}/v2/checkout/orders/${orderId}/capture`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorData = await response.text();
    console.error('PayPal capture error:', errorData);
    throw new Error('Failed to capture PayPal order');
  }

  const data = await response.json();
  return data;
}

// Verify PayPal Order (check if payment was completed)
export async function verifyPayPalOrder(orderId: string): Promise<any> {
  const accessToken = await getPayPalAccessToken();
  
  const response = await fetch(`${PAYPAL_BASE}/v2/checkout/orders/${orderId}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('Failed to verify PayPal order');
  }

  const data = await response.json();
  return data;
}
