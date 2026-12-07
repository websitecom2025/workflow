/// buildOrderRows — bangun array payload industrial_reservations dari quote dan form order.
/// service_name identik dengan amber-coffee-app/src/lib/api.js:71-89 agar kasir tidak perlu berubah.
export function buildOrderRows({ slug, member, quote, form, payment, groupInvoiceId, date, time } = {}) {
  const lines = Array.isArray(quote?.lines) ? quote.lines : [];

  const paymentMap = {
    BALANCE: 'SALDO MEMBER',
    QRIS: 'QRIS',
    CASH: 'TUNAI DI LOKASI',
  };
  const payment_method = paymentMap[payment] || String(payment || '');

  let typeLabel;
  if (form.type === 'DINE_IN') {
    typeLabel = `Dine In Meja ${form.table || '-'}`;
  } else if (form.type === 'TAKE_AWAY') {
    typeLabel = 'Take Away';
  } else {
    typeLabel = '';
  }

  const notesTag = form.notes && form.notes.trim()
    ? ` [Catatan: ${form.notes.trim()}]`
    : '';

  return lines.map((line) => {
    const name = line.name || '';
    const qty = Number(line.qty) || 1;
    const addonNames = line.addonNames ? String(line.addonNames) : '';
    const addonText = addonNames ? ` + ${addonNames}` : '';

    const service_name = `[PRODUK] ${qty > 1 ? `${qty}x ` : ''}${name}${addonText} (${typeLabel})${notesTag}`;

    const lineTotal = Number(line.lineTotal) || 0;
    const lineDiscount = Number(line.lineDiscount) || 0;

    return {
      service_name,
      member_id: member.member_id,
      total_price: Math.max(0, lineTotal - lineDiscount),
      discount_total: lineDiscount,
      payment_method,
      promo_snapshot: Array.isArray(quote?.promoLogs) ? quote.promoLogs : [],
    };
  });
}