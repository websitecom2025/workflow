import { NextResponse } from 'next/server';

/**
 * STEP 2 — WA NOTIFICATION ENGINE (via Fonnte API)
 * Route: POST /api/wa-notify
 * Body: { token, target, message }
 * Zero dependency on existing features.
 */
export async function POST(request) {
  try {
    const { token, target, message } = await request.json();

    if (!token || !target || !message) {
      return NextResponse.json({ error: 'Token, target, dan message wajib diisi.' }, { status: 400 });
    }

    // Bersihkan nomor WA: pastikan format internasional (62xxx)
    const cleanTarget = target
      .replace(/\D/g, '')
      .replace(/^08/, '628')
      .replace(/^8/, '628');

    const response = await fetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: {
        'Authorization': token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        target: cleanTarget,
        message: message,
        countryCode: '62',
      }),
    });

    const result = await response.json();

    if (!response.ok || result.status === false) {
      return NextResponse.json({ error: result.reason || 'Fonnte API error.' }, { status: 500 });
    }

    return NextResponse.json({ success: true, detail: result });
  } catch (error) {
    console.error('[WA-NOTIFY ERROR]', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
