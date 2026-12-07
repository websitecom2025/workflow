// Klien Snap Midtrans. Server key hanya dibaca di server dari
// studio_settings.midtrans_server_key — tidak pernah dikirim ke klien.

export async function createSnapTransaction({ serverKey, isProduction, orderId, amount, customer } = {}) {
  if (!serverKey) {
    const err = new Error('Midtrans belum diatur di Admin → Pengaturan.');
    err.code = 'MIDTRANS_NOT_CONFIGURED';
    err.status = 503;
    throw err;
  }

  const base = isProduction ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com';
  const auth = Buffer.from(`${serverKey}:`).toString('base64');

  const res = await fetch(`${base}/snap/v1/transactions`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      transaction_details: { order_id: orderId, gross_amount: Math.round(Number(amount) || 0) },
      customer_details: {
        first_name: customer?.name || 'Member',
        phone: customer?.phone || undefined,
        email: customer?.email || undefined,
      },
    }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.token) {
    const err = new Error('Gagal membuat transaksi Midtrans. Coba lagi.');
    err.code = 'SNAP_FAILED';
    err.status = 502;
    err.detail = data?.error_messages || null;
    throw err;
  }

  return { token: data.token, redirectUrl: data.redirect_url || null };
}
