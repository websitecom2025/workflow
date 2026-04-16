"use client";
import { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabase';
import { Lock, Search, Trash2, Printer, CheckCircle, X, Loader2, Clock, Banknote, LogOut, ShieldCheck, CreditCard, Star, Wallet, QrCode, Box as BoxIcon, ArrowLeft, PlusCircle, Calendar, Gift } from 'lucide-react';

export default function UltimateEnterpriseCashier({ params }) {
  const [authStage, setAuthStage] = useState('login'); 
  const [pinInput, setPinInput] = useState('');
  const [actualPassword, setActualPassword] = useState('1234'); 
  
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [data, setData] = useState({ kapsters: [], services: [], products: [], academy: [], settings: {}, wallet: {}, prefs: {}, members: [] });
  
  const [activeTab, setActiveTab] = useState('services');
  const [orderType, setOrderType] = useState('WALK IN'); 
  const [searchQuery, setSearchQuery] = useState('');
  
  const [memberSearch, setMemberSearch] = useState('');
  const [activeMember, setActiveMember] = useState(null);
  
  const [cart, setCart] = useState([]);
  const [paymentModal, setPaymentModal] = useState(false);
  const [form, setForm] = useState({ name: '', wa: '', paymentMethod: 'CASH', cashReceived: '', selectedBank: '' });
  
  const [kapsterModal, setKapsterModal] = useState(null); 
  const [receiptData, setReceiptData] = useState(null); 
  const [currentTime, setCurrentTime] = useState(new Date());

  const [showHistory, setShowHistory] = useState(false);
  const [historyDate, setHistoryDate] = useState(new Date().toISOString().split('T')[0]);
  const [transactions, setTransactions] = useState([]);
  const [liveNotification, setLiveNotification] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [inputReprintPass, setInputReprintPass] = useState('');
  const [selectedTx, setSelectedTx] = useState(null);

  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [topUpForm, setTopUpForm] = useState({ amount: '', method: 'CASH', bank: '' });
  
  const [showRedeemModal, setShowRedeemModal] = useState(false);

  const BANK_LIST = ["BCA", "MANDIRI", "BNI", "BRI", "CIMB NIAGA", "PERMATA", "BSI", "LAINNYA"];
  const STAR_THRESHOLD = 10000; 

  const safeArray = (val) => { if (!val) return []; if (typeof val === 'string') { try { return JSON.parse(val); } catch(e) { return []; } } return Array.isArray(val) ? val : []; };
  const safeObj = (val) => { if (!val) return {}; if (typeof val === 'string') { try { return JSON.parse(val); } catch(e) { return {}; } } return typeof val === 'object' ? val : {}; };

  useEffect(() => { const timer = setInterval(() => setCurrentTime(new Date()), 1000); return () => clearInterval(timer); }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const { data: st } = await supabase.from('studio_settings').select('*').eq('business_slug', params.slug).maybeSingle();
      if(st?.admin_password) setActualPassword(st.admin_password);

      const { data: k } = await supabase.from('kapsters').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false });
      const { data: s } = await supabase.from('studio_services').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false });
      const { data: p } = await supabase.from('products_store').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false });
      const { data: aca } = await supabase.from('studio_academy').select('*').eq('business_slug', params.slug).order('created_at', { ascending: false });
      const { data: wl } = await supabase.from('studio_wallets').select('*').eq('business_slug', params.slug).maybeSingle();
      const { data: pr } = await supabase.from('studio_preferences').select('*').eq('business_slug', params.slug).maybeSingle();
      const { data: mbrs } = await supabase.from('studio_members').select('*');

      setData({ 
        kapsters: (k || []).map(kap => ({ ...kap, off_days: safeArray(kap.off_days), service_commissions: safeObj(kap.service_commissions) })), 
        services: (s || []).map(svc => ({ ...svc, kapster_prices: safeObj(svc.kapster_prices), disabled_kapsters: safeArray(svc.disabled_kapsters) })), 
        products: p || [], academy: aca || [], members: mbrs || [],
        settings: {
           id: st?.id, studio_name: st?.studio_name || 'ENTERPRISE POS', receipt_notes: st?.receipt_notes || '', reprint_password: st?.reprint_password || '123',
           reward_catalog: safeArray(st?.reward_catalog)
        },
        wallet: wl || { bank_name:'', account_number:'', account_name:'', is_cash_active: true, is_qr_active: true }, prefs: pr || { bg_color: '#050505', text_color: '#ffffff' }
      });
      fetchTransactions(new Date().toISOString().split('T')[0]);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const fetchTransactions = async (dateStr) => {
    const { data: tx } = await supabase.from('industrial_reservations').select('*').eq('business_slug', params.slug).eq('booking_date', dateStr).order('created_at', { ascending: false });
    setTransactions(tx || []);
  };

  useEffect(() => { fetchTransactions(historyDate); }, [historyDate]);

  useEffect(() => { 
    loadAll();
    const channel = supabase.channel('realtime_cashier_orders')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'industrial_reservations', filter: `business_slug=eq.${params.slug}` }, payload => {
        const newOrder = payload.new;
        if(!(newOrder.customer_name || '').includes('[POS]')) {
          const safeName = (newOrder.customer_name || 'Customer').replace('[MANUAL WA]','');
          const safeService = newOrder.service_name || 'Item Baru';
          setLiveNotification(`🚨 Order Masuk: ${safeName} - ${safeService}`);
          try { const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3'); audio.play(); } catch(e){}
          setTimeout(() => setLiveNotification(null), 6000); 
          fetchTransactions(new Date().toISOString().split('T')[0]); 
        }
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [params.slug]);

  useEffect(() => { if (receiptData) { setTimeout(() => { window.print(); }, 800); } }, [receiptData]);

  const handlePinPress = (num) => { if (pinInput.length < 8) setPinInput(prev => prev + num); };
  const handlePinDelete = () => { setPinInput(prev => prev.slice(0, -1)); };
  const handleLoginSubmit = () => { if(pinInput === actualPassword) { setAuthStage('shift'); setPinInput(''); } else { alert("❌ PIN SALAH!"); setPinInput(''); } };

  const searchMember = () => {
     if(!memberSearch) return;
     const found = data.members.find(m => (m.phone || '').includes(memberSearch) || (m.member_id || '').toLowerCase().includes(memberSearch.toLowerCase()));
     if(found) { 
       setActiveMember(found); setForm({...form, name: found.name || 'Member', wa: found.phone || ''}); setMemberSearch(''); 
       if(found.expiry_date && new Date(found.expiry_date) < new Date()) { alert("⚠️ MEMBER CARD INI SUDAH EXPIRED! Bintang akan hangus jika tidak diperpanjang."); }
     } else { alert("Member tidak ditemukan di sistem!"); }
  };

  const addToCartService = (service, kapster) => {
    let finalPrice = service.price || 0;
    if (service.kapster_prices && service.kapster_prices[kapster.id] !== undefined) { finalPrice = service.kapster_prices[kapster.id]; }
    const cartItem = { cartId: `svc_${Date.now()}_${Math.random()}`, id: service.id, type: 'service', name: service.name || 'Unnamed Service', price: finalPrice, qty: 1, kapster_id: kapster.id, kapster_name: kapster.name || 'Unnamed Kapster' };
    setCart([...cart, cartItem]); setKapsterModal(null);
  };

  const addToCartItem = (item, type) => {
    let finalPrice = item.price || 0; 
    let itemName = type === 'product' ? (item.name || 'Unnamed Product') : (item.course_name || 'Unnamed Course');
    if (type === 'product' && (item.discount_pct || 0) > 0) { finalPrice = item.price - ((item.price * item.discount_pct) / 100); }
    const existingIndex = cart.findIndex(c => c.id === item.id && c.type === type);
    if (existingIndex >= 0) { const newCart = [...cart]; newCart[existingIndex].qty += 1; setCart(newCart); } 
    else { setCart([...cart, { cartId: `${type}_${item.id}`, id: item.id, type, name: itemName, price: finalPrice, qty: 1, kapster_id: null }]); }
  };

  const updateQty = (cartId, delta) => { setCart(cart.map(c => { if (c.cartId === cartId) { const newQty = c.qty + delta; return newQty > 0 ? { ...c, qty: newQty } : c; } return c; })); };
  const removeCartItem = (cartId) => { setCart(cart.filter(c => c.cartId !== cartId)); };
  const clearCart = () => { if(window.confirm("Delete All Items?")) setCart([]); };

  const totalBelanja = cart.reduce((sum, item) => sum + ((item.price || 0) * (item.qty || 1)), 0);
  const kembalian = form.paymentMethod === 'CASH' && form.cashReceived ? (parseInt(form.cashReceived) - totalBelanja) : 0;
  const quickCashOptions = [totalBelanja, 50000, 100000, 200000].filter(val => val >= totalBelanja);
  const uniqueQuickCash = [...new Set(quickCashOptions)].sort((a,b)=>a-b);

  const processTransaction = async () => {
    if(cart.length === 0) return alert("Keranjang Kosong!");
    if(form.paymentMethod === 'CASH' && (!form.cashReceived || parseInt(form.cashReceived) < totalBelanja)) return alert("Uang tunai kurang!");
    if(form.paymentMethod === 'MEMBER_BALANCE') {
       if(!activeMember) return alert("Pilih member terlebih dahulu!");
       if((activeMember.balance || 0) < totalBelanja) return alert("Saldo Member Tidak Mencukupi! Harap Top Up terlebih dahulu.");
    }
    
    setIsProcessing(true);
    const now = new Date();
    const invoiceId = `POS${now.getFullYear().toString().slice(-2)}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}-${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}`;
    const tDate = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    const tTime = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:00`;

    let payloads = [];
    let methodLabel = form.paymentMethod === 'EDC' ? `EDC ${form.selectedBank}` : form.paymentMethod;
    if(form.paymentMethod === 'MEMBER_BALANCE') methodLabel = 'SALDO MEMBER';

    const safeCustName = form.name || orderType || 'Walk In';
    const custNameFormat = `${safeCustName} [POS]${activeMember ? ` [MBR]` : ''}`;

    for (let item of cart) {
       for (let i = 0; i < item.qty; i++) {
          let sName = item.name || 'Item';
          if(item.type === 'product') sName = `[PRODUK] ${sName}`;
          if(item.type === 'academy') sName = `[ACADEMY] ${sName}`;

          payloads.push({
             business_slug: params.slug, customer_name: custNameFormat, customer_whatsapp: form.wa || invoiceId, service_name: sName, kapster_id: item.kapster_id || null, 
             booking_date: tDate, booking_time: tTime, payment_method: methodLabel, total_price: item.price || 0, proof_url: null
          });
       }
    }

    let earnedStars = 0; let newBalance = activeMember?.balance || 0;

    try {
       await supabase.from('industrial_reservations').insert(payloads);
       
       if(activeMember) {
          earnedStars = Math.floor(totalBelanja / STAR_THRESHOLD);
          if(form.paymentMethod === 'MEMBER_BALANCE') { newBalance -= totalBelanja; }
          await supabase.from('studio_members').update({ balance: newBalance, stars: (activeMember.stars || 0) + earnedStars }).eq('id', activeMember.id);
       }
       
       setReceiptData({
          isReprint: false, invoiceId, date: now.toLocaleString('id-ID'), customer: custNameFormat.replace(' [POS]',''), orderType, queueNo: transactions.length + 1,
          items: cart, total: totalBelanja, method: methodLabel, cash: form.cashReceived || 0,
          change: kembalian, notes: data.settings?.receipt_notes || '',
          member: activeMember ? { id: activeMember.member_id, earnedStars, currentStars: (activeMember.stars || 0) + earnedStars, currentBalance: newBalance } : null
       });

       setCart([]); setForm({ name: '', wa: '', paymentMethod: 'CASH', cashReceived: '', selectedBank: BANK_LIST[0] }); 
       setPaymentModal(false); setActiveMember(null); loadAll(); 
    } catch (e) { alert("Transaction Failed: " + e.message); } finally { setIsProcessing(false); }
  };

  const processTopUp = async () => {
     if(!topUpForm.amount || topUpForm.amount <= 0) return alert("Masukkan nominal top up yang benar!");
     setIsProcessing(true);
     const amount = parseInt(topUpForm.amount);
     
     const now = new Date();
     const tDate = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
     const tTime = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:00`;
     const invoiceId = `TPUP${now.getFullYear().toString().slice(-2)}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}-${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}`;
     
     let methodLabel = topUpForm.method === 'EDC' ? `EDC ${topUpForm.bank}` : topUpForm.method;
     const extDate = new Date(); extDate.setFullYear(extDate.getFullYear() + 1);

     try {
        const newBalance = (activeMember.balance || 0) + amount;
        await supabase.from('studio_members').update({ balance: newBalance, expiry_date: extDate.toISOString().split('T')[0] }).eq('id', activeMember.id);
        
        await supabase.from('industrial_reservations').insert([{ business_slug: params.slug, customer_name: `${activeMember.name || 'Member'} [POS] [MBR]`, customer_whatsapp: activeMember.phone || invoiceId, service_name: `[TOP UP SALDO] ${activeMember.member_id}`, kapster_id: null, booking_date: tDate, booking_time: tTime, payment_method: methodLabel, total_price: amount, proof_url: null }]);

        setReceiptData({
           isReprint: false, invoiceId, date: now.toLocaleString('id-ID'), customer: activeMember.name, orderType: 'TOP UP BALANCE', queueNo: '-',
           items: [{ name: 'TOP UP SALDO MEMBER', qty: 1, price: amount }], total: amount, method: methodLabel, cash: amount, change: 0, notes: 'Terima kasih telah melakukan Top Up.',
           member: { id: activeMember.member_id, earnedStars: 0, currentStars: activeMember.stars || 0, currentBalance: newBalance }
        });

        setShowTopUpModal(false); setTopUpForm({ amount:'', method:'CASH', bank:'' }); loadAll();
     } catch (e) { alert("Top Up Gagal: " + e.message); } finally { setIsProcessing(false); }
  };

  const handleRedeemReward = async (reward) => {
     if((activeMember.stars || 0) < reward.points) return alert("Poin tidak cukup!");
     setIsProcessing(true);
     
     const now = new Date();
     const tDate = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
     const tTime = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:00`;
     const invoiceId = `RDM${now.getFullYear().toString().slice(-2)}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}-${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}`;

     try {
        const newStars = (activeMember.stars || 0) - reward.points;
        await supabase.from('studio_members').update({ stars: newStars }).eq('id', activeMember.id);
        
        await supabase.from('industrial_reservations').insert([{ business_slug: params.slug, customer_name: `${activeMember.name || 'Member'} [POS] [MBR]`, customer_whatsapp: activeMember.phone || invoiceId, service_name: `[REDEEM] ${reward.name}`, kapster_id: null, booking_date: tDate, booking_time: tTime, payment_method: 'TUKAR POIN BINTANG', total_price: 0, proof_url: null }]);

        setReceiptData({
           isReprint: false, invoiceId, date: now.toLocaleString('id-ID'), customer: activeMember.name, orderType: 'REDEEM REWARD', queueNo: '-',
           items: [{ name: reward.name, qty: 1, price: 0 }], total: 0, method: 'TUKAR POIN BINTANG', cash: 0, change: 0, notes: `Anda telah menukarkan ${reward.points} Poin.`,
           member: { id: activeMember.member_id, earnedStars: 0, currentStars: newStars, currentBalance: activeMember.balance || 0 }
        });

        setShowRedeemModal(false); loadAll();
     } catch (e) { alert("Redeem Gagal: " + e.message); } finally { setIsProcessing(false); }
  };

  const handleReprintAuth = () => {
    if(inputReprintPass === (data.settings?.reprint_password || '123')) {
       setShowAuthModal(false); setInputReprintPass(''); setShowHistory(false); // Fix Bug Reprint Tertutup
       const kapsterData = data.kapsters.find(k => k.id === selectedTx.kapster_id);
       
       setReceiptData({ 
         isReprint: true, queueNo: 'REPRINT', invoiceId: selectedTx.customer_whatsapp || 'REPRINT', 
         date: `${selectedTx.booking_date} ${(selectedTx.booking_time || '').substring(0,5)}`, 
         customer: (selectedTx.customer_name || '').replace('[POS]','').replace('[MANUAL WA]',''), 
         orderType: 'REPRINT HISTORY', method: selectedTx.payment_method || '-', 
         items: [{ name: selectedTx.service_name || 'Item', kapster_name: kapsterData?.name || '', qty: 1, price: selectedTx.total_price || 0 }], 
         total: selectedTx.total_price || 0, cash: selectedTx.total_price || 0, change: 0, notes: 'Reprinted Document', member: null 
       });
    } else { alert("❌ SANDI REPRINT SALAH!"); }
  };

  const filteredServices = data.services.filter(s => (s.name || '').toLowerCase().includes((searchQuery || '').toLowerCase()));
  const filteredProducts = data.products.filter(p => (p.name || '').toLowerCase().includes((searchQuery || '').toLowerCase()));
  const filteredAcademy = data.academy.filter(a => (a.course_name || '').toLowerCase().includes((searchQuery || '').toLowerCase()));

  if (authStage === 'login') {
    return (
      <div style={{ background: '#0a0a0a', minHeight: '100vh', display: 'flex', color: 'white' }} className="no-print">
         <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', background: `linear-gradient(rgba(0,0,0,0.8), rgba(0,0,0,0.9)), url(${data.prefs?.bg_image_url || ''}) center/cover` }}>
            <div style={{ background: 'rgba(255,255,255,0.05)', padding: '50px', borderRadius: '40px', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)', textAlign: 'center' }}>
               {data.prefs?.studio_logo_url ? <img src={data.prefs.studio_logo_url} style={{ height: '100px', marginBottom: '20px' }}/> : <ShieldCheck size={80} color="#FFD700" style={{margin:'0 auto 20px'}}/>}
               <h1 style={{ margin: '0 0 10px', fontSize: '28px', fontWeight: '900', letterSpacing: '2px', color: '#FFD700', textTransform:'uppercase' }}>{(data.settings?.studio_name || 'STUDIO')} POS</h1>
               <p style={{ margin: 0, color: '#aaa', fontSize: '14px' }}>Secure Cashier Terminal</p>
            </div>
         </div>
         <div style={{ width: '450px', background: '#111', padding: '50px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <h2 style={{ textAlign: 'center', marginBottom: '10px', fontSize: '18px' }}>Enter PIN to Sign In</h2>
            <div style={{ background: '#000', padding: '20px', borderRadius: '15px', border: '1px solid #333', textAlign: 'center', fontSize: '24px', letterSpacing: '10px', marginBottom: '30px', height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
               {pinInput ? '•'.repeat(pinInput.length) : <span style={{color:'#444', letterSpacing:'normal', fontSize:'14px'}}>Please enter your PIN</span>}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '15px' }}>
               {[1,2,3,4,5,6,7,8,9].map(num => ( <button key={num} onClick={() => handlePinPress(num)} style={{ background: '#222', color: 'white', border: 'none', padding: '25px 0', fontSize: '24px', fontWeight: 'bold', borderRadius: '10px', cursor: 'pointer' }}>{num}</button> ))}
               <button style={{ background: 'transparent', border: 'none' }}></button>
               <button onClick={() => handlePinPress(0)} style={{ background: '#222', color: 'white', border: 'none', padding: '25px 0', fontSize: '24px', fontWeight: 'bold', borderRadius: '10px', cursor: 'pointer' }}>0</button>
               <button onClick={handlePinDelete} style={{ background: '#330000', color: '#ff4444', border: 'none', padding: '25px 0', fontSize: '20px', fontWeight: 'bold', borderRadius: '10px', cursor: 'pointer' }}>⌫</button>
            </div>
            <button onClick={handleLoginSubmit} style={{ width: '100%', padding: '20px', background: '#FFD700', color: 'black', border: 'none', borderRadius: '10px', marginTop: '30px', fontWeight: '900', fontSize: '16px', cursor: 'pointer' }}>SIGN IN</button>
         </div>
      </div>
    );
  }

  if (authStage === 'shift') {
    return (
      <div style={{ background: '#0a0a0a', minHeight: '100vh', display: 'flex', flexDirection: 'column', color: 'white' }} className="no-print">
         <header style={{ padding: '20px 40px', background: '#111', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #222' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
               {data.prefs?.studio_logo_url ? <img src={data.prefs.studio_logo_url} style={{ height: '50px', borderRadius:'50%' }}/> : <div style={{width:'50px',height:'50px',background:'#FFD700',borderRadius:'50%'}}></div>}
               <div>
                  <h2 style={{ margin: 0, fontSize: '24px' }}>{currentTime.toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'})}</h2>
                  <p style={{ margin: 0, color: '#888', fontSize: '12px' }}>{currentTime.toLocaleDateString('id-ID', {weekday:'long', day:'numeric', month:'long', year:'numeric'})} | POS-01 Terminal</p>
               </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
               <button onClick={() => setShowHistory(true)} style={{ background: '#222', color: '#FFD700', border: '1px solid #333', padding: '15px 20px', borderRadius: '10px', display:'flex', alignItems:'center', gap:'10px', cursor:'pointer', fontWeight:'bold' }}><BoxIcon size={18}/> 📦 HISTORY DATA</button>
               <button onClick={() => setAuthStage('login')} style={{ background: '#330000', color: '#ff4444', border: '1px solid #ff4444', padding: '15px 20px', borderRadius: '10px', display:'flex', alignItems:'center', gap:'10px', cursor:'pointer' }}><LogOut size={18}/> End Shift</button>
            </div>
         </header>

         <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
            <h1 style={{ marginBottom: '40px', fontSize: '28px', fontWeight: '900', color: '#FFD700' }}>SELECT ORDER TYPE</h1>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '25px', width: '100%', maxWidth: '800px' }}>
               <button onClick={() => { setOrderType('NON MEMBER CARD'); setAuthStage('pos'); setActiveMember(null); }} style={{ background: '#111', border: '1px solid #333', padding: '50px 20px', borderRadius: '20px', color: 'white', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer', transition: '0.2s' }}>NON MEMBER CARD</button>
               <button onClick={() => { setOrderType('MEMBER STUDIO'); setAuthStage('pos'); }} style={{ background: 'linear-gradient(45deg, #FFD700, #b8860b)', border: 'none', padding: '50px 20px', borderRadius: '20px', color: 'black', fontSize: '18px', fontWeight: '900', cursor: 'pointer', transition: '0.2s', boxShadow: '0 10px 30px rgba(255,215,0,0.3)' }}><Star size={24} style={{margin:'0 auto 10px', display:'block'}}/>MEMBER STUDIO</button>
               <button onClick={() => { setOrderType('WALK IN'); setAuthStage('pos'); setActiveMember(null); }} style={{ background: '#111', border: '1px solid #333', padding: '50px 20px', borderRadius: '20px', color: 'white', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer', transition: '0.2s' }}>WALK IN</button>
               <button onClick={() => { setOrderType('VIP BOOKING'); setAuthStage('pos'); setActiveMember(null); }} style={{ background: '#003311', border: '1px solid #00ff88', padding: '50px 20px', borderRadius: '20px', color: '#00ff88', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer', transition: '0.2s' }}>VIP BOOKING</button>
            </div>
         </div>
      </div>
    );
  }

  return (
    <>
      <style>{`
        body { background: #050505; color: white; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; overflow: hidden; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .pos-btn-grid { background: #111; border: 1px solid #222; border-radius: 12px; padding: 15px; cursor: pointer; display: flex; flexDirection: column; justifyContent: center; alignItems: center; text-align: center; height: 110px; transition: 0.1s; }
        .pos-btn-grid:active { transform: scale(0.95); opacity: 0.8; }
        .cat-btn { background: #222; color: #aaa; border: none; padding: 15px 20px; font-size: 14px; font-weight: bold; cursor: pointer; white-space: nowrap; border-right: 1px solid #111; text-transform: uppercase; }
        .cat-btn.active { background: #FFD700; color: #000; }
        .action-btn { flex: 1; padding: 20px; font-size: 14px; font-weight: 900; border: none; color: white; cursor: pointer; display: flex; justify-content: center; alignItems: center; gap: 8px; text-transform: uppercase; }
        .input-pos { background: #000; border: 1px solid #333; border-radius: 8px; padding: 15px; color: white; width: 100%; outline: none; box-sizing: border-box; font-size: 14px; font-weight: bold; }
        .input-pos:focus { border-color: #FFD700; }
        @keyframes slideDown { from { top: -50px; opacity: 0; } to { top: 20px; opacity: 1; } }
        
        @media print {
           .no-print { display: none !important; }
           body { background: white !important; color: black !important; margin: 0 !important; padding: 0 !important; width: 100% !important; }
           .print-only { display: block !important; width: 58mm !important; font-family: 'Courier New', Courier, monospace !important; font-size: 11px !important; color: black !important; margin: 0 auto !important; padding: 0 !important; }
           .print-logo { width: 40mm !important; max-width: 150px !important; margin: 0 auto 5px !important; display: block !important; filter: grayscale(100%) contrast(150%) !important; }
           .print-header { text-align: center; margin-bottom: 8px; }
           .print-divider { border-top: 1px dashed black; margin: 8px 0; }
           .print-item { display: flex; justify-content: space-between; margin-bottom: 4px; }
        }
      `}</style>

      {liveNotification && (
        <div className="no-print" style={{ position: 'fixed', top: 20, left: '50%', transform: 'translateX(-50%)', background: '#00ff88', color: 'black', padding: '15px 30px', borderRadius: '30px', zIndex: 9999, fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '10px', boxShadow: '0 10px 30px rgba(0,255,136,0.3)', animation: 'slideDown 0.5s ease' }}>
           <BellRing size={20}/> {liveNotification}
        </div>
      )}

      {/* STRUK CETAK THERMAL */}
      <div className="print-only" style={{ display: 'none' }}>
        {receiptData && (
           <>
              <div className="print-header">
                 {data.prefs?.studio_logo_url && <img src={data.prefs.studio_logo_url} className="print-logo" />}
                 <h2 style={{ margin: '5px 0 2px', fontSize: '14px', fontWeight: '900', textTransform: 'uppercase' }}>{(data.settings?.studio_name || 'STUDIO')}</h2>
                 {data.settings?.address_detail && <p style={{ margin: '0 0 2px', fontSize: '10px' }}>{data.settings.address_detail}</p>}
                 <div className="print-divider"></div>
                 {receiptData.isReprint && <p style={{ margin: '2px 0', textAlign: 'center', fontWeight:'bold', border:'1px solid black', padding:'2px' }}>* REPRINT COPY *</p>}
                 <p style={{ margin: '2px 0', fontSize: '10px', textAlign:'left', fontWeight:'bold' }}>ANTREAN / TRX KE: {receiptData.queueNo}</p>
                 <p style={{ margin: '2px 0', fontSize: '10px', textAlign:'left' }}>Order: {receiptData.orderType}</p>
                 <p style={{ margin: '2px 0', fontSize: '10px', textAlign:'left' }}>Inv  : {receiptData.invoiceId}</p>
                 <p style={{ margin: '2px 0', fontSize: '10px', textAlign:'left' }}>Date : {receiptData.date}</p>
                 <p style={{ margin: '2px 0', fontSize: '10px', textAlign:'left' }}>Cust : {receiptData.customer}</p>
              </div>
              
              <div className="print-divider"></div>
              
              <div style={{ marginBottom: '5px' }}>
                 {receiptData.items.map((item, idx) => (
                    <div key={idx} style={{ marginBottom: '6px' }}>
                       <div style={{ fontWeight: 'bold' }}>{item.name}</div>
                       {item.kapster_name && <div style={{ fontSize: '10px' }}>[Kap: {item.kapster_name}]</div>}
                       <div className="print-item">
                          <span>{item.qty} x {(item.price || 0).toLocaleString()}</span>
                          <span>{(item.qty * (item.price || 0)).toLocaleString()}</span>
                       </div>
                    </div>
                 ))}
              </div>

              <div className="print-divider"></div>

              <div className="print-item" style={{ fontWeight: 'bold', fontSize: '12px' }}><span>TOTAL DUE:</span><span>Rp {(receiptData.total || 0).toLocaleString()}</span></div>
              <div className="print-item"><span>PAID BY:</span><span>{receiptData.method}</span></div>
              
              {receiptData.method === 'CASH' && (
                 <>
                    <div className="print-item"><span>CASH:</span><span>Rp {parseInt(receiptData.cash || 0).toLocaleString()}</span></div>
                    <div className="print-item"><span>CHANGE:</span><span>Rp {(receiptData.change || 0).toLocaleString()}</span></div>
                 </>
              )}

              {receiptData.member && (
                 <>
                    <div className="print-divider"></div>
                    <div style={{ textAlign: 'center', fontSize: '10px', fontWeight:'bold' }}>STUDIO REWARDS</div>
                    <p style={{ margin: '2px 0', fontSize: '10px', textAlign:'left' }}>Member ID: {receiptData.member.id}</p>
                    <p style={{ margin: '2px 0', fontSize: '10px', textAlign:'left' }}>Earned Stars: +{receiptData.member.earnedStars}</p>
                    <p style={{ margin: '2px 0', fontSize: '10px', textAlign:'left' }}>Current Stars: {receiptData.member.currentStars}</p>
                    <p style={{ margin: '2px 0', fontSize: '10px', textAlign:'left' }}>Current Balance: Rp {(receiptData.member.currentBalance || 0).toLocaleString()}</p>
                 </>
              )}

              <div className="print-divider"></div>
              
              <div style={{ textAlign: 'center', marginTop: '15px', fontSize: '10px' }}>
                 {receiptData.notes && <p style={{ margin: '0 0 8px', whiteSpace:'pre-line' }}>{receiptData.notes}</p>}
                 <p style={{ margin: '0' }}>Thank You For Coming!</p>
                 <p style={{ margin: '8px 0 0', fontStyle: 'italic', fontSize:'9px' }}>System Enterprise &copy; Ultimate Hub</p>
              </div>
           </>
        )}
      </div>

      <div className="no-print" style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw' }}>
        
        {/* TOP STATUS BAR */}
        <div style={{ background: '#0a0a0a', padding: '10px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #222' }}>
           <div style={{ fontSize: '12px', color: '#888', display:'flex', alignItems:'center' }}>
              <button onClick={() => { setAuthStage('shift'); setCart([]); setActiveMember(null); }} style={{background:'transparent', border:'1px solid #555', color:'white', padding:'5px 15px', borderRadius:'10px', fontWeight:'bold', cursor:'pointer', marginRight:'15px', display:'flex', alignItems:'center', gap:'5px'}}><ArrowLeft size={14}/> GANTI TIPE ORDER</button>
              <b style={{ color: 'white' }}>Admin</b> | {currentTime.toLocaleDateString('en-US', {month:'2-digit', day:'2-digit', year:'numeric'})} - {currentTime.toLocaleTimeString('en-US', {hour12:true})}
           </div>
           <div style={{ fontSize: '12px', color: '#888', display:'flex', alignItems:'center' }}>
              <span style={{background:'#00ff88', color:'black', padding:'2px 8px', borderRadius:'10px', fontWeight:'bold', marginRight:'15px'}}>{orderType}</span> 
              TERMINAL POS-01
           </div>
        </div>

        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
           
           {/* KOLOM KIRI: CART / MEMBER AREA */}
           <div style={{ width: '400px', background: '#f5f5f5', display: 'flex', flexDirection: 'column', borderRight: '1px solid #ccc' }}>
              
              <div style={{ background: '#e0e0e0', padding: '15px', borderBottom: '1px solid #ccc' }}>
                 {activeMember ? (
                    <div style={{ background: 'linear-gradient(135deg, #111, #333)', borderRadius: '15px', padding: '15px', color: 'white', position: 'relative', overflow: 'hidden', boxShadow: '0 10px 20px rgba(0,0,0,0.3)' }}>
                       <Star size={80} color="rgba(255,215,0,0.1)" style={{position:'absolute', top:-10, right:-10}}/>
                       <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '15px' }}>
                          <div>
                             <h3 style={{ margin: '0 0 2px', fontSize: '16px', color: '#FFD700', fontWeight: '900', textTransform: 'uppercase' }}>{(activeMember.name || 'MEMBER')}</h3>
                             <span style={{ fontSize: '10px', color: '#aaa', fontFamily: 'monospace' }}>{activeMember.member_id}</span>
                          </div>
                          <button onClick={() => { setActiveMember(null); setForm({...form, name:'', wa:''}); }} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', padding: '5px', borderRadius: '50%', cursor: 'pointer' }}><X size={14}/></button>
                       </div>
                       <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom:'15px' }}>
                          <div style={{ background: 'rgba(0,0,0,0.4)', padding: '10px', borderRadius: '10px' }}>
                             <div style={{ fontSize: '9px', color: '#888' }}><Wallet size={10} style={{verticalAlign:'middle'}}/> BALANCE</div>
                             <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#00ff88' }}>Rp {(activeMember.balance || 0).toLocaleString()}</div>
                          </div>
                          <div style={{ background: 'rgba(0,0,0,0.4)', padding: '10px', borderRadius: '10px' }}>
                             <div style={{ fontSize: '9px', color: '#888' }}><Star size={10} style={{verticalAlign:'middle'}}/> STARS</div>
                             <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#FFD700' }}>{(activeMember.stars || 0)} ★</div>
                          </div>
                       </div>
                       
                       <div style={{ display:'flex', gap:'10px' }}>
                         <button onClick={() => setShowTopUpModal(true)} style={{ flex:1, background:'#00ff88', color:'black', border:'none', padding:'8px', borderRadius:'8px', fontWeight:'bold', fontSize:'10px', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:'5px' }}><PlusCircle size={14}/> TOP UP</button>
                         <button onClick={() => setShowRedeemModal(true)} style={{ flex:1, background:'#FFD700', color:'black', border:'none', padding:'8px', borderRadius:'8px', fontWeight:'bold', fontSize:'10px', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:'5px' }}><Gift size={14}/> REDEEM POIN</button>
                       </div>
                    </div>
                 ) : (
                    <div>
                       <div style={{ display: 'flex', gap: '5px' }}>
                          <input type="text" placeholder="Scan Member ID / HP..." value={memberSearch} onChange={e => setMemberSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && searchMember()} style={{ flex: 1, padding: '12px 15px', border: '1px solid #ccc', borderRadius: '8px', outline: 'none', fontSize: '12px' }} />
                          <button onClick={searchMember} style={{ background: '#222', color: 'white', border: 'none', padding: '0 15px', borderRadius: '8px', cursor: 'pointer' }}><Search size={16}/></button>
                       </div>
                    </div>
                 )}
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: '15px' }} className="no-scrollbar">
                 <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #ccc', paddingBottom: '5px', marginBottom: '15px', fontSize: '12px', fontWeight: 'bold', color: '#555' }}>
                    <span>Menu / Item List ({cart.length})</span>
                    <button onClick={clearCart} style={{ background: 'red', color: 'white', border: 'none', padding: '3px 10px', borderRadius: '5px', fontSize: '10px', cursor: 'pointer' }}>Clear All</button>
                 </div>
                 
                 {cart.map((item) => (
                    <div key={item.cartId} style={{ display: 'flex', marginBottom: '15px', borderBottom: '1px dashed #ddd', paddingBottom: '15px' }}>
                       <div style={{ width: '35px', fontWeight: '900', color: '#000', fontSize: '16px' }}>{item.qty}</div>
                       <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#000', lineHeight: '1.2' }}>{(item.name || 'Item').toUpperCase()}</div>
                          {item.kapster_name && <div style={{ fontSize: '11px', color: '#666', marginTop: '4px' }}>{(item.kapster_name || '').toUpperCase()}</div>}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '8px' }}>
                             {item.type !== 'service' && (
                                <div style={{ display: 'flex', border: '1px solid #aaa', borderRadius: '6px', overflow: 'hidden' }}>
                                   <button onClick={() => updateQty(item.cartId, -1)} style={{ background: '#fff', border: 'none', padding: '4px 12px', borderRight: '1px solid #aaa', cursor: 'pointer', fontWeight:'bold' }}>-</button>
                                   <button onClick={() => updateQty(item.cartId, 1)} style={{ background: '#fff', border: 'none', padding: '4px 12px', cursor: 'pointer', fontWeight:'bold' }}>+</button>
                                </div>
                             )}
                             <button onClick={() => removeCartItem(item.cartId)} style={{ background: 'transparent', border: 'none', color: 'red', fontSize: '12px', cursor: 'pointer', fontWeight:'bold' }}>Remove</button>
                          </div>
                       </div>
                       <div style={{ textAlign: 'right', fontWeight: '900', color: '#000', fontSize: '14px' }}>
                          {(item.qty * (item.price || 0)).toLocaleString()}
                       </div>
                    </div>
                 ))}
              </div>

              <div style={{ background: '#e0e0e0', padding: '20px', color: '#000', borderTop: '2px solid #ccc' }}>
                 <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '5px', fontWeight:'bold', color:'#555' }}><span>Subtotal</span><span>Rp {totalBelanja.toLocaleString()}</span></div>
                 <div style={{ borderTop: '2px dashed #888', margin: '10px 0' }}></div>
                 <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '24px', fontWeight: '900' }}><span>TOTAL DUE</span><span>Rp {totalBelanja.toLocaleString()}</span></div>
              </div>
           </div>

           {/* KOLOM KANAN: MENU SELECTION GRID */}
           <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#1a1a1a' }}>
              <div style={{ display: 'flex', background: '#000', overflowX: 'auto' }} className="no-scrollbar">
                 <button className={`cat-btn ${activeTab === 'services' ? 'active' : ''}`} onClick={() => setActiveTab('services')}>SERVICES</button>
                 <button className={`cat-btn ${activeTab === 'products' ? 'active' : ''}`} onClick={() => setActiveTab('products')}>STORE</button>
                 <button className={`cat-btn ${activeTab === 'academy' ? 'active' : ''}`} onClick={() => setActiveTab('academy')}>ACADEMY</button>
              </div>

              <div style={{ flex: 1, padding: '20px', overflowY: 'auto' }} className="no-scrollbar">
                 {loading ? ( <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}><Loader2 className="animate-spin" size={40} color="#FFD700"/></div> ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '15px' }}>
                       {activeTab === 'services' && filteredServices.map(s => (
                          <div key={s.id} onClick={() => setKapsterModal(s)} className="pos-btn-grid" style={{ background: '#111', border:'1px solid #444' }}>
                             <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'white', marginBottom: '10px', lineHeight: '1.2' }}>{(s.name || 'Unnamed Service').toUpperCase()}</span>
                             <span style={{ fontSize: '12px', color: '#FFD700', fontWeight:'bold' }}>{(s.price || 0).toLocaleString()}</span>
                          </div>
                       ))}
                       {activeTab === 'products' && filteredProducts.map(p => {
                          const finalP = (p.price || 0) - (((p.price || 0) * (p.discount_pct || 0)) / 100);
                          return (
                             <div key={p.id} onClick={() => addToCartItem(p, 'product')} className="pos-btn-grid" style={{ background: '#00704A', border:'none' }}>
                                {p.discount_pct > 0 && <span style={{ background: 'red', color: 'white', fontSize: '9px', padding: '2px 5px', borderRadius: '3px', position: 'absolute', top: 5, right: 5 }}>-{p.discount_pct}%</span>}
                                <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'white', marginBottom: '10px', lineHeight: '1.2' }}>{(p.name || 'Unnamed Product').toUpperCase()}</span>
                                <span style={{ fontSize: '12px', color: 'white', fontWeight:'bold' }}>{finalP.toLocaleString()}</span>
                             </div>
                          )
                       })}
                       {activeTab === 'academy' && filteredAcademy.map(a => (
                          <div key={a.id} onClick={() => addToCartItem(a, 'academy')} className="pos-btn-grid" style={{ background: '#b85e00', border:'none' }}>
                             <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'white', marginBottom: '10px', lineHeight: '1.2' }}>{(a.course_name || 'Unnamed Course').toUpperCase()}</span>
                             <span style={{ fontSize: '12px', color: 'white', fontWeight:'bold' }}>{(a.price || 0).toLocaleString()}</span>
                          </div>
                       ))}
                    </div>
                 )}
              </div>

              <div style={{ display: 'flex', background: '#000', padding: '15px', gap: '15px', borderTop: '1px solid #333' }}>
                 <div style={{ flex: 1, position: 'relative' }}>
                    <Search size={20} color="#aaa" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)' }}/>
                    <input type="text" placeholder="Search Menu/Item..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ width: '100%', padding: '20px 20px 20px 50px', background: '#222', border: '1px solid #333', color: 'white', borderRadius: '12px', outline: 'none', fontSize: '14px', boxSizing: 'border-box' }} />
                 </div>
                 <button onClick={() => setPaymentModal(true)} disabled={cart.length === 0} className="action-btn" style={{ background: cart.length > 0 ? '#00ff88' : '#333', color: cart.length > 0 ? 'black' : '#888', borderRadius: '12px', padding:'0 40px' }}><Banknote size={24}/> PAYMENT</button>
              </div>
           </div>
        </div>

        {/* MODAL: SELECT KAPSTER */}
        {kapsterModal && (
           <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 100, display: 'flex', alignItems: 'center', justifyItems: 'center', padding: '20px' }} onClick={() => setKapsterModal(null)}>
              <div style={{ margin: 'auto', background: '#111', borderRadius: '20px', width: '100%', maxWidth: '600px', border: '1px solid #333', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
                 <div style={{ background: '#222', padding: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom:'1px solid #333' }}>
                    <h2 style={{ margin: 0, color: '#FFD700', fontSize: '20px', fontWeight: '900' }}>Select Kapster: {kapsterModal.name || 'Unnamed'}</h2>
                    <X onClick={() => setKapsterModal(null)} color="white" style={{ cursor: 'pointer' }} size={28} />
                 </div>
                 <div style={{ padding: '25px', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '15px', maxHeight: '50vh', overflowY: 'auto' }} className="no-scrollbar">
                    {data.kapsters.map(k => {
                       const isDisabled = ((kapsterModal.disabled_kapsters) || []).includes(k.id);
                       const isOff = !k.is_available;
                       const finalPrice = kapsterModal.kapster_prices && kapsterModal.kapster_prices[k.id] !== undefined ? kapsterModal.kapster_prices[k.id] : (kapsterModal.price || 0);

                       if (isDisabled || isOff) {
                          return (
                             <div key={k.id} style={{ background: '#0a0a0a', padding: '20px', borderRadius: '15px', opacity: 0.5, border: '1px solid #222' }}>
                                <b style={{ color: 'white', fontSize: '16px', display: 'block' }}>{k.name || 'Unnamed'}</b>
                                <span style={{ fontSize: '11px', color: '#ff4444' }}>{isDisabled ? 'NOT AVAILABLE' : 'OFF DAY'}</span>
                             </div>
                          );
                       }
                       return (
                          <button key={k.id} onClick={() => addToCartService(kapsterModal, k)} style={{ background: '#1a1a1a', border: '1px solid #444', padding: '25px', borderRadius: '15px', cursor: 'pointer', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                             <b style={{ color: 'white', fontSize: '16px' }}>{k.name || 'Unnamed'}</b>
                             <span style={{ color: '#00ff88', fontWeight: '900', fontSize: '16px' }}>{finalPrice.toLocaleString()}</span>
                          </button>
                       );
                    })}
                 </div>
                 <div style={{padding:'20px', background:'#0a0a0a', borderTop:'1px solid #222'}}>
                    <button onClick={() => setKapsterModal(null)} style={{width:'100%', padding:'15px', background:'#333', color:'white', border:'none', borderRadius:'10px', fontWeight:'bold', cursor:'pointer'}}>KEMBALI / BATAL</button>
                 </div>
              </div>
           </div>
        )}

        {/* MODAL: TOP UP SALDO KHUSUS KASIR */}
        {showTopUpModal && activeMember && (
           <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding:'20px' }}>
              <div style={{ background: '#111', borderRadius: '25px', width: '100%', maxWidth: '500px', padding:'30px', border: '1px solid #00ff88' }}>
                 <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                    <h2 style={{ margin: 0, color: 'white', fontSize: '20px', fontWeight:'900' }}>TOP UP SALDO MEMBER</h2>
                    <X size={24} style={{cursor:'pointer'}} onClick={() => setShowTopUpModal(false)} />
                 </div>
                 
                 <div style={{background:'#0a0a0a', padding:'15px', borderRadius:'10px', marginBottom:'20px', border:'1px dashed #333'}}>
                    <p style={{margin:'0 0 5px', color:'#aaa', fontSize:'12px'}}>ID: {activeMember.member_id}</p>
                    <p style={{margin:0, color:'#00ff88', fontSize:'16px', fontWeight:'bold'}}>Sisa Saldo: Rp {(activeMember.balance || 0).toLocaleString()}</p>
                 </div>

                 <label style={{ fontSize: '12px', color: '#888', marginBottom: '10px', display: 'block', fontWeight:'bold' }}>NOMINAL TOP UP (Rp)</label>
                 <input type="number" value={topUpForm.amount} onChange={e => setTopUpForm({...topUpForm, amount: e.target.value})} style={{ width: '100%', padding: '20px', background: '#000', border: '1px solid #333', color: '#00ff88', borderRadius: '12px', outline: 'none', fontSize: '24px', fontWeight: 'bold', textAlign: 'center', boxSizing: 'border-box', marginBottom:'20px' }} />

                 <label style={{ fontSize: '12px', color: '#888', marginBottom: '10px', display: 'block', fontWeight:'bold' }}>METODE PEMBAYARAN</label>
                 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
                    <button onClick={() => setTopUpForm({...topUpForm, method: 'CASH'})} style={{ padding: '15px', background: topUpForm.method === 'CASH' ? '#FFD700' : '#222', color: topUpForm.method === 'CASH' ? 'black' : 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' }}>CASH</button>
                    <button onClick={() => setTopUpForm({...topUpForm, method: 'QRIS'})} style={{ padding: '15px', background: topUpForm.method === 'QRIS' ? '#FFD700' : '#222', color: topUpForm.method === 'QRIS' ? 'black' : 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' }}>QRIS</button>
                    <button onClick={() => setTopUpForm({...topUpForm, method: 'EDC'})} style={{ padding: '15px', background: topUpForm.method === 'EDC' ? '#FFD700' : '#222', color: topUpForm.method === 'EDC' ? 'black' : 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', gridColumn:'span 2' }}>DEBIT / CREDIT CARD</button>
                 </div>

                 {topUpForm.method === 'EDC' && (
                    <select className="input-pos" value={topUpForm.bank} onChange={e => setTopUpForm({...topUpForm, bank: e.target.value})} style={{ background: '#000', fontSize:'14px', marginBottom:'20px' }}>
                       <option value="">-- Pilih Bank EDC --</option>
                       {BANK_LIST.map(b => <option key={b} value={b}>{b}</option>)}
                    </select>
                 )}

                 <div style={{ display:'flex', gap:'10px' }}>
                    <button onClick={() => setShowTopUpModal(false)} style={{ flex:1, padding: '20px', background: '#333', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer' }}>BATAL</button>
                    <button disabled={isProcessing || !topUpForm.amount} onClick={processTopUp} style={{ flex:1, padding: '20px', background: '#00ff88', color: 'black', border: 'none', borderRadius: '12px', fontWeight: '900', cursor: 'pointer' }}>{isProcessing ? 'PROSES...' : 'PROSES TOP UP'}</button>
                 </div>
              </div>
           </div>
        )}

        {/* MODAL: REDEEM REWARD SYSTEM */}
        {showRedeemModal && activeMember && (
           <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding:'20px' }}>
              <div style={{ background: '#111', borderRadius: '25px', width: '100%', maxWidth: '600px', padding:'30px', border: '1px solid #FFD700', maxHeight:'80vh', display:'flex', flexDirection:'column' }}>
                 <div style={{ display: 'flex', justifyContent: 'space-between', alignItems:'center', marginBottom: '20px' }}>
                    <h2 style={{ margin: 0, color: '#FFD700', fontSize: '20px', fontWeight:'900' }}><Gift size={20} style={{verticalAlign:'middle'}}/> KATALOG TUKAR POIN</h2>
                    <X size={24} style={{cursor:'pointer'}} onClick={() => setShowRedeemModal(false)} />
                 </div>

                 <div style={{background:'#000', padding:'15px', borderRadius:'10px', marginBottom:'20px', textAlign:'center', border:'1px dashed #555'}}>
                    <p style={{margin:'0 0 5px', color:'#aaa', fontSize:'12px'}}>Poin Bintang Milik <b style={{color:'white'}}>{activeMember.name}</b>:</p>
                    <h2 style={{margin:0, color:'#FFD700', fontSize:'32px', fontWeight:'900'}}>{activeMember.stars || 0} ★</h2>
                 </div>

                 <div style={{ flex:1, overflowY:'auto', display:'flex', flexDirection:'column', gap:'10px' }} className="no-scrollbar">
                    {!(data.settings?.reward_catalog || []).length ? <p style={{textAlign:'center', color:'#888'}}>Katalog Reward Belum Diisi Oleh Admin.</p> : (
                       data.settings.reward_catalog.map(r => {
                          const canRedeem = (activeMember.stars || 0) >= r.points;
                          return (
                             <div key={r.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', background:'#1a1a1a', padding:'20px', borderRadius:'15px', border: canRedeem ? '1px solid #FFD700' : '1px solid #333', opacity: canRedeem ? 1 : 0.5 }}>
                                <div>
                                   <h3 style={{margin:'0 0 5px', color:'white', fontSize:'16px'}}>{r.name}</h3>
                                   <span style={{background:'#000', color:'#FFD700', padding:'3px 8px', borderRadius:'8px', fontSize:'12px', fontWeight:'bold'}}>{r.points} Stars</span>
                                </div>
                                <button disabled={!canRedeem || isProcessing} onClick={() => handleRedeemReward(r)} style={{ background: canRedeem ? '#FFD700' : '#333', color: canRedeem ? 'black' : '#888', border:'none', padding:'10px 20px', borderRadius:'10px', fontWeight:'bold', cursor: canRedeem ? 'pointer' : 'not-allowed' }}>REDEEM</button>
                             </div>
                          )
                       })
                    )}
                 </div>

                 <button onClick={() => setShowRedeemModal(false)} style={{ width: '100%', padding: '20px', background: '#333', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', marginTop:'20px' }}>KEMBALI / BATAL</button>
              </div>
           </div>
        )}

        {/* MODAL PAYMENT & CHECKOUT */}
        {paymentModal && (
           <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding:'20px' }}>
              <div style={{ background: '#111', borderRadius: '25px', width: '100%', maxWidth: '900px', display: 'flex', overflow: 'hidden', border: '1px solid #444', height:'80vh' }}>
                 
                 {/* Kiri: Payment Methods */}
                 <div style={{ width: '50%', padding: '30px', background: '#0a0a0a', borderRight: '1px solid #222', overflowY:'auto' }} className="no-scrollbar">
                    <h2 style={{ margin: '0 0 20px', color: 'white', fontSize: '24px', fontWeight:'900' }}>PAYMENT METHOD</h2>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '15px', marginBottom: '30px' }}>
                       <button onClick={() => setForm({...form, paymentMethod: 'CASH', selectedBank: ''})} style={{ padding: '20px', background: form.paymentMethod === 'CASH' ? '#FFD700' : '#222', color: form.paymentMethod === 'CASH' ? 'black' : 'white', border: 'none', borderRadius: '12px', fontWeight: '900', fontSize:'16px', cursor: 'pointer', display:'flex', alignItems:'center', gap:'15px' }}><Banknote size={24}/> CASH MONEY</button>
                       
                       {activeMember && (
                          <button onClick={() => setForm({...form, paymentMethod: 'MEMBER_BALANCE', selectedBank: ''})} style={{ padding: '20px', background: form.paymentMethod === 'MEMBER_BALANCE' ? '#00ff88' : '#003311', border: '1px solid #00ff88', color: form.paymentMethod === 'MEMBER_BALANCE' ? 'black' : '#00ff88', borderRadius: '12px', fontWeight: '900', fontSize:'16px', cursor: 'pointer', display:'flex', alignItems:'center', gap:'15px' }}><Wallet size={24}/> PAY VIA SALDO MEMBER (Rp {(activeMember.balance || 0).toLocaleString()})</button>
                       )}

                       {(data.wallet?.is_qr_active || true) && (
                          <button onClick={() => setForm({...form, paymentMethod: 'QRIS', selectedBank: ''})} style={{ padding: '20px', background: form.paymentMethod === 'QRIS' ? '#FFD700' : '#222', color: form.paymentMethod === 'QRIS' ? 'black' : 'white', border: 'none', borderRadius: '12px', fontWeight: '900', fontSize:'16px', cursor: 'pointer', display:'flex', alignItems:'center', gap:'15px' }}><QrCode size={24}/> QRIS ONLINE</button>
                       )}

                       <button onClick={() => setForm({...form, paymentMethod: 'EDC', selectedBank: BANK_LIST[0]})} style={{ padding: '20px', background: form.paymentMethod === 'EDC' ? '#FFD700' : '#222', color: form.paymentMethod === 'EDC' ? 'black' : 'white', border: 'none', borderRadius: '12px', fontWeight: '900', fontSize:'16px', cursor: 'pointer', display:'flex', alignItems:'center', gap:'15px' }}><CreditCard size={24}/> DEBIT / CREDIT CARD</button>
                    </div>

                    {form.paymentMethod === 'EDC' && (
                       <div style={{ background: '#111', padding: '20px', borderRadius: '15px', border: '1px solid #333' }}>
                          <label style={{ fontSize: '12px', color: '#888', marginBottom: '10px', display: 'block', fontWeight:'bold' }}>SELECT BANK / PROVIDER</label>
                          <select className="input-pos" value={form.selectedBank} onChange={e => setForm({...form, selectedBank: e.target.value})} style={{ background: '#000', fontSize:'16px' }}>
                             {BANK_LIST.map(b => <option key={b} value={b}>{b}</option>)}
                          </select>
                       </div>
                    )}

                    <button onClick={() => setPaymentModal(false)} style={{ width: '100%', padding: '20px', background: '#333', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', marginTop: '30px', display:'flex', justifyContent:'center', alignItems:'center', gap:'10px' }}><ArrowLeft size={18}/> KEMBALI KE KERANJANG</button>
                 </div>

                 {/* Kanan: Kalkulator / QRIS Bank Details */}
                 <div style={{ width: '50%', padding: '40px', background: '#111', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', borderBottom: '2px dashed #333', paddingBottom: '20px' }}>
                       <span style={{ color: '#888', fontSize: '18px', fontWeight:'bold' }}>Total Due</span>
                       <span style={{ color: '#00ff88', fontSize: '40px', fontWeight: '900' }}>Rp {totalBelanja.toLocaleString()}</span>
                    </div>

                    {form.paymentMethod === 'CASH' && (
                       <div style={{ flex: 1 }}>
                          <label style={{ fontSize: '12px', color: '#888', marginBottom: '10px', display: 'block', fontWeight:'bold' }}>QUICK CASH (Nominal Uang)</label>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', marginBottom: '20px' }}>
                             {uniqueQuickCash.map((amt, i) => (
                                <button key={i} onClick={() => setForm({...form, cashReceived: amt})} style={{ background: form.cashReceived == amt ? '#FFD700' : '#222', color: form.cashReceived == amt ? 'black' : 'white', padding: '15px', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer' }}>
                                   {amt === totalBelanja ? 'UANG PAS' : `Rp ${amt.toLocaleString()}`}
                                </button>
                             ))}
                          </div>
                          <input type="number" placeholder="Atau ketik manual..." value={form.cashReceived} onChange={e => setForm({...form, cashReceived: e.target.value})} style={{ width: '100%', padding: '20px', background: '#000', border: '1px solid #333', color: '#FFD700', borderRadius: '12px', outline: 'none', fontSize: '24px', fontWeight: 'bold', textAlign: 'center', boxSizing: 'border-box' }} />
                          
                          {form.cashReceived && (
                             <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px', padding: '20px', background: kembalian >= 0 ? '#003311' : '#330000', borderRadius: '12px', border: `1px solid ${kembalian >= 0 ? '#00ff88' : '#ff4444'}` }}>
                                <span style={{ color: kembalian >= 0 ? '#00ff88' : '#ff4444', fontSize: '18px', fontWeight: 'bold' }}>{kembalian >= 0 ? 'CHANGE (KEMBALI)' : 'SHORTAGE (KURANG)'}</span>
                                <span style={{ color: kembalian >= 0 ? '#00ff88' : '#ff4444', fontSize: '32px', fontWeight: '900' }}>{Math.abs(kembalian).toLocaleString()}</span>
                             </div>
                          )}
                       </div>
                    )}

                    {form.paymentMethod === 'QRIS' && data.wallet && (
                       <div style={{ flex: 1, textAlign: 'center', background:'#000', borderRadius:'15px', padding:'20px', border:'1px solid #333' }}>
                          <p style={{color:'#FFD700', fontWeight:'bold', margin:'0 0 15px 0'}}>SILAKAN SCAN / TRANSFER MANUAL</p>
                          {data.wallet.qr_url && <img src={data.wallet.qr_url} style={{width:'180px', borderRadius:'15px', marginBottom:'15px'}}/>}
                          
                          <div style={{background:'#111', padding:'15px', borderRadius:'10px', border:'1px dashed #555', textAlign:'left'}}>
                             <p style={{margin:'0 0 5px', color:'#aaa', fontSize:'10px'}}>BANK TUJUAN (MANUAL TRANSFER):</p>
                             <h4 style={{margin:0, color:'white', fontSize:'16px'}}>{data.wallet.bank_name || '-'} <span style={{color:'#00ff88'}}>{data.wallet.account_number || '-'}</span></h4>
                             <p style={{margin:'5px 0 0', color:'#FFD700', fontSize:'12px', fontWeight:'bold'}}>a/n {data.wallet.account_name || '-'}</p>
                          </div>
                       </div>
                    )}

                    {activeMember && (
                       <div style={{ background: '#002200', border: '1px solid #00ff88', padding: '20px', borderRadius: '12px', marginBottom: '20px', marginTop:'15px' }}>
                          <p style={{ margin: '0 0 5px', color: '#00ff88', fontSize: '12px', fontWeight: 'bold' }}>🌟 MEMBER REWARDS</p>
                          <p style={{ margin: 0, color: 'white', fontSize: '14px' }}>Akan mendapatkan <b>+{Math.floor(totalBelanja / STAR_THRESHOLD)} Stars</b> setelah pembayaran.</p>
                       </div>
                    )}

                    <button disabled={isProcessing} onClick={processTransaction} style={{ width: '100%', padding: '25px', background: '#00ff88', color: 'black', border: 'none', borderRadius: '12px', fontWeight: '900', fontSize: '20px', cursor: 'pointer', marginTop: 'auto', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '15px' }}>
                       {isProcessing ? <Loader2 className="animate-spin" size={28}/> : <Printer size={28}/>}
                       PAY & PRINT RECEIPT
                    </button>
                 </div>

              </div>
           </div>
        )}

        {/* MODAL SUCCESS PRINTING */}
        {receiptData && (
           <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.95)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ background: '#111', padding: '60px', borderRadius: '40px', textAlign: 'center', maxWidth: '500px', border: '2px solid #00ff88' }}>
                 <CheckCircle size={100} color="#00ff88" style={{ margin: '0 auto 30px' }} />
                 <h2 style={{ color: 'white', margin: '0 0 10px', fontSize: '32px', fontWeight:'900' }}>SUCCESS</h2>
                 <p style={{ color: '#aaa', fontSize: '16px', marginBottom: '40px', lineHeight:'1.5' }}>Receipt is printing.<br/>Data perfectly synced to Admin Hub.</p>
                 <button onClick={() => setReceiptData(null)} style={{ background: '#00ff88', color: 'black', padding: '25px', borderRadius: '15px', fontWeight: '900', fontSize: '18px', border: 'none', cursor: 'pointer', width: '100%', marginBottom: '15px' }}>NEW TRANSACTION</button>
                 <button onClick={() => window.print()} style={{ background: 'transparent', color: '#fff', padding: '20px', borderRadius: '15px', fontWeight: 'bold', fontSize: '16px', border: '1px solid #444', cursor: 'pointer', width: '100%' }}>RE-PRINT RECEIPT</button>
              </div>
           </div>
        )}

        {/* MODAL HISTORY KASIR HARI INI DENGAN REPRINT FIX & DATE PICKER */}
        {showHistory && (
           <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.95)', zIndex: 2000, padding: '30px', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                 <div style={{ display:'flex', alignItems:'center', gap:'15px' }}>
                    <h2 style={{ color: '#FFD700', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}><BoxIcon size={24}/> TRANSAKSI: </h2>
                    <input type="date" value={historyDate} onChange={e => setHistoryDate(e.target.value)} style={{ background:'#111', color:'white', border:'1px solid #FFD700', padding:'10px', borderRadius:'10px', outline:'none', fontWeight:'bold', cursor:'pointer' }} />
                 </div>
                 <X size={30} style={{ cursor: 'pointer' }} onClick={() => setShowHistory(false)} />
              </div>
              <div style={{ display: 'flex', gap: '15px', background: '#111', padding: '15px', borderRadius: '10px', color: '#888', fontSize: '12px', fontWeight: 'bold', marginBottom: '10px' }}>
                 <span style={{ flex: 1 }}>WAKTU</span><span style={{ flex: 2 }}>CUSTOMER</span><span style={{ flex: 2 }}>KAPSTER / ITEM</span><span style={{ flex: 1 }}>TOTAL</span><span style={{ width: '150px', textAlign: 'center' }}>AKSI (REPRINT)</span>
              </div>
              <div style={{ flex: 1, overflowY: 'auto' }} className="no-scrollbar">
                 {transactions.length === 0 && <p style={{ textAlign: 'center', color: '#555', marginTop: '50px' }}>Belum ada transaksi di tanggal ini.</p>}
                 {transactions.map(tx => {
                    const kapster = data.kapsters.find(k => k.id === tx.kapster_id); 
                    let sourceLabel = <span style={{background:'#0044cc', color:'white', padding:'2px 5px', borderRadius:'5px', fontSize:'9px', fontWeight:'bold'}}>WEB ONLINE</span>;
                    if((tx.customer_name || '').includes('[POS]')) sourceLabel = <span style={{background:'#FFD700', color:'black', padding:'2px 5px', borderRadius:'5px', fontSize:'9px', fontWeight:'bold'}}>KASIR POS</span>;
                    if((tx.customer_name || '').includes('[MANUAL')) sourceLabel = <span style={{background:'#00ff88', color:'black', padding:'2px 5px', borderRadius:'5px', fontSize:'9px', fontWeight:'bold'}}>MANUAL WA</span>;
                    return (
                      <div key={tx.id} style={{ display: 'flex', gap: '15px', background: '#0a0a0a', border: '1px solid #222', padding: '15px', borderRadius: '10px', marginBottom: '10px', alignItems: 'center' }}>
                         <span style={{ flex: 1, color: '#FFD700', fontWeight: 'bold' }}>{(tx.booking_time || '').substring(0,5)}</span>
                         <span style={{ flex: 2, fontSize: '12px' }}><b style={{color:'white'}}>{(tx.customer_name || 'Customer').replace('[POS]','').replace('[MANUAL WA]','')}</b> {sourceLabel}<br/><small style={{color:'#555'}}>{tx.payment_method || '-'}</small></span>
                         <span style={{ flex: 2, fontSize: '12px', color: '#00ff88' }}>{!tx.kapster_id ? <b style={{color:'white'}}>[STORE/ACADEMY]</b> : <b style={{color:'white'}}>{(kapster?.name || 'Unnamed')}</b>}<br/>{tx.service_name || 'Item'}</span>
                         <span style={{ flex: 1, fontWeight: 'bold' }}>Rp {(tx.total_price || 0).toLocaleString()}</span>
                         <div style={{ width: '150px', display: 'flex', gap: '10px' }}>
                            <button onClick={() => { setSelectedTx(tx); setShowAuthModal(true); }} style={{ flex: 1, background: '#FFD700', color: 'black', border: 'none', padding: '10px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}><Printer size={16} style={{margin:'0 auto'}}/></button>
                         </div>
                      </div>
                   )
                 })}
              </div>
           </div>
         )}

        {/* MODAL REPRINT AUTH */}
        {showAuthModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setShowAuthModal(false)}>
             <div style={{ background: '#111', padding: '30px', borderRadius: '20px', border: '1px solid #FFD700', textAlign: 'center', width: '300px' }} onClick={e => e.stopPropagation()}>
                <Lock size={40} color="#FFD700" style={{ margin: '0 auto 10px' }} />
                <h3 style={{ color: 'white', margin: '0 0 15px' }}>OTORISASI REPRINT</h3>
                <input type="password" value={inputReprintPass} onChange={e => setInputReprintPass(e.target.value)} style={{ width: '100%', padding: '15px', background: '#000', border: '1px solid #333', color: 'white', borderRadius: '10px', marginBottom: '15px', textAlign: 'center' }} />
                <button onClick={handleReprintAuth} style={{ width: '100%', background: '#FFD700', color: 'black', fontWeight: 'bold', padding: '15px', border: 'none', borderRadius: '10px', marginBottom:'10px' }}>BUKA & CETAK STRUK</button>
                <button onClick={() => setShowAuthModal(false)} style={{ width: '100%', background: 'transparent', color: '#888', fontWeight: 'bold', padding: '15px', border: '1px solid #444', borderRadius: '10px' }}>BATAL</button>
             </div>
          </div>
        )}

      </div>
    </>
  );
}

