"use client";
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { compressProofImage } from '../../utils/imageUtils';
import Image from 'next/image';
import { ShoppingCart, X, Loader2, PlayCircle, MapPin, Heart, CheckCircle, MessageCircle, Search, Star, Clock, Trash2, Plus, Minus, Tag, ShoppingBag } from 'lucide-react';

// ============================================================
// HELPERS
// ============================================================
const getTodayDateString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const getCurrentTimeString = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const formatStopwatch = (seconds) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};
const calculateElapsedSeconds = (createdAt) => {
  if (!createdAt) return 0;
  return Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000);
};
const parseCustomerOrderDetail = (serviceName) => {
  const detail = { mainItem: serviceName, addons: [], notes: '', orderType: '' };
  const notesMatch = serviceName.match(/\[Catatan:\s*([^\]]+)\]/);
  if (notesMatch) detail.notes = notesMatch[1];
  const typeMatch = serviceName.match(/\((Dine In Meja\s*\S+|Take Away)\)/);
  if (typeMatch) detail.orderType = typeMatch[1];
  const clean = serviceName.replace(/^\[PRODUK\]\s*/i, '').replace(/\s*\[Catatan:[^\]]+\]/g, '').replace(/\s*\([^)]+\)$/, '').trim();
  const parts = clean.split(' + ');
  detail.mainItem = parts[0] || serviceName;
  if (parts.length > 1) detail.addons = parts.slice(1);
  return detail;
};

// ============================================================
// CART PROMO ENGINE (di level seluruh cart)
// ============================================================
function computeCartPromos(cart, activePromoRules) {
  let globalDiscount = 0;
  let itemDiscounts = {}; // cartItemId => discountAmount
  const promoLogs = [];

  for (const rule of (activePromoRules || [])) {
    const rd = rule.rule_data || {};

    if (rule.discount_type === 'PERCENTAGE') {
      // Apply % discount ke setiap item yang cocok
      for (const item of cart) {
        if ((rd.product_ids || []).includes(item.productId)) {
          const disc = Math.round((item.price * (rd.discount_pct || 0)) / 100) * (item.qty || 1);
          itemDiscounts[item.cartId] = (itemDiscounts[item.cartId] || 0) + disc;
          promoLogs.push({ rule: rule.name, type: 'PERCENTAGE', itemName: item.name, discount: disc });
        }
      }
    }

    if (rule.discount_type === 'BUY_X_GET_Y') {
      const buyIds = rd.buy_product_ids || [];
      const getIds = rd.get_product_ids || [];
      const buyQty = rd.buy_qty || 2;
      const getQty = rd.get_qty || 1;
      const getDiscPct = rd.get_discount_pct != null ? rd.get_discount_pct : 100;

      // Hitung total qty item "buy"
      const buyItems = cart.filter(c => buyIds.includes(c.productId));
      const totalBuyQty = buyItems.reduce((s, c) => s + (c.qty || 1), 0);
      const sets = Math.floor(totalBuyQty / buyQty);

      if (sets > 0) {
        // Discount item "get"
        const getItems = cart.filter(c => getIds.includes(c.productId));
        let remainingSets = sets * getQty;
        for (const item of getItems) {
          if (remainingSets <= 0) break;
          const eligibleQty = Math.min(item.qty || 1, remainingSets);
          const disc = Math.round(item.price * eligibleQty * (getDiscPct / 100));
          itemDiscounts[item.cartId] = (itemDiscounts[item.cartId] || 0) + disc;
          promoLogs.push({ rule: rule.name, type: 'BUY_X_GET_Y', itemName: item.name, discount: disc });
          remainingSets -= eligibleQty;
        }
      }
    }

    if (rule.discount_type === 'VOLUME_THRESHOLD') {
      const minAmount = rd.min_amount || 0;
      const discountAmt = rd.discount_amount || 0;
      const discountPct = rd.discount_pct || 0;
      const subTotal = cart.reduce((s, c) => s + (c.price * (c.qty || 1)), 0);
      if (subTotal >= minAmount) {
        const disc = discountAmt > 0 ? discountAmt : Math.round(subTotal * (discountPct / 100));
        globalDiscount += disc;
        promoLogs.push({ rule: rule.name, type: 'VOLUME_THRESHOLD', discount: disc });
      }
    }

    if (rule.discount_type === 'CROSS_SELL') {
      const triggerIds = rd.trigger_product_ids || [];
      const targetIds = rd.target_product_ids || [];
      const targetDiscPct = rd.target_discount_pct || 0;
      const hasTrigger = cart.some(c => triggerIds.includes(c.productId));
      if (hasTrigger) {
        for (const item of cart) {
          if (targetIds.includes(item.productId)) {
            const disc = Math.round(item.price * (item.qty || 1) * (targetDiscPct / 100));
            itemDiscounts[item.cartId] = (itemDiscounts[item.cartId] || 0) + disc;
            promoLogs.push({ rule: rule.name, type: 'CROSS_SELL', itemName: item.name, discount: disc });
          }
        }
      }
    }
  }

  return { itemDiscounts, globalDiscount, promoLogs };
}

// ============================================================
// MAIN COMPONENT
// ============================================================
export default function FnBCustomerPage({
  data,
  params,
  tableNumber,
  handleOmniAction,
  platformStatus,
  platformMsg,
  hiddenMenus,
  loadAll
}) {
  // ─── Category & Search ───────────────────────────────────────
  const [selectedCat, setSelectedCat] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  // ─── Discount Engine ─────────────────────────────────────────
  const [fnbDiscounts, setFnbDiscounts] = useState([]);

  // ─── 🛒 MULTI-ITEM CART STATE ────────────────────────────────
  const [cart, setCart] = useState([]); // { cartId, productId, name, price, qty, addons, addonNames }
  const [showCart, setShowCart] = useState(false);
  const [cartCheckoutForm, setCartCheckoutForm] = useState({
    name: '',
    wa: '',
    method: '',
    type: tableNumber ? 'DINE_IN' : 'TAKE_AWAY',
    table: tableNumber || '',
    notes: ''
  });
  const [cartProofUrl, setCartProofUrl] = useState(null);
  const [uploadingCartProof, setUploadingCartProof] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  // ─── Product Detail Modal ─────────────────────────────────────
  const [selectedProd, setSelectedProd] = useState(null);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [qty, setQty] = useState(1);

  // ─── ⭐ RATING STATE ─────────────────────────────────────────
  const [productRatings, setProductRatings] = useState({}); // { productId: [rating...] }
  const [ratingForm, setRatingForm] = useState({ name: '', phone: '', stars: 5, comment: '' });
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [showRatingSection, setShowRatingSection] = useState(false);

  // ─── Favorites ───────────────────────────────────────────────
  const [favorites, setFavorites] = useState([]);

  // ─── Checkout Form (single-item legacy, kept for compatibility) ─
  const [form, setForm] = useState({
    name: '',
    wa: '',
    method: '',
    type: tableNumber ? 'DINE_IN' : 'TAKE_AWAY',
    table: tableNumber || '',
    notes: ''
  });
  const [proofUrl, setProofUrl] = useState(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // ─── Tracking ────────────────────────────────────────────────
  const [isSplashLoading, setIsSplashLoading] = useState(true);
  const [activeOrderIds, setActiveOrderIds] = useState([]);
  const [orderCreatedTimes, setOrderCreatedTimes] = useState({});
  const [trackedOrders, setTrackedOrders] = useState([]);
  const [tick, setTick] = useState(0);
  const [orderReadyBanner, setOrderReadyBanner] = useState(false);

  // ─── Responsive ──────────────────────────────────────────────
  const [isTablet, setIsTablet] = useState(false);
  useEffect(() => {
    const handleResize = () => setIsTablet(window.innerWidth >= 768);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // ─── Splash ──────────────────────────────────────────────────
  useEffect(() => {
    const t = setTimeout(() => setIsSplashLoading(false), 2500);
    return () => clearTimeout(t);
  }, []);

  // ─── Restore active order tracking dari localStorage ─────────
  useEffect(() => {
    const activeKey = `fnb_active_orders_${params.slug}`;
    const timeKey = `fnb_active_orders_time_${params.slug}`;
    try {
      let storedIds = localStorage.getItem(activeKey);
      let storedTimes = localStorage.getItem(timeKey);
      // Legacy migration
      if (!storedIds) {
        const legacyId = localStorage.getItem(`fnb_active_order_${params.slug}`);
        const legacyTime = localStorage.getItem(`fnb_active_order_time_${params.slug}`);
        if (legacyId) {
          storedIds = JSON.stringify([legacyId]);
          storedTimes = legacyTime ? JSON.stringify({ [legacyId]: legacyTime }) : '{}';
          localStorage.setItem(activeKey, storedIds);
          localStorage.setItem(timeKey, storedTimes);
          localStorage.removeItem(`fnb_active_order_${params.slug}`);
          localStorage.removeItem(`fnb_active_order_time_${params.slug}`);
        }
      }
      if (storedIds) {
        const ids = JSON.parse(storedIds);
        if (Array.isArray(ids) && ids.length > 0) setActiveOrderIds(ids);
      }
      if (storedTimes) {
        const times = JSON.parse(storedTimes);
        if (typeof times === 'object') setOrderCreatedTimes(times);
      }
    } catch (_) {}
  }, [params.slug]);

  // ─── Stopwatch tick ──────────────────────────────────────────
  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // ─── Poll tracked orders ─────────────────────────────────────
  useEffect(() => {
    if (activeOrderIds.length === 0) return;
    const pollOrders = async () => {
      try {
        const { data: orders } = await supabase
          .from('industrial_reservations')
          .select('id, status, service_name, total_price, created_at, group_invoice_id')
          .in('id', activeOrderIds);
        if (!orders) return;
        setTrackedOrders(orders);
        const hasCompleted = orders.some(o => o.status === 'COMPLETED');
        if (hasCompleted) {
          const completedId = orders.find(o => o.status === 'COMPLETED')?.id;
          if (completedId) {
            const activeKey = `fnb_active_orders_${params.slug}`;
            const timeKey = `fnb_active_orders_time_${params.slug}`;
            try {
              const stored = localStorage.getItem(activeKey);
              const currentIds = stored ? JSON.parse(stored) : [];
              const nextIds = currentIds.filter(id => id !== String(completedId));
              localStorage.setItem(activeKey, JSON.stringify(nextIds));
              setActiveOrderIds(nextIds);
              const storedTimes = localStorage.getItem(timeKey);
              if (storedTimes) {
                const times = JSON.parse(storedTimes);
                delete times[completedId];
                localStorage.setItem(timeKey, JSON.stringify(times));
                setOrderCreatedTimes(times);
              }
            } catch (_) {}
          }
          setOrderReadyBanner(true);
          setTimeout(() => setOrderReadyBanner(false), 15000);
        }
      } catch (_) {}
    };
    pollOrders();
    // ✅ OPTIMASI EGRESS: Polling interval status pesanan dinaikkan dari 15s ke 30s
    const interval = setInterval(pollOrders, 30000);
    return () => clearInterval(interval);
  }, [activeOrderIds, params.slug]);

  // ─── Restore favorites ───────────────────────────────────────
  useEffect(() => {
    const favKey = `fnb_favorites_${params.slug}`;
    try {
      const stored = localStorage.getItem(favKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const normalized = parsed.map(item =>
            typeof item === 'object' && item !== null && 'id' in item
              ? item : { id: item, addons: [] }
          );
          setFavorites(normalized);
        }
      }
    } catch (_) { setFavorites([]); }
  }, [params.slug]);

  // ─── Sync tableNumber from parent ────────────────────────────
  useEffect(() => {
    if (tableNumber) {
      setForm(prev => ({ ...prev, type: 'DINE_IN', table: tableNumber }));
      setCartCheckoutForm(prev => ({ ...prev, type: 'DINE_IN', table: tableNumber }));
    }
  }, [tableNumber]);

  // ─── Fetch FnB Discounts ──────────────────────────────────────
  useEffect(() => {
    if (data.settings?.business_type !== 'fnb') return;
    supabase.from('fnb_discounts').select('*').eq('business_slug', params.slug).eq('is_active', true)
      .then(({ data: rules }) => setFnbDiscounts(rules || []));
  }, [params.slug, data.settings?.business_type]);

  // ─── Active promo rules (time-filtered) ──────────────────────
  const activePromoRules = useMemo(() => {
    if (data.settings?.business_type !== 'fnb') return [];
    const now = new Date();
    const currentDay = now.getDay();
    const currentTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const todayDateStr = getTodayDateString();
    return (Array.isArray(fnbDiscounts) ? fnbDiscounts : []).filter(rule => {
      if (!rule?.is_active) return false;
      const schedule = rule.schedule || {};
      if (schedule.type === 'DATE_RANGE') {
        if (schedule.start_date && todayDateStr < schedule.start_date) return false;
        if (schedule.end_date && todayDateStr > schedule.end_date) return false;
      }
      if (schedule.start_time && schedule.end_time) {
        if (currentTimeStr < schedule.start_time || currentTimeStr > schedule.end_time) return false;
      }
      if (schedule.days && Array.isArray(schedule.days) && !schedule.days.includes(currentDay)) return false;
      return true;
    });
  }, [fnbDiscounts, data.settings?.business_type]);

  // ─── Cart Promo Result ────────────────────────────────────────
  const cartPromoResult = useMemo(() => {
    return computeCartPromos(cart, activePromoRules);
  }, [cart, activePromoRules]);

  // ─── Cart Totals ──────────────────────────────────────────────
  const cartSubTotal = useMemo(() => {
    return cart.reduce((s, item) => s + (item.price * (item.qty || 1)), 0);
  }, [cart]);
  const cartTotalItemDiscount = useMemo(() => {
    return Object.values(cartPromoResult.itemDiscounts).reduce((s, v) => s + v, 0);
  }, [cartPromoResult.itemDiscounts]);
  const cartGrandTotal = useMemo(() => {
    return Math.max(0, cartSubTotal - cartTotalItemDiscount - cartPromoResult.globalDiscount);
  }, [cartSubTotal, cartTotalItemDiscount, cartPromoResult.globalDiscount]);
  const cartItemCount = useMemo(() => {
    return cart.reduce((s, item) => s + (item.qty || 1), 0);
  }, [cart]);

  // ─── Product Promo Badge ──────────────────────────────────────
  const getProductPromoInfo = useCallback((productId) => {
    if (!activePromoRules.length) return null;
    for (const rule of activePromoRules) {
      const rd = rule.rule_data || {};
      if (rule.discount_type === 'BUY_X_GET_Y') {
        if ((rd.buy_product_ids || []).includes(productId) || (rd.get_product_ids || []).includes(productId))
          return { label: `BUY ${rd.buy_qty || 2} GET ${rd.get_qty || 1}`, color: '#ff9900', name: rule.name };
      } else if (rule.discount_type === 'PERCENTAGE') {
        if ((rd.product_ids || []).includes(productId))
          return { label: `DISKON ${rd.discount_pct || 0}%`, color: '#00aaff', name: rule.name };
      } else if (rule.discount_type === 'CROSS_SELL') {
        if ((rd.trigger_product_ids || []).includes(productId) || (rd.target_product_ids || []).includes(productId))
          return { label: `+HEMAT ${rd.target_discount_pct || 0}%`, color: '#ff4488', name: rule.name };
      } else if (rule.discount_type === 'VOLUME_THRESHOLD') {
        return { label: `MIN Rp ${((rd.min_amount || 0) / 1000).toFixed(0)}K`, color: '#cc44ff', name: rule.name };
      }
    }
    return null;
  }, [activePromoRules]);

  // ─── Fetch Product Ratings ────────────────────────────────────
  useEffect(() => {
    if (data.settings?.business_type !== 'fnb') return;
    supabase.from('fnb_product_ratings')
      .select('*')
      .eq('business_slug', params.slug)
      .order('created_at', { ascending: false })
      .then(({ data: ratings }) => {
        if (!ratings) return;
        const grouped = {};
        for (const r of ratings) {
          if (!grouped[r.product_id]) grouped[r.product_id] = [];
          grouped[r.product_id].push(r);
        }
        setProductRatings(grouped);
      });
  }, [params.slug, data.settings?.business_type]);

  // ─── Get avg rating for product ──────────────────────────────
  const getProductRating = useCallback((productId) => {
    const ratings = productRatings[productId] || [];
    if (ratings.length === 0) return null;
    const avg = ratings.reduce((s, r) => s + r.stars, 0) / ratings.length;
    return { avg: avg.toFixed(1), count: ratings.length };
  }, [productRatings]);

  // ─── Submit Product Rating ────────────────────────────────────
  const submitRating = async () => {
    if (!ratingForm.name.trim()) return alert('Nama wajib diisi!');
    if (!ratingForm.phone.trim() || ratingForm.phone.trim().length < 9) return alert('Nomor HP tidak valid!');
    if (!selectedProd) return;
    setIsSubmittingRating(true);
    try {
      const cleanPhone = ratingForm.phone.replace(/\D/g, '').replace(/^0/, '62');
      const { error } = await supabase.from('fnb_product_ratings').upsert({
        business_slug: params.slug,
        product_id: selectedProd.id,
        product_name: selectedProd.name,
        customer_name: ratingForm.name.trim(),
        customer_phone: cleanPhone,
        stars: ratingForm.stars,
        comment: ratingForm.comment.trim() || null
      }, { onConflict: 'business_slug,product_id,customer_phone' });
      if (error) throw error;

      // Refresh ratings
      const { data: newRatings } = await supabase.from('fnb_product_ratings')
        .select('*').eq('business_slug', params.slug).order('created_at', { ascending: false });
      if (newRatings) {
        const grouped = {};
        for (const r of newRatings) {
          if (!grouped[r.product_id]) grouped[r.product_id] = [];
          grouped[r.product_id].push(r);
        }
        setProductRatings(grouped);
      }
      alert('⭐ Terima kasih! Rating Anda berhasil disimpan.');
      setRatingForm({ name: '', phone: '', stars: 5, comment: '' });
      setShowRatingSection(false);
    } catch (err) {
      if (err.message?.includes('unique') || err.code === '23505') {
        alert('Anda sudah pernah memberikan rating untuk menu ini. Rating Anda diperbarui!');
      } else {
        alert('Gagal menyimpan rating: ' + err.message);
      }
    } finally {
      setIsSubmittingRating(false);
    }
  };

  // ─── Cart Actions ─────────────────────────────────────────────
  const addToCart = () => {
    if (!selectedProd) return;
    const maxStock = selectedProd.stock_qty != null ? selectedProd.stock_qty : 999;
    const alreadyInCart = cart.filter(c => c.productId === selectedProd.id).reduce((s, c) => s + (c.qty || 1), 0);
    if (alreadyInCart + qty > maxStock && maxStock < 999) {
      alert(`Stok tidak mencukupi! Batas: ${maxStock} unit.`);
      return;
    }

    const cartId = `${selectedProd.id}_${Date.now()}`;
    const discountedUnitPrice = Math.round(
      (selectedProd.price || 0) - ((selectedProd.price || 0) * (selectedProd.discount_pct || 0)) / 100
    );
    const addonTotal = selectedAddons.reduce((s, a) => s + (a.price || 0), 0);
    const unitPrice = discountedUnitPrice + addonTotal;

    setCart(prev => [...prev, {
      cartId,
      productId: selectedProd.id,
      name: selectedProd.name,
      image_url: selectedProd.image_url,
      price: unitPrice,
      basePrice: selectedProd.price,
      discountPct: selectedProd.discount_pct || 0,
      qty,
      addons: [...selectedAddons],
      addonNames: selectedAddons.map(a => a.name).join(', ')
    }]);

    setSelectedProd(null);
    setSelectedAddons([]);
    setQty(1);
    setShowCart(true);
  };

  const removeFromCart = (cartId) => {
    setCart(prev => prev.filter(c => c.cartId !== cartId));
  };

  const changeCartQty = (cartId, delta) => {
    setCart(prev => prev.map(c => {
      if (c.cartId !== cartId) return c;
      const newQty = Math.max(1, (c.qty || 1) + delta);
      return { ...c, qty: newQty };
    }));
  };

  // ─── Cart Checkout ─────────────────────────────────────────────
  const submitCartOrder = async () => {
    if (cart.length === 0) return alert('Keranjang Anda kosong!');
    if (!cartCheckoutForm.name.trim()) return alert('Nama Lengkap wajib diisi!');
    if (!cartCheckoutForm.wa.trim()) return alert('Nomor WhatsApp wajib diisi!');
    if (cartCheckoutForm.type === 'DINE_IN' && !cartCheckoutForm.table) return alert('Nomor Meja wajib diisi!');
    if (!cartCheckoutForm.method) return alert('Pilih Metode Pembayaran!');
    if (cartCheckoutForm.method === 'QR ONLINE' && !cartProofUrl) return alert('Upload Bukti Transfer terlebih dahulu!');

    setIsCheckingOut(true);
    const now = new Date();
    const groupInvoiceId = `GRP-${params.slug.substring(0, 4).toUpperCase()}-${now.getFullYear().toString().slice(-2)}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}-${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}${String(now.getSeconds()).padStart(2,'0')}`;
    const todayDate = getTodayDateString();
    const currentTime = getCurrentTimeString();
    const typeLabel = cartCheckoutForm.type === 'DINE_IN' ? `Dine In Meja ${cartCheckoutForm.table}` : 'Take Away';
    const notesTag = cartCheckoutForm.notes?.trim() ? ` [Catatan: ${cartCheckoutForm.notes.trim()}]` : '';

    try {
      const insertPayloads = cart.map(item => {
        const itemDiscount = cartPromoResult.itemDiscounts[item.cartId] || 0;
        const globalDiscPerItem = cart.length > 0 ? Math.round(cartPromoResult.globalDiscount / cart.length) : 0;
        const finalItemTotal = Math.max(0, (item.price * (item.qty || 1)) - itemDiscount - globalDiscPerItem);

        const addonText = item.addonNames ? ` + ${item.addonNames}` : '';
        const serviceNamePayload = `[PRODUK] ${item.qty > 1 ? `${item.qty}x ` : ''}${item.name}${addonText} (${typeLabel})${notesTag}`;

        return {
          business_slug: params.slug,
          customer_name: cartCheckoutForm.name,
          customer_whatsapp: cartCheckoutForm.wa,
          service_name: serviceNamePayload,
          booking_date: todayDate,
          booking_time: `${currentTime}:00`,
          payment_method: cartCheckoutForm.method,
          proof_url: cartProofUrl,
          total_price: finalItemTotal,
          original_price: item.price * (item.qty || 1),
          discount_type: itemDiscount > 0 ? 'PROMO_FNB' : null,
          group_invoice_id: groupInvoiceId,
          item_qty: item.qty || 1
        };
      });

      const { data: inserted, error } = await supabase
        .from('industrial_reservations')
        .insert(insertPayloads)
        .select('id, created_at');
      if (error) throw error;

      // Save to localStorage for order tracking
      if (inserted?.length > 0) {
        const activeKey = `fnb_active_orders_${params.slug}`;
        const timeKey = `fnb_active_orders_time_${params.slug}`;
        try {
          const stored = localStorage.getItem(activeKey);
          const currentIds = stored ? JSON.parse(stored) : [];
          const newIds = inserted.map(i => String(i.id));
          const nextIds = Array.isArray(currentIds) ? [...currentIds, ...newIds] : newIds;
          localStorage.setItem(activeKey, JSON.stringify(nextIds));

          const storedTimes = localStorage.getItem(timeKey);
          const currentTimes = storedTimes ? JSON.parse(storedTimes) : {};
          inserted.forEach(i => { currentTimes[i.id] = i.created_at; });
          localStorage.setItem(timeKey, JSON.stringify(currentTimes));

          setActiveOrderIds(nextIds);
          setOrderCreatedTimes(currentTimes);
        } catch (_) {}
      }

      // Build WA message struk
      const itemLines = cart.map(item => `• ${item.qty > 1 ? `${item.qty}x ` : ''}${item.name}${item.addonNames ? ` + ${item.addonNames}` : ''}`).join('\n');
      const waMsg = `Halo Tim ${data.settings?.studio_name || 'Cafe'} 👋\n\nPESANAN BARU FnB!\n\n🧾 *No. Group Invoice:* ${groupInvoiceId}\n👤 *Atas Nama:* ${cartCheckoutForm.name}\n\n🛒 *Item Pesanan:*\n${itemLines}\n\n🍽️ *Tipe:* ${typeLabel}${cartCheckoutForm.notes?.trim() ? `\n📝 Catatan: ${cartCheckoutForm.notes}` : ''}\n💰 *Total Tagihan:* Rp ${cartGrandTotal.toLocaleString('id-ID')}\n💳 *Metode:* ${cartCheckoutForm.method}\n\n${cartProofUrl ? `📷 *Bukti Pembayaran:*\n${cartProofUrl}` : '💵 Bayar di kasir / lokasi'}\n\nTerima kasih!`;
      const waLink = `https://api.whatsapp.com/send?phone=${data.settings?.whatsapp_notif || data.settings?.whatsapp_number || ''}&text=${encodeURIComponent(waMsg)}`;

      alert(`🎉 Pesanan berhasil dikirim!\n${cart.length} item dengan Group Invoice: ${groupInvoiceId}\n\nSistem akan mengarahkan ke WhatsApp untuk konfirmasi.`);
      window.location.href = waLink;

      // Reset
      setCart([]);
      setShowCart(false);
      setCartProofUrl(null);
      setCartCheckoutForm(prev => ({ ...prev, name: '', wa: '', method: '', notes: '' }));
    } catch (err) {
      alert('Gagal memproses pesanan: ' + err.message);
    } finally {
      setIsCheckingOut(false);
    }
  };

  // ─── Single Product Checkout (legacy, keep for direct order) ─
  const handleProofUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    try {
      // ✅ OPTIMASI STORAGE: Kompres gambar struk sebelum upload
      const compressedFile = await compressProofImage(file);
      const path = `${params.slug}/proof_${Date.now()}_${compressedFile.name.replace(/\s/g,'_')}`;
      const { error: uploadError } = await supabase.storage.from('portofolio').upload(path, compressedFile);
      if (uploadError) throw uploadError;
      const { data: res } = supabase.storage.from('portofolio').getPublicUrl(path);
      setProofUrl(res.publicUrl);
    } catch (err) {
      alert('Gagal mengunggah bukti transfer: ' + err.message);
    } finally {
      setUploadingProof(false);
    }
  };

  const handleCartProofUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCartProof(true);
    try {
      // ✅ OPTIMASI STORAGE: Kompres gambar struk cart sebelum upload
      const compressedFile = await compressProofImage(file);
      const path = `${params.slug}/proof_cart_${Date.now()}_${compressedFile.name.replace(/\s/g,'_')}`;
      const { error: uploadError } = await supabase.storage.from('portofolio').upload(path, compressedFile);
      if (uploadError) throw uploadError;
      const { data: res } = supabase.storage.from('portofolio').getPublicUrl(path);
      setCartProofUrl(res.publicUrl);
    } catch (err) {
      alert('Gagal mengunggah bukti transfer: ' + err.message);
    } finally {
      setUploadingCartProof(false);
    }
  };

  // ─── Favorites ────────────────────────────────────────────────
  const toggleFavorite = (prodId, currentAddons, e) => {
    if (e) e.stopPropagation();
    const favKey = `fnb_favorites_${params.slug}`;
    const safeArr = Array.isArray(favorites) ? favorites : [];
    const existing = safeArr.find(f => (typeof f === 'object' ? f.id : f) === prodId);
    let newFavs;
    if (existing) {
      newFavs = safeArr.filter(f => (typeof f === 'object' ? f.id : f) !== prodId);
    } else {
      const addonIds = Array.isArray(currentAddons) ? currentAddons.map(a => a.id) : [];
      newFavs = [...safeArr, { id: prodId, addons: addonIds }];
    }
    setFavorites(newFavs);
    try { localStorage.setItem(favKey, JSON.stringify(newFavs)); } catch (_) {}
  };

  const openFavoriteProduct = (p) => {
    const safeArr = Array.isArray(favorites) ? favorites : [];
    const favEntry = safeArr.find(f => (typeof f === 'object' ? f.id : f) === p.id);
    const savedAddonIds = favEntry?.addons || [];
    const restoredAddons = (data.addons || []).filter(a => savedAddonIds.includes(a.id));
    setSelectedProd(p);
    setSelectedAddons(restoredAddons);
    setQty(1);
    setShowRatingSection(false);
  };

  const isFavorite = (prodId) => {
    const safeArr = Array.isArray(favorites) ? favorites : [];
    return safeArr.some(f => (typeof f === 'object' ? f.id : f) === prodId);
  };

  // ─── Categories ───────────────────────────────────────────────
  const categories = useMemo(() => {
    const customCats = data.prefs?.fnb_product_categories;
    if (Array.isArray(customCats) && customCats.length > 0)
      return ['Semua', ...customCats.filter(c => typeof c === 'string' && c.trim() !== '')];
    return ['Semua', 'Espresso Base', 'Blended Base', 'Tea', 'Food', 'Snack', 'Merchandise'];
  }, [data.prefs?.fnb_product_categories]);

  const filteredProducts = useMemo(() => {
    return (data.products || []).filter(p => {
      if (!p) return false;
      const matchCat = selectedCat === 'Semua' || p.category === selectedCat;
      const matchSearch = (p.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.description || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [data.products, selectedCat, searchQuery]);

  const favoriteProducts = useMemo(() => {
    const favArr = Array.isArray(favorites) ? favorites : [];
    const favIds = favArr.map(f => typeof f === 'object' ? f.id : f);
    return (data.products || []).filter(p => p && favIds.includes(p.id));
  }, [data.products, favorites]);

  // ─── Theme ────────────────────────────────────────────────────
  const pColor = data.prefs?.primary_color || '#FFD700';
  const cBg = data.prefs?.card_bg_color || '#111111';
  const tColor = data.prefs?.text_color || '#ffffff';
  const stColor = data.prefs?.subtext_color || '#888888';

  // ─── Platform Status ──────────────────────────────────────────
  if (platformStatus === "SUSPENDED" || platformStatus === "MAINTENANCE") {
    return (
      <div style={{ minHeight: '100vh', background: '#000', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px', textAlign: 'center', color: '#fff' }}>
        <h2 style={{ color: '#ff4444', fontWeight: 'bold' }}>LAYANAN DIHENTIKAN</h2>
        <p style={{ color: '#aaa', margin: '15px 0' }}>{platformMsg || "Layanan sedang dalam perawatan rutin."}</p>
      </div>
    );
  }
  if (platformStatus === "LOCKED_ROUTE") {
    return (
      <div style={{ minHeight: '100vh', background: '#000', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px', textAlign: 'center', color: '#fff' }}>
        <h2 style={{ color: '#ff4444', fontWeight: 'bold' }}>AKSES DIBATASI</h2>
        <p style={{ color: '#aaa', margin: '15px 0' }}>Halaman pemesanan customer saat ini sedang ditutup oleh pihak kafe.</p>
      </div>
    );
  }

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div style={{ background: data.prefs?.bg_color || '#050505', minHeight: '100vh', color: tColor, fontFamily: "'Outfit', sans-serif", paddingBottom: '120px' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800;900&display=swap');
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .category-pill { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
        .category-pill:active { transform: scale(0.92); }
        .product-card { transition: all 0.3s ease; border: 1px solid rgba(255,255,255,0.03); }
        .product-card:hover { transform: translateY(-5px); border-color: ${pColor}44; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
        .input-lux { width: 100%; padding: 15px; background: #111; border: 1px solid #222; border-radius: 15px; color: white; margin-bottom: 15px; font-family: inherit; outline: none; transition: border-color 0.3s; font-size: 15px; box-sizing: border-box; }
        .input-lux:focus { border-color: ${pColor}; }
        .btn-gold { width: 100%; padding: 16px; background: ${pColor}; color: black; border: none; border-radius: 20px; font-weight: 900; font-size: 14px; letter-spacing: 1px; cursor: pointer; font-family: inherit; text-transform: uppercase; transition: all 0.3s; display: flex; align-items: center; justify-content: center; gap: 10px; }
        .btn-gold:active { transform: scale(0.97); }
        .btn-gold:disabled { background: #333 !important; color: #777 !important; cursor: not-allowed; }
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.85); backdrop-filter: blur(10px); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 20px; overflow-y: auto; }
        .lux-card { background: ${cBg}; border: 1px solid rgba(255,255,255,0.05); box-shadow: 0 20px 40px rgba(0,0,0,0.8); }
        .addon-item { transition: all 0.2s ease; }
        .star-btn { background: none; border: none; cursor: pointer; padding: 0 3px; transition: transform 0.2s; }
        .star-btn:hover { transform: scale(1.2); }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes cinematicReveal { 0% { opacity: 0; transform: scale(0.8) translateY(20px); filter: blur(10px); } 100% { opacity: 1; transform: scale(1) translateY(0); filter: blur(0px); } }
        @keyframes pulseLogo { 0%, 100% { transform: scale(1); filter: drop-shadow(0 0 20px currentColor); } 50% { transform: scale(1.06); filter: drop-shadow(0 0 40px currentColor); } }
        @keyframes bannerSlideIn { from { transform: translateY(-80px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes cartBounce { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.15); } }
      `}</style>

      {/* ORDER READY BANNER */}
      {orderReadyBanner && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 999998, background: `linear-gradient(135deg, #00ff88, #00cc6a)`, padding: '18px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 4px 30px rgba(0,255,136,0.5)', animation: 'bannerSlideIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '28px' }}>🎉</span>
            <div>
              <p style={{ margin: 0, fontWeight: '900', fontSize: '16px', color: '#000' }}>PESANAN ANDA SIAP!</p>
              <p style={{ margin: 0, fontSize: '12px', color: 'rgba(0,0,0,0.7)' }}>Silakan ambil di kasir / bar. Terima kasih!</p>
            </div>
          </div>
          <button onClick={() => setOrderReadyBanner(false)} style={{ background: 'rgba(0,0,0,0.15)', border: 'none', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#000' }}><X size={18} /></button>
        </div>
      )}

      {/* SPLASH SCREEN */}
      {isSplashLoading && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 999999, backgroundColor: data.prefs?.bg_color || '#050505', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          {data.prefs?.use_text_splash ? (
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <h1 style={{ color: pColor, fontSize: isTablet ? '48px' : '32px', fontWeight: '900', letterSpacing: '5px', textTransform: 'uppercase', margin: '0 0 10px', animation: 'cinematicReveal 1s forwards' }}>
                {data.prefs?.splash_text_logo || data.settings?.studio_name || 'CAFE'}
              </h1>
              {(data.prefs?.splash_sub_text || data.settings?.sub_tagline) && (
                <p style={{ margin: 0, color: stColor, letterSpacing: '4px', fontSize: '13px', opacity: 0, animation: 'cinematicReveal 1s forwards 0.8s' }}>
                  {data.prefs?.splash_sub_text || data.settings?.sub_tagline}
                </p>
              )}
            </div>
          ) : (data.prefs?.studio_logo_url || data.prefs?.animated_profile_url) ? (
            <img
              src={data.prefs?.studio_logo_url || data.prefs?.animated_profile_url}
              alt="Logo"
              style={{ width: `${data.prefs?.logo_size || 120}px`, height: `${data.prefs?.logo_size || 120}px`, objectFit: 'contain', borderRadius: '20px', animation: 'pulseLogo 1.5s infinite', color: pColor }}
            />
          ) : (
            <h2 style={{ color: pColor, fontSize: '28px', fontWeight: '900', letterSpacing: '5px' }}>{data.settings?.studio_name || 'CAFE'}</h2>
          )}
        </div>
      )}

      {/* HEADER */}
      <header style={{ padding: isTablet ? '18px 40px' : '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 100, background: 'rgba(5,5,5,0.92)', backdropFilter: 'blur(20px)', borderBottom: `1px solid ${pColor}22` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {(data.prefs?.animated_profile_url || data.prefs?.studio_logo_url) ? (
            <img src={data.prefs?.animated_profile_url || data.prefs?.studio_logo_url} alt="Logo" style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover', border: `2px solid ${pColor}` }} />
          ) : null}
          <div>
            <h1 style={{ fontWeight: '900', fontStyle: 'italic', fontSize: isTablet ? '20px' : '17px', margin: 0, textTransform: 'uppercase', color: tColor }}>{data.settings?.studio_name || 'CAFE'}</h1>
            {tableNumber && <p style={{ margin: 0, fontSize: '10px', color: pColor, fontWeight: 'bold' }}>Meja {tableNumber}</p>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {isTablet && (
            <div style={{ position: 'relative' }}>
              <Search size={16} color={stColor} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input type="text" placeholder="Cari menu..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ background: '#111', border: '1px solid #222', borderRadius: '25px', padding: '9px 15px 9px 36px', color: '#fff', outline: 'none', fontSize: '13px', fontFamily: 'inherit', width: '200px' }} />
            </div>
          )}
          {/* 🛒 CART FAB */}
          <button
            onClick={() => setShowCart(true)}
            style={{ position: 'relative', background: cartItemCount > 0 ? pColor : '#111', border: cartItemCount > 0 ? 'none' : `1px solid ${pColor}44`, borderRadius: '50px', padding: '10px 16px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', color: cartItemCount > 0 ? 'black' : tColor, fontWeight: '900', fontSize: '13px', transition: 'all 0.3s' }}
          >
            <ShoppingCart size={18} />
            {cartItemCount > 0 && (
              <span style={{ background: 'red', color: 'white', borderRadius: '50px', padding: '1px 7px', fontSize: '11px', fontWeight: '900', animation: 'cartBounce 0.3s ease' }}>
                {cartItemCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* HERO */}
      <div style={{ padding: isTablet ? '60px 40px 30px' : '35px 20px 15px', textAlign: 'center' }}>
        {data.settings?.tagline && (
          <h2 style={{ fontSize: isTablet ? '36px' : '26px', fontWeight: '900', color: pColor, margin: '0 0 10px', textTransform: 'uppercase', letterSpacing: '2px', animation: 'fadeIn 0.8s ease' }}>
            {data.settings.tagline}
          </h2>
        )}
        {data.settings?.sub_tagline && (
          <p style={{ margin: '0 auto 20px', color: stColor, fontSize: isTablet ? '15px' : '12px', maxWidth: '500px' }}>
            {data.settings.sub_tagline}
          </p>
        )}
        {!isTablet && (
          <div style={{ position: 'relative', maxWidth: '400px', margin: '15px auto 0' }}>
            <Search size={16} color={stColor} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
            <input type="text" placeholder="Cari kopi, matcha, camilan..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ width: '100%', background: '#111', border: '1px solid #222', borderRadius: '25px', padding: '12px 15px 12px 40px', color: '#fff', outline: 'none', fontSize: '14px', fontFamily: 'inherit', boxSizing: 'border-box' }} />
          </div>
        )}
      </div>

      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: isTablet ? '0 40px' : '0 20px' }}>

        {/* ORDER TRACKING */}
        {trackedOrders.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '35px' }}>
            {trackedOrders.map(order => {
              if (order.status === 'COMPLETED') return null;
              const detail = parseCustomerOrderDetail(order.service_name || '');
              const elapsed = calculateElapsedSeconds(order.created_at || orderCreatedTimes[order.id]);
              const timeStr = formatStopwatch(elapsed);
              return (
                <div key={order.id} style={{ background: 'linear-gradient(135deg, #111 0%, #0a0a0a 100%)', border: `1px solid ${pColor}33`, borderRadius: '25px', padding: '22px', animation: 'fadeIn 0.5s ease', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '20px' }}>⏳</span>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '13px', fontWeight: '900', color: pColor }}>PESANAN AKTIF ANDA</h3>
                        {order.group_invoice_id && <span style={{ fontSize: '9px', color: stColor }}>Grup: {order.group_invoice_id}</span>}
                      </div>
                    </div>
                    <div style={{ background: `${pColor}15`, border: `1px solid ${pColor}44`, borderRadius: '12px', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Clock size={13} color={pColor} />
                      <span style={{ fontFamily: 'monospace', fontSize: '13px', fontWeight: '900', color: pColor }}>{timeStr}</span>
                    </div>
                  </div>
                  <p style={{ margin: 0, fontSize: '12px', color: stColor }}>{detail.mainItem}</p>
                  <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#00ff88', fontWeight: '900' }}>Rp {(order.total_price || 0).toLocaleString('id-ID')}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* FAVORITES */}
        {favoriteProducts.length > 0 && (
          <div style={{ marginBottom: '35px', animation: 'fadeIn 0.5s ease' }}>
            <h3 style={{ fontSize: '14px', fontWeight: '900', color: pColor, marginBottom: '15px', letterSpacing: '1px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Star size={15} fill={pColor} /> MENU FAVORIT KAMU
            </h3>
            <div style={{ display: 'flex', gap: '15px', overflowX: 'auto', paddingBottom: '10px' }} className="no-scrollbar">
              {favoriteProducts.map(p => {
                const price = p.price || 0;
                const discount = p.discount_pct || 0;
                const discountedPrice = price - ((price * discount) / 100);
                const rating = getProductRating(p.id);
                return (
                  <div key={p.id} onClick={() => openFavoriteProduct(p)} style={{ background: cBg, borderRadius: '20px', padding: '15px', minWidth: '200px', cursor: 'pointer', position: 'relative', border: '1px solid rgba(255,255,255,0.02)' }} className="product-card">
                    <button onClick={(e) => toggleFavorite(p.id, [], e)} style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: '50%', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 10 }}>
                      <Heart size={13} color="#ff4444" fill="#ff4444" />
                    </button>
                    <div style={{ width: '100%', height: '100px', background: '#000', borderRadius: '12px', overflow: 'hidden', marginBottom: '10px' }}>
                      {p.image_url ? <img src={p.image_url} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#333', fontSize: '24px' }}>☕</div>}
                    </div>
                    <h4 style={{ margin: '0 0 4px', fontSize: '13px', fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</h4>
                    {rating && <p style={{ margin: '0 0 4px', fontSize: '10px', color: pColor }}>⭐ {rating.avg} ({rating.count})</p>}
                    <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#00ff88' }}>Rp {discountedPrice.toLocaleString('id-ID')}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* PROMO BANNER */}
        {activePromoRules.length > 0 && (
          <div style={{ marginBottom: '25px', animation: 'fadeIn 0.5s ease' }}>
            <h3 style={{ fontSize: '13px', fontWeight: '900', color: '#ff9900', marginBottom: '12px', letterSpacing: '1px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              🔥 PROMO HARI INI
            </h3>
            <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '8px' }} className="no-scrollbar">
              {activePromoRules.map(rule => {
                const typeColors = { BUY_X_GET_Y: '#ff9900', PERCENTAGE: '#00aaff', VOLUME_THRESHOLD: '#cc44ff', CROSS_SELL: '#ff4488' };
                const color = typeColors[rule.discount_type] || '#888';
                const rd = rule.rule_data || {};
                let desc = '';
                if (rule.discount_type === 'BUY_X_GET_Y') desc = `Beli ${rd.buy_qty || 2}, Gratis ${rd.get_qty || 1}!`;
                else if (rule.discount_type === 'PERCENTAGE') desc = `Hemat ${rd.discount_pct || 0}%`;
                else if (rule.discount_type === 'VOLUME_THRESHOLD') desc = `Min. Rp ${(rd.min_amount || 0).toLocaleString('id-ID')} → ${rd.discount_pct || 0}% OFF`;
                else if (rule.discount_type === 'CROSS_SELL') desc = `Combo hemat ${rd.target_discount_pct || 0}%`;
                return (
                  <div key={rule.id} style={{ background: `linear-gradient(135deg, ${color}22, ${color}11)`, border: `1px solid ${color}44`, borderRadius: '16px', padding: '12px 16px', minWidth: '180px', flexShrink: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                      <Tag size={12} color={color} />
                      <span style={{ fontSize: '11px', fontWeight: '900', color }}>{rule.name}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: '11px', color: stColor }}>{desc}</p>
                    {rule.schedule?.start_time && rule.schedule?.end_time && (
                      <p style={{ margin: '3px 0 0', fontSize: '9px', color: '#555' }}>⏰ {rule.schedule.start_time}–{rule.schedule.end_time}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* CATEGORY BAR */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', padding: '5px 0 25px', borderBottom: '1px solid rgba(255,255,255,0.05)', marginBottom: '30px' }} className="no-scrollbar">
          {categories.map(cat => (
            <button key={cat} onClick={() => setSelectedCat(cat)} className="category-pill" style={{ background: selectedCat === cat ? pColor : '#111', color: selectedCat === cat ? 'black' : '#888', border: selectedCat === cat ? 'none' : '1px solid #222', padding: '10px 20px', borderRadius: '25px', fontWeight: '900', fontSize: '11px', whiteSpace: 'nowrap', cursor: 'pointer' }}>
              {cat.toUpperCase()}
            </button>
          ))}
        </div>

        {/* PRODUCTS GRID */}
        {filteredProducts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 0', border: '1px dashed rgba(255,255,255,0.05)', borderRadius: '30px' }}>
            <p style={{ color: stColor, fontSize: '14px' }}>Tidak ada menu yang cocok.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: isTablet ? 'repeat(3, 1fr)' : '1fr 1fr', gap: isTablet ? '25px' : '15px' }}>
            {filteredProducts.map(p => {
              const price = p.price || 0;
              const discount = p.discount_pct || 0;
              const discountedPrice = price - ((price * discount) / 100);
              const isFav = isFavorite(p.id);
              const promoInfo = getProductPromoInfo(p.id);
              const rating = getProductRating(p.id);
              let accentColor = '#00ff88';
              if (p.category === 'Food' || p.category === 'Snack') accentColor = '#ffaa00';
              else if (p.category === 'Merchandise') accentColor = '#4488ff';
              return (
                <div key={p.id} onClick={() => { setSelectedProd(p); setSelectedAddons([]); setQty(1); setShowRatingSection(false); }} style={{ background: cBg, borderRadius: '25px', padding: isTablet ? '20px' : '15px', position: 'relative', cursor: 'pointer' }} className="product-card">
                  {p.category && <span style={{ position: 'absolute', top: 25, left: 25, background: 'rgba(0,0,0,0.7)', border: `1px solid ${accentColor}55`, color: accentColor, padding: '3px 10px', borderRadius: '12px', fontSize: '8px', fontWeight: 'bold', zIndex: 10 }}>{p.category.toUpperCase()}</span>}
                  <button onClick={(e) => toggleFavorite(p.id, [], e)} style={{ position: 'absolute', top: 20, right: 20, background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: '50%', width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 10 }}>
                    <Heart size={14} color={isFav ? '#ff4444' : '#fff'} fill={isFav ? '#ff4444' : 'none'} />
                  </button>
                  <div style={{ width: '100%', height: isTablet ? '160px' : '115px', background: '#000', borderRadius: '18px', overflow: 'hidden', marginBottom: '14px', position: 'relative' }}>
                    {p.image_url ? <img src={p.image_url} alt={p.name || ''} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#222', fontSize: '36px' }}>☕</div>}
                    {discount > 0 && <span style={{ position: 'absolute', bottom: 8, left: 8, background: '#ff4444', color: 'white', padding: '2px 8px', borderRadius: '8px', fontSize: '8px', fontWeight: 'bold' }}>HEMAT {discount}%</span>}
                    {promoInfo && <span style={{ position: 'absolute', top: 8, right: 8, background: promoInfo.color, color: 'white', padding: '2px 7px', borderRadius: '8px', fontSize: '8px', fontWeight: 'bold', letterSpacing: '0.5px' }}>🏷️ {promoInfo.label}</span>}
                  </div>
                  <h3 style={{ margin: '0 0 5px', fontSize: '14px', fontWeight: '900', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name || ''}</h3>
                  <p style={{ margin: '0 0 12px', color: stColor, fontSize: '10px', height: '28px', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', lineHeight: 1.4 }}>
                    {p.description || "Menu pilihan pelanggan, disajikan fresh & higienis."}
                  </p>
                  {rating && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '8px' }}>
                      <Star size={11} color={pColor} fill={pColor} />
                      <span style={{ fontSize: '11px', color: pColor, fontWeight: '900' }}>{rating.avg}</span>
                      <span style={{ fontSize: '10px', color: stColor }}>({rating.count} ulasan)</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'baseline' }}>
                      <span style={{ fontSize: '15px', fontWeight: '900', color: accentColor }}>Rp {discountedPrice.toLocaleString('id-ID')}</span>
                      {discount > 0 && <span style={{ fontSize: '10px', textDecoration: 'line-through', color: stColor }}>Rp {price.toLocaleString('id-ID')}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* FOOTER */}
      <footer style={{ marginTop: '80px', padding: '40px 20px', borderTop: '1px solid rgba(255,255,255,0.05)', textAlign: 'center' }}>
        <p style={{ margin: 0, fontSize: '11px', color: stColor }}>© {new Date().getFullYear()} {data.settings?.studio_name || 'Cafe Hub'}. Powered by flowraofficialgroup.</p>
      </footer>

      {/* ================================================================== */}
      {/* 🛒 CART MODAL */}
      {/* ================================================================== */}
      {showCart && (
        <div className="modal-overlay" onClick={() => setShowCart(false)}>
          <div className="lux-card" onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: '500px', borderRadius: '35px', padding: isTablet ? '35px' : '25px', maxHeight: '92vh', overflowY: 'auto', background: '#0a0a0a', color: '#fff' }}>
            
            {/* Cart Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <ShoppingBag size={22} color={pColor} />
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '900', color: pColor }}>KERANJANG ANDA</h2>
              </div>
              <button onClick={() => setShowCart(false)} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff' }}>
                <X size={16} />
              </button>
            </div>

            {cart.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                <ShoppingCart size={50} color="#333" style={{ marginBottom: '20px', display: 'block', margin: '0 auto 20px' }} />
                <p style={{ color: stColor, fontSize: '14px' }}>Keranjang Anda masih kosong.</p>
                <button onClick={() => setShowCart(false)} style={{ marginTop: '20px', background: pColor, color: 'black', border: 'none', borderRadius: '15px', padding: '12px 25px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}>
                  Lihat Menu →
                </button>
              </div>
            ) : (
              <>
                {/* Cart Items */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
                  {cart.map(item => {
                    const itemDiscount = cartPromoResult.itemDiscounts[item.cartId] || 0;
                    const itemTotal = (item.price * (item.qty || 1)) - itemDiscount;
                    return (
                      <div key={item.cartId} style={{ background: '#111', borderRadius: '20px', padding: '15px', border: '1px solid #1a1a1a' }}>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                          <div style={{ width: '55px', height: '55px', background: '#000', borderRadius: '12px', overflow: 'hidden', flexShrink: 0 }}>
                            {item.image_url ? <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>☕</div>}
                          </div>
                          <div style={{ flex: 1 }}>
                            <p style={{ margin: '0 0 3px', fontSize: '13px', fontWeight: '900', color: '#fff' }}>{item.name}</p>
                            {item.addonNames && <p style={{ margin: '0 0 4px', fontSize: '10px', color: stColor }}>+ {item.addonNames}</p>}
                            {itemDiscount > 0 && <p style={{ margin: '0 0 4px', fontSize: '10px', color: '#ff9900', fontWeight: 'bold' }}>🏷️ Promo: -Rp {itemDiscount.toLocaleString('id-ID')}</p>}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '14px', fontWeight: '900', color: '#00ff88' }}>Rp {Math.max(0, itemTotal).toLocaleString('id-ID')}</span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <button onClick={() => changeCartQty(item.cartId, -1)} style={{ width: '28px', height: '28px', background: '#222', border: 'none', borderRadius: '50%', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>-</button>
                                <span style={{ fontSize: '14px', fontWeight: '900', minWidth: '20px', textAlign: 'center' }}>{item.qty}</span>
                                <button onClick={() => changeCartQty(item.cartId, 1)} style={{ width: '28px', height: '28px', background: '#222', border: 'none', borderRadius: '50%', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>+</button>
                                <button onClick={() => removeFromCart(item.cartId)} style={{ width: '28px', height: '28px', background: 'rgba(255,68,68,0.15)', border: '1px solid rgba(255,68,68,0.3)', borderRadius: '50%', color: '#ff4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Promo Summary */}
                {(cartTotalItemDiscount > 0 || cartPromoResult.globalDiscount > 0) && (
                  <div style={{ background: 'rgba(255,153,0,0.08)', border: '1px solid rgba(255,153,0,0.25)', borderRadius: '15px', padding: '14px', marginBottom: '15px' }}>
                    <p style={{ margin: '0 0 8px', fontSize: '11px', fontWeight: '900', color: '#ff9900' }}>🏷️ PROMO DITERAPKAN:</p>
                    {cartPromoResult.promoLogs.map((log, i) => (
                      <p key={i} style={{ margin: '0 0 2px', fontSize: '11px', color: stColor }}>• {log.rule}{log.itemName ? ` (${log.itemName})` : ''}: -Rp {log.discount.toLocaleString('id-ID')}</p>
                    ))}
                    <p style={{ margin: '8px 0 0', fontSize: '12px', fontWeight: '900', color: '#00ff88' }}>Total Hemat: Rp {(cartTotalItemDiscount + cartPromoResult.globalDiscount).toLocaleString('id-ID')}</p>
                  </div>
                )}

                {/* Cart Total */}
                <div style={{ background: '#111', borderRadius: '15px', padding: '15px', marginBottom: '20px', border: '1px solid #222' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '12px', color: stColor }}>Subtotal ({cartItemCount} item)</span>
                    <span style={{ fontSize: '12px', color: '#fff' }}>Rp {cartSubTotal.toLocaleString('id-ID')}</span>
                  </div>
                  {(cartTotalItemDiscount + cartPromoResult.globalDiscount) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{ fontSize: '12px', color: '#ff9900' }}>Diskon Promo</span>
                      <span style={{ fontSize: '12px', color: '#ff9900' }}>-Rp {(cartTotalItemDiscount + cartPromoResult.globalDiscount).toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #222', paddingTop: '8px', marginTop: '6px' }}>
                    <span style={{ fontSize: '14px', fontWeight: '900', color: '#fff' }}>TOTAL BAYAR</span>
                    <span style={{ fontSize: '16px', fontWeight: '900', color: '#00ff88' }}>Rp {cartGrandTotal.toLocaleString('id-ID')}</span>
                  </div>
                </div>

                {/* Checkout Form */}
                <div style={{ borderTop: '1px solid #1a1a1a', paddingTop: '20px' }}>
                  <p style={{ margin: '0 0 15px', fontSize: '12px', fontWeight: '900', color: pColor, letterSpacing: '0.5px' }}>📋 DATA PEMESAN:</p>

                  {/* Dine In / Take Away */}
                  <div style={{ background: '#111', padding: '6px', borderRadius: '12px', display: 'flex', gap: '5px', marginBottom: '15px', border: '1px solid #222' }}>
                    <button onClick={() => setCartCheckoutForm(prev => ({ ...prev, type: 'DINE_IN' }))} style={{ flex: 1, padding: '10px', background: cartCheckoutForm.type === 'DINE_IN' ? pColor : 'transparent', color: cartCheckoutForm.type === 'DINE_IN' ? 'black' : '#888', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '11px' }}>🍽️ Dine In</button>
                    <button onClick={() => setCartCheckoutForm(prev => ({ ...prev, type: 'TAKE_AWAY', table: '' }))} style={{ flex: 1, padding: '10px', background: cartCheckoutForm.type === 'TAKE_AWAY' ? pColor : 'transparent', color: cartCheckoutForm.type === 'TAKE_AWAY' ? 'black' : '#888', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '11px' }}>🛍️ Take Away</button>
                  </div>

                  <input className="input-lux" placeholder="Nama Lengkap Anda *" value={cartCheckoutForm.name} onChange={e => setCartCheckoutForm(prev => ({ ...prev, name: e.target.value }))} />
                  <input className="input-lux" type="tel" placeholder="Nomor WhatsApp (08...) *" value={cartCheckoutForm.wa} onChange={e => setCartCheckoutForm(prev => ({ ...prev, wa: e.target.value }))} />
                  <textarea className="input-lux" placeholder="Catatan pesanan (opsional)" value={cartCheckoutForm.notes} onChange={e => setCartCheckoutForm(prev => ({ ...prev, notes: e.target.value }))} rows={2} style={{ resize: 'none', lineHeight: '1.5', paddingTop: '14px' }} />
                  {cartCheckoutForm.type === 'DINE_IN' && (
                    <input className="input-lux" placeholder="Nomor Meja *" type="number" value={cartCheckoutForm.table} onChange={e => setCartCheckoutForm(prev => ({ ...prev, table: e.target.value }))} style={{ borderColor: '#00ff88' }} />
                  )}
                  <select className="input-lux" value={cartCheckoutForm.method} onChange={e => setCartCheckoutForm(prev => ({ ...prev, method: e.target.value }))}>
                    <option value="">Pilih Metode Pembayaran *</option>
                    {data.wallet?.is_cash_active && <option value="TUNAI DI LOKASI">💵 Bayar di Kasir / Lokasi</option>}
                    {data.wallet?.is_qr_active && <option value="QR ONLINE">📱 Transfer QRIS Online</option>}
                  </select>

                  {cartCheckoutForm.method === 'QR ONLINE' && (
                    <div style={{ background: '#000', padding: '18px', borderRadius: '20px', border: '1px solid #222', textAlign: 'center', marginBottom: '15px' }}>
                      <p style={{ margin: '0 0 8px', color: stColor, fontSize: '11px' }}>TOTAL TRANSFER:</p>
                      <h3 style={{ color: '#00ff88', margin: '0 0 12px', fontSize: '20px', fontWeight: '900' }}>Rp {cartGrandTotal.toLocaleString('id-ID')}</h3>
                      {data.wallet?.qr_url && (
                        <div style={{ width: '160px', height: '160px', margin: '0 auto 12px', borderRadius: '12px', overflow: 'hidden' }}>
                          <img src={data.wallet.qr_url} alt="QRIS" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        </div>
                      )}
                      {data.wallet?.bank_name && (
                        <div style={{ background: '#111', padding: '10px', borderRadius: '10px', marginBottom: '12px', textAlign: 'left' }}>
                          <p style={{ margin: '0 0 2px', fontSize: '9px', color: stColor }}>REKENING:</p>
                          <p style={{ margin: 0, fontSize: '12px', fontWeight: 'bold' }}>{data.wallet.bank_name} <span style={{ color: pColor }}>{data.wallet.account_number}</span></p>
                          <p style={{ margin: '2px 0 0', fontSize: '10px', color: stColor }}>a/n {data.wallet.account_name}</p>
                        </div>
                      )}
                      <label style={{ background: cartProofUrl ? '#00ff88' : '#fff', color: '#000', padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}>
                        {uploadingCartProof ? <Loader2 size={15} className="animate-spin" /> : cartProofUrl ? '✅ BUKTI TERUNGGAH' : '📷 UPLOAD BUKTI TRANSFER'}
                        <input type="file" hidden accept="image/*" onChange={handleCartProofUpload} disabled={uploadingCartProof} />
                      </label>
                    </div>
                  )}

                  <button onClick={submitCartOrder} disabled={isCheckingOut || uploadingCartProof} className="btn-gold" style={{ marginTop: '5px' }}>
                    {isCheckingOut ? <Loader2 size={18} className="animate-spin" /> : <><ShoppingBag size={18} /> CHECKOUT {cart.length} ITEM — Rp {cartGrandTotal.toLocaleString('id-ID')}</>}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* PRODUCT DETAIL MODAL */}
      {/* ================================================================== */}
      {selectedProd && (() => {
        const prodPrice = selectedProd.price || 0;
        const prodDiscount = selectedProd.discount_pct || 0;
        const discountedPrice = prodPrice - ((prodPrice * prodDiscount) / 100);
        const addonsPrice = selectedAddons.reduce((sum, a) => sum + (a.price || 0), 0);
        let modalAutoDiscount = 0;
        let modalAutoLabel = '';
        for (const rule of activePromoRules) {
          const rd = rule.rule_data || {};
          if (rule.discount_type === 'PERCENTAGE' && (rd.product_ids || []).includes(selectedProd.id)) {
            modalAutoDiscount = Math.round(discountedPrice * (rd.discount_pct / 100));
            modalAutoLabel = rule.name;
            break;
          }
        }
        const singleItemFinalPrice = Math.max(0, discountedPrice - modalAutoDiscount);
        const finalPrice = (singleItemFinalPrice + addonsPrice) * qty;
        const prodRatings = productRatings[selectedProd.id] || [];
        const avgRating = prodRatings.length > 0 ? (prodRatings.reduce((s, r) => s + r.stars, 0) / prodRatings.length).toFixed(1) : null;

        return (
          <div className="modal-overlay" onClick={() => { setSelectedProd(null); setShowRatingSection(false); }}>
            <div className="lux-card" onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: '480px', borderRadius: '35px', padding: isTablet ? '35px' : '25px', maxHeight: '92vh', overflowY: 'auto', background: '#0a0a0a', color: '#fff' }}>
              
              {/* Modal Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', alignItems: 'center' }}>
                <h2 style={{ margin: 0, fontSize: '17px', fontWeight: '900', color: pColor }}>DETAIL PESANAN</h2>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button onClick={(e) => toggleFavorite(selectedProd.id, selectedAddons, e)} title={isFavorite(selectedProd.id) ? 'Hapus dari Favorit' : 'Simpan ke Favorit'} style={{ background: isFavorite(selectedProd.id) ? 'rgba(255,68,68,0.15)' : 'rgba(255,255,255,0.05)', border: `1px solid ${isFavorite(selectedProd.id) ? 'rgba(255,68,68,0.4)' : 'rgba(255,255,255,0.1)'}`, borderRadius: '50%', width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                    <Heart size={15} color={isFavorite(selectedProd.id) ? '#ff4444' : '#888'} fill={isFavorite(selectedProd.id) ? '#ff4444' : 'none'} />
                  </button>
                  <button onClick={() => { setSelectedProd(null); setSelectedAddons([]); setShowRatingSection(false); }} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff' }}>
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Product Info */}
              <div style={{ display: 'flex', gap: '15px', background: '#000', padding: '14px', borderRadius: '18px', border: '1px solid #1a1a1a', marginBottom: '20px' }}>
                <div style={{ width: '60px', height: '60px', borderRadius: '12px', overflow: 'hidden', background: '#222', flexShrink: 0 }}>
                  {selectedProd.image_url ? <img src={selectedProd.image_url} alt={selectedProd.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>☕</div>}
                </div>
                <div style={{ flex: 1 }}>
                  <h4 style={{ margin: '0 0 4px', fontSize: '14px', fontWeight: 'bold' }}>{selectedProd.name}</h4>
                  <p style={{ margin: '0 0 3px', fontSize: '11px', color: stColor, lineHeight: 1.4 }}>{selectedProd.description || ''}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <p style={{ margin: 0, fontSize: '13px', color: '#00ff88', fontWeight: 'bold' }}>
                      Rp {Math.max(0, discountedPrice - modalAutoDiscount).toLocaleString('id-ID')}
                    </p>
                    {(prodDiscount > 0 || modalAutoDiscount > 0) && (
                      <span style={{ fontSize: '10px', textDecoration: 'line-through', color: '#555' }}>Rp {prodPrice.toLocaleString('id-ID')}</span>
                    )}
                  </div>
                  {modalAutoLabel && (
                    <span style={{ display: 'inline-block', marginTop: '4px', background: 'rgba(0,170,255,0.15)', border: '1px solid rgba(0,170,255,0.3)', color: '#00aaff', padding: '2px 8px', borderRadius: '8px', fontSize: '9px', fontWeight: 'bold' }}>
                      🏷️ {modalAutoLabel} (-Rp {modalAutoDiscount.toLocaleString('id-ID')})
                    </span>
                  )}
                  {avgRating && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '3px', marginTop: '4px' }}>
                      <Star size={10} color={pColor} fill={pColor} />
                      <span style={{ fontSize: '10px', color: pColor, fontWeight: '900' }}>{avgRating}</span>
                      <span style={{ fontSize: '9px', color: stColor }}>({prodRatings.length} ulasan)</span>
                    </div>
                  )}
                </div>
              </div>

              {/* QTY */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#111', padding: '14px 18px', borderRadius: '18px', marginBottom: '18px', border: '1px solid #222' }}>
                <span style={{ fontSize: '12px', fontWeight: '900', color: pColor, textTransform: 'uppercase' }}>JUMLAH (QTY):</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <button onClick={() => setQty(q => Math.max(1, q - 1))} style={{ width: '34px', height: '34px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', fontSize: '18px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>-</button>
                  <span style={{ fontSize: '18px', fontWeight: '900', minWidth: '24px', textAlign: 'center' }}>{qty}</span>
                  <button onClick={() => {
                    const maxStock = selectedProd.stock_qty != null ? selectedProd.stock_qty : 999;
                    if (qty >= maxStock) { alert(`Batas stok: ${maxStock} unit.`); return; }
                    setQty(q => q + 1);
                  }} style={{ width: '34px', height: '34px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', fontSize: '18px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</button>
                </div>
              </div>

              {/* ADD-ONS */}
              {(data.addons || []).length > 0 && (
                <div style={{ background: '#111', padding: '16px', borderRadius: '18px', marginBottom: '18px', border: '1px solid #222' }}>
                  <p style={{ margin: '0 0 12px', color: pColor, fontSize: '11px', fontWeight: '900', letterSpacing: '0.5px' }}>➕ PILIHAN TAMBAHAN (ADD-ON):</p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {(data.addons || []).map(add => {
                      const isSelected = selectedAddons.find(a => a.id === add.id);
                      return (
                        <div key={add.id} onClick={() => {
                          if (isSelected) setSelectedAddons(selectedAddons.filter(a => a.id !== add.id));
                          else setSelectedAddons([...selectedAddons, add]);
                        }} style={{ background: isSelected ? pColor : '#000', color: isSelected ? 'black' : 'white', padding: '10px', borderRadius: '10px', cursor: 'pointer', border: `1px solid ${isSelected ? pColor : '#222'}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'all 0.2s' }} className="addon-item">
                          <span style={{ fontSize: '11px', fontWeight: 'bold' }}>{add.name}</span>
                          <span style={{ fontSize: '10px', opacity: 0.8 }}>+Rp{(add.price || 0).toLocaleString('id-ID')}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Total + Buttons */}
              <div style={{ borderTop: '1px dashed rgba(255,255,255,0.08)', paddingTop: '18px', marginTop: '5px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                  <span style={{ fontSize: '12px', color: stColor }}>TOTAL ({qty} item):</span>
                  <span style={{ fontSize: '18px', fontWeight: '900', color: '#00ff88' }}>Rp {finalPrice.toLocaleString('id-ID')}</span>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexDirection: 'column' }}>
                  {/* Tambah ke Keranjang — UTAMA */}
                  <button onClick={addToCart} className="btn-gold" style={{ background: pColor }}>
                    <Plus size={18} /> TAMBAH KE KERANJANG
                  </button>
                </div>
              </div>

              {/* ⭐ RATING SECTION */}
              <div style={{ marginTop: '20px', borderTop: '1px solid #1a1a1a', paddingTop: '18px' }}>
                <button onClick={() => setShowRatingSection(s => !s)} style={{ background: 'none', border: `1px solid ${pColor}44`, borderRadius: '12px', padding: '10px 15px', color: pColor, cursor: 'pointer', fontWeight: '900', fontSize: '12px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <Star size={14} fill={showRatingSection ? pColor : 'none'} />
                  {showRatingSection ? 'TUTUP FORM ULASAN' : `⭐ BERIKAN ULASAN (${prodRatings.length} ulasan)`}
                </button>

                {showRatingSection && (
                  <div style={{ marginTop: '15px', animation: 'fadeIn 0.3s ease' }}>
                    {/* Existing Reviews */}
                    {prodRatings.length > 0 && (
                      <div style={{ marginBottom: '15px', maxHeight: '160px', overflowY: 'auto' }}>
                        <p style={{ margin: '0 0 10px', fontSize: '11px', fontWeight: '900', color: stColor, textTransform: 'uppercase' }}>ULASAN PELANGGAN:</p>
                        {prodRatings.slice(0, 5).map(r => (
                          <div key={r.id} style={{ background: '#111', borderRadius: '12px', padding: '10px', marginBottom: '8px', border: '1px solid #1a1a1a' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                              <span style={{ fontSize: '11px', fontWeight: '900', color: '#fff' }}>{r.customer_name}</span>
                              <span style={{ fontSize: '11px', color: pColor }}>{'⭐'.repeat(r.stars)}</span>
                            </div>
                            {r.comment && <p style={{ margin: 0, fontSize: '11px', color: stColor, lineHeight: 1.4 }}>{r.comment}</p>}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Rating Form */}
                    <p style={{ margin: '0 0 12px', fontSize: '11px', fontWeight: '900', color: pColor, textTransform: 'uppercase' }}>TULIS ULASAN ANDA:</p>
                    <input className="input-lux" placeholder="Nama Anda *" value={ratingForm.name} onChange={e => setRatingForm(prev => ({ ...prev, name: e.target.value }))} style={{ marginBottom: '10px' }} />
                    <input className="input-lux" type="tel" placeholder="Nomor HP Anda (08...) *" value={ratingForm.phone} onChange={e => setRatingForm(prev => ({ ...prev, phone: e.target.value }))} style={{ marginBottom: '10px' }} />
                    
                    {/* Star Selector */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px', background: '#111', padding: '12px', borderRadius: '12px', border: '1px solid #222' }}>
                      <span style={{ fontSize: '11px', color: stColor, marginRight: '5px' }}>NILAI:</span>
                      {[1, 2, 3, 4, 5].map(star => (
                        <button key={star} className="star-btn" onClick={() => setRatingForm(prev => ({ ...prev, stars: star }))}>
                          <Star size={24} color={pColor} fill={ratingForm.stars >= star ? pColor : 'none'} />
                        </button>
                      ))}
                      <span style={{ fontSize: '12px', fontWeight: '900', color: pColor, marginLeft: '5px' }}>{ratingForm.stars}/5</span>
                    </div>

                    <textarea className="input-lux" placeholder="Komentar (opsional)" value={ratingForm.comment} onChange={e => setRatingForm(prev => ({ ...prev, comment: e.target.value }))} rows={2} style={{ resize: 'none', marginBottom: '10px' }} />

                    <button onClick={submitRating} disabled={isSubmittingRating} style={{ width: '100%', padding: '13px', background: isSubmittingRating ? '#333' : `linear-gradient(135deg, ${pColor}, #ff9900)`, color: 'black', border: 'none', borderRadius: '15px', fontWeight: '900', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                      {isSubmittingRating ? <Loader2 size={16} className="animate-spin" /> : <><Star size={15} fill="black" /> KIRIM ULASAN</>}
                    </button>
                  </div>
                )}
              </div>

            </div>
          </div>
        );
      })()}

      {/* 🛒 FLOATING CART FAB */}
      {cartItemCount > 0 && (
        <button
          onClick={() => setShowCart(true)}
          style={{
            position: 'fixed',
            bottom: '30px',
            right: '30px',
            zIndex: 999,
            background: `linear-gradient(135deg, ${pColor}, #ff9900)`,
            color: 'black',
            border: 'none',
            borderRadius: '50px',
            width: '60px',
            height: '60px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.1)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
        >
          <ShoppingBag size={24} />
          <span style={{
            position: 'absolute',
            top: '-5px',
            right: '-5px',
            background: 'red',
            color: 'white',
            borderRadius: '50%',
            padding: '2px 8px',
            fontSize: '11px',
            fontWeight: '900',
            border: '2px solid #000'
          }}>
            {cartItemCount}
          </span>
        </button>
      )}
    </div>
  );
}
