import { NextResponse } from 'next/server';

export async function POST(req) {
  try {
    const body = await req.json();
    const { order_id, gross_amount, customer_details, server_key, is_production } = body;

    if (!server_key) {
      return NextResponse.json({ error: 'Server key is required' }, { status: 400 });
    }

    const apiUrl = is_production 
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

    // Midtrans uses Basic Auth with Server Key as username and empty password
    const authString = Buffer.from(`${server_key}:`).toString('base64');

    const payload = {
      transaction_details: {
        order_id: order_id,
        gross_amount: Math.round(gross_amount),
      },
      customer_details: {
        first_name: customer_details.name || 'Customer',
        phone: customer_details.phone || '08123456789',
      }
    };

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Authorization': `Basic ${authString}`
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Midtrans API Error:', data);
      return NextResponse.json({ error: data.error_messages ? data.error_messages[0] : 'Failed to generate token' }, { status: response.status });
    }

    return NextResponse.json({ token: data.token, redirect_url: data.redirect_url });

  } catch (error) {
    console.error('Error generating Midtrans token:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
