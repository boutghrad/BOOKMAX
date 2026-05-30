// PayPal configuration
export const PAYPAL_CLIENT_ID = 'ASY1Xcl-BtLYssHLZMtfwNY3UrDwHJ5YgQ-HM8Sn3-2BeFhMgeQ14Pcdk2YaczD4rr1kAK779MHmglmE';
export const PAYPAL_SECRET = 'EKaVf_2YZWagNnMxReYKeX6foEgD3yBagRDQsA28vnvCIuvkGNShMGbiRUnXFOFAK4b3E3vpvnvBy3qQ';
export const PAYPAL_BASE = 'https://api-m.sandbox.paypal.com';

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

  const data = await response.json();
  return data.access_token;
}

// Create PayPal Order
export async function createPayPalOrder(amount: number, bookTitle: string): Promise<string> {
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
          amount: {
            currency_code: 'USD',
            value: amount.toFixed(2),
          },
          description: `BOOKMAX - ${bookTitle}`,
        },
      ],
    }),
  });

  const data = await response.json();
  return data.id;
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

  const data = await response.json();
  return data;
}
