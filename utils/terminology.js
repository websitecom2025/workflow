export const INDUSTRY_TYPES = [
  { id: 'barbershop', label: 'Barbershop / Hair Salon' },
  { id: 'clinic', label: 'Beauty & Health Clinic' },
  { id: 'mechanic', label: 'Auto Repair / Workshop' },
  { id: 'consulting', label: 'Professional Consulting' },
  { id: 'gym', label: 'Fitness & Gym' },
  { id: 'retail', label: 'Retail / Minimarket / Thrift' },
  { id: 'fnb', label: 'Coffee Shop / F&B' },
  { id: 'rental', label: 'Rental Business (Car/Studio)' },
  { id: 'cleaning', label: 'Laundry / Shoe Cleaning' },
  { id: 'hotel', label: 'Hotel Global / Hospitality' },
  { id: 'gadget', label: 'Gadget Store (HP & Laptop)' },
  { id: 'vape', label: 'Vape Shop & Liquid Lounge' },
  { id: 'surfing', label: 'Surfing Lesson & Board Rental' },
  { id: 'distributor', label: 'FMCG Distributor & Food Supplier' }
];

export const CURRENCIES = [
  { code: 'IDR', symbol: 'Rp', locale: 'id-ID' },
  { code: 'USD', symbol: '$', locale: 'en-US' },
  { code: 'EUR', symbol: '€', locale: 'en-IE' },
  { code: 'MYR', symbol: 'RM', locale: 'ms-MY' },
  { code: 'SGD', symbol: 'S$', locale: 'en-SG' }
];

const DICTIONARY = {
  barbershop: { STAFF_TITLE: 'Kapster / Stylist', SERVICE_TITLE: 'Cukur / Jasa', SEAT_TITLE: 'Kursi Cukur', PRODUCT_TITLE: 'Pomade / Haircare', APPOINTMENT: 'Jadwal Cukur', HAS_APPOINTMENT: true },
  clinic: { STAFF_TITLE: 'Dokter / Terapis', SERVICE_TITLE: 'Treatment / Konsultasi', SEAT_TITLE: 'Ruang Praktik', PRODUCT_TITLE: 'Obat / Skincare', APPOINTMENT: 'Jadwal Pasien', HAS_APPOINTMENT: true },
  mechanic: { STAFF_TITLE: 'Mekanik / Teknisi', SERVICE_TITLE: 'Servis Kendaraan', SEAT_TITLE: 'Area Servis (Paddock)', PRODUCT_TITLE: 'Sparepart / Oli', APPOINTMENT: 'Jadwal Servis', HAS_APPOINTMENT: true },
  consulting: { STAFF_TITLE: 'Konsultan / Ahli', SERVICE_TITLE: 'Sesi Konsultasi', SEAT_TITLE: 'Ruang Meeting', PRODUCT_TITLE: 'E-Book / Modul', APPOINTMENT: 'Jadwal Meeting', HAS_APPOINTMENT: true },
  gym: { STAFF_TITLE: 'Personal Trainer', SERVICE_TITLE: 'Sesi Latihan', SEAT_TITLE: 'Alat / Kelas', PRODUCT_TITLE: 'Suplemen / Merchandise', APPOINTMENT: 'Jadwal Kelas', HAS_APPOINTMENT: true },
  retail: { STAFF_TITLE: 'Kasir / SPG', SERVICE_TITLE: 'Jasa Tambahan', SEAT_TITLE: 'Rak / Etalase', PRODUCT_TITLE: 'Barang Retail', APPOINTMENT: 'Pre-Order', HAS_APPOINTMENT: false },
  fnb: { STAFF_TITLE: 'Barista / Waiter', SERVICE_TITLE: 'Layanan Ekstra', SEAT_TITLE: 'Nomor Meja', PRODUCT_TITLE: 'Menu / Makanan', APPOINTMENT: 'Reservasi Meja', HAS_APPOINTMENT: false },
  rental: { STAFF_TITLE: 'Admin / Supir', SERVICE_TITLE: 'Paket Sewa', SEAT_TITLE: 'Unit / Armada', PRODUCT_TITLE: 'Aksesoris Sewa', APPOINTMENT: 'Jadwal Sewa', HAS_APPOINTMENT: true },
  cleaning: { STAFF_TITLE: 'Teknisi Cuci', SERVICE_TITLE: 'Paket Cuci', SEAT_TITLE: 'Rak / Loker', PRODUCT_TITLE: 'Parfum / Cleaner', APPOINTMENT: 'Jadwal Pengambilan', HAS_APPOINTMENT: false },
  hotel: { STAFF_TITLE: 'Housekeeper / Staf', SERVICE_TITLE: 'Paket Inap / Layanan', SEAT_TITLE: 'Nomor Kamar', PRODUCT_TITLE: 'Fasilitas Ekstra', APPOINTMENT: 'Booking Kamar', HAS_APPOINTMENT: true },
  gadget: { STAFF_TITLE: 'Teknisi / Kasir', SERVICE_TITLE: 'Servis / Jasa', SEAT_TITLE: 'Rak / Meja', PRODUCT_TITLE: 'Gadget (IMEI)', APPOINTMENT: 'Antrean Servis', HAS_APPOINTMENT: true },
  vape: { STAFF_TITLE: 'Vaporista', SERVICE_TITLE: 'Recoil / Jasa', SEAT_TITLE: 'Vapor Bar', PRODUCT_TITLE: 'Liquid & Coils', APPOINTMENT: 'Rewick Slot', HAS_APPOINTMENT: true },
  surfing: { STAFF_TITLE: 'Instruktur / Surf Guide', SERVICE_TITLE: 'Sesi Surf / Sewa Papan', SEAT_TITLE: 'Slot Papan / Guide', PRODUCT_TITLE: 'Surf Gear / Accessories', APPOINTMENT: 'Jadwal Surfing', HAS_APPOINTMENT: true },
  distributor: { STAFF_TITLE: 'Sales Lapangan', SERVICE_TITLE: 'Layanan Pengiriman', SEAT_TITLE: 'Gudang Utama', PRODUCT_TITLE: 'Barang FMCG', APPOINTMENT: 'Jadwal Pengiriman', HAS_APPOINTMENT: true }
};

export const getTerms = (businessType = 'barbershop') => {
  return DICTIONARY[businessType] || DICTIONARY['barbershop'];
};

export const formatCurrency = (amount, currencyCode = 'IDR') => {
  const currency = CURRENCIES.find(c => c.code === currencyCode) || CURRENCIES[0];
  return new Intl.NumberFormat(currency.locale, {
    style: 'currency',
    currency: currency.code,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount || 0);
};

export const isFeatureActive = (feature, businessType = 'barbershop') => {
  const terms = getTerms(businessType);
  if (feature === 'appointment') return terms.HAS_APPOINTMENT;
  return true;
};

export const ANALYTICS_DICT = {
  barbershop: {
    CAT_1: { key: 'SERVICE', label: 'Jasa Cukur / Potong', icon: '✂️', color: '#FFD700' },
    CAT_2: { key: 'PRODUCT', label: 'Produk Retail (Pomade/Haircare)', icon: '🧴', color: '#00ff88' },
    CAT_3: { key: 'ADDON',   label: 'Layanan Tambahan (Creambath/Coloring)', icon: '💆', color: '#ff8800' },
    CAT_4: { key: 'ACADEMY', label: 'Academy / Kursus', icon: '🎓', color: '#00aaff' },
    PRIMARY_METRIC: 'Kapster Terlaris',
    SEAT_LABEL: 'Kursi',
    STAFF_METRIC: 'Rata-rata Klien per Kapster/Hari',
    COGS_LABEL: 'HPP Produk Retail',
    UNIQUE_KPI: [
      { id: 'avg_service_per_kapster', label: 'Avg Layanan/Kapster/Hari', tooltip: 'Total transaksi layanan ÷ jumlah kapster aktif ÷ hari operasional' },
      { id: 'retail_attach_rate', label: 'Retail Attach Rate', tooltip: '% transaksi yang disertai pembelian produk retail' },
      { id: 'kapster_utilization', label: 'Utilisasi Kapster (%)', tooltip: 'Jam kerja produktif ÷ total jam operasional × 100%' },
      { id: 'rebooking_rate', label: 'Rebooking Rate', tooltip: '% customer yang kembali dalam 30 hari' }
    ]
  },
  fnb: {
    CAT_1: { key: 'BEVERAGE', label: 'Minuman (Beverage)', icon: '☕', color: '#FFD700' },
    CAT_2: { key: 'FOOD',     label: 'Makanan (Food)', icon: '🍔', color: '#ff4444' },
    CAT_3: { key: 'ADDON',    label: 'Add-On / Modifier', icon: '➕', color: '#00ff88' },
    CAT_4: { key: 'PRODUCT',  label: 'Merchandise / Retail', icon: '🛍️', color: '#00aaff' },
    PRIMARY_METRIC: 'Menu Terlaris',
    SEAT_LABEL: 'Meja',
    STAFF_METRIC: 'Covers per Barista/Hari',
    COGS_LABEL: 'Food Cost (Bahan Baku)',
    UNIQUE_KPI: [
      { id: 'food_cost_pct', label: 'Food Cost %', tooltip: 'Total HPP bahan baku ÷ Total revenue × 100%. Target ideal: < 30%' },
      { id: 'beverage_cost_pct', label: 'Beverage Cost %', tooltip: 'HPP minuman ÷ Revenue minuman × 100%. Target ideal: < 25%' },
      { id: 'covers_per_day', label: 'Covers per Hari', tooltip: 'Jumlah pelanggan unik yang dilayani per hari' },
      { id: 'avg_cover_value', label: 'Avg Cover Value', tooltip: 'Total revenue ÷ total covers. Nilai rata-rata per customer' },
      { id: 'addon_attachment', label: 'Add-On Attachment Rate', tooltip: '% order yang menyertakan add-on/modifier' },
      { id: 'beverage_vs_food', label: 'Mix Minuman vs Makanan', tooltip: 'Split revenue antara minuman dan makanan' }
    ]
  },
  clinic: {
    CAT_1: { key: 'SERVICE', label: 'Treatment / Konsultasi', icon: '💉', color: '#FFD700' },
    CAT_2: { key: 'PRODUCT', label: 'Produk Skincare / Obat', icon: '💊', color: '#00ff88' },
    CAT_3: { key: 'ADDON',   label: 'Layanan Tambahan', icon: '🩺', color: '#ff8800' },
    CAT_4: { key: 'ACADEMY', label: 'Pelatihan / Sertifikasi', icon: '📜', color: '#00aaff' },
    PRIMARY_METRIC: 'Treatment Terlaris',
    SEAT_LABEL: 'Ruang',
    STAFF_METRIC: 'Pasien per Dokter/Hari',
    COGS_LABEL: 'HPP Obat/Alkes',
    UNIQUE_KPI: [
      { id: 'patient_volume', label: 'Volume Pasien/Hari', tooltip: 'Rata-rata jumlah pasien yang ditangani per hari' },
      { id: 'avg_treatment_value', label: 'Avg Treatment Value', tooltip: 'Nilai rata-rata per sesi treatment' },
      { id: 'product_attach_rate', label: 'Product Prescription Rate', tooltip: '% pasien yang membeli produk setelah treatment' },
      { id: 'room_utilization', label: 'Room Utilization (%)', tooltip: 'Jam ruang terpakai ÷ total jam operasional × 100%' }
    ]
  },
  retail: {
    CAT_1: { key: 'PRODUCT', label: 'Penjualan Produk', icon: '🛍️', color: '#FFD700' },
    CAT_2: { key: 'SERVICE', label: 'Jasa Tambahan', icon: '🔧', color: '#00ff88' },
    CAT_3: { key: 'ADDON',   label: 'Bundle / Upsell', icon: '📦', color: '#ff8800' },
    CAT_4: { key: 'ACADEMY', label: 'Event / Workshop', icon: '🎯', color: '#00aaff' },
    PRIMARY_METRIC: 'Produk Terlaris',
    SEAT_LABEL: 'Register',
    STAFF_METRIC: 'Trx per Kasir/Hari',
    COGS_LABEL: 'HPP Barang Retail',
    UNIQUE_KPI: [
      { id: 'basket_size', label: 'Basket Size (Items/Trx)', tooltip: 'Rata-rata jumlah item per transaksi' },
      { id: 'basket_value', label: 'Basket Value', tooltip: 'Rata-rata nilai belanja per kunjungan' },
      { id: 'inventory_turnover', label: 'Inventory Turnover', tooltip: 'Kecepatan perputaran stok. Makin tinggi makin sehat' },
      { id: 'shrinkage_rate', label: 'Shrinkage Estimate (%)', tooltip: 'Estimasi kehilangan stok dari audit opname' }
    ]
  },
  gym: {
    CAT_1: { key: 'SERVICE',  label: 'Sesi PT / Kelas Fitness', icon: '🏋️', color: '#FFD700' },
    CAT_2: { key: 'PRODUCT',  label: 'Suplemen / Merchandise', icon: '💪', color: '#00ff88' },
    CAT_3: { key: 'ADDON',    label: 'Membership Add-On', icon: '🎫', color: '#ff8800' },
    CAT_4: { key: 'ACADEMY',  label: 'Sertifikasi / Workshop', icon: '📋', color: '#00aaff' },
    PRIMARY_METRIC: 'Kelas / Paket Terlaris',
    SEAT_LABEL: 'Studio',
    STAFF_METRIC: 'Member per Trainer/Hari',
    COGS_LABEL: 'HPP Suplemen/Merch',
    UNIQUE_KPI: [
      { id: 'active_members', label: 'Active Members', tooltip: 'Jumlah member aktif dengan membership valid' },
      { id: 'revenue_per_member', label: 'Revenue per Member', tooltip: 'Total revenue ÷ total active members' },
      { id: 'class_fill_rate', label: 'Class Fill Rate (%)', tooltip: 'Rata-rata % kapasitas kelas yang terisi' },
      { id: 'pt_utilization', label: 'PT Utilization Rate', tooltip: 'Jam sesi PT aktif ÷ jam kerja total PT × 100%' }
    ]
  },
  mechanic: {
    CAT_1: { key: 'SERVICE', label: 'Jasa Servis Kendaraan', icon: '🔧', color: '#FFD700' },
    CAT_2: { key: 'PRODUCT', label: 'Sparepart / Oli / Aksesoris', icon: '⚙️', color: '#00ff88' },
    CAT_3: { key: 'ADDON',   label: 'Layanan Tambahan', icon: '🚗', color: '#ff8800' },
    CAT_4: { key: 'ACADEMY', label: 'Pelatihan Teknis', icon: '🛠️', color: '#00aaff' },
    PRIMARY_METRIC: 'Jasa Terlaris',
    SEAT_LABEL: 'Paddock',
    STAFF_METRIC: 'Servis per Mekanik/Hari',
    COGS_LABEL: 'HPP Sparepart',
    UNIQUE_KPI: [
      { id: 'bay_utilization', label: 'Bay Utilization (%)', tooltip: 'Jam paddock terpakai ÷ total jam operasional × 100%' },
      { id: 'parts_margin', label: 'Parts Gross Margin (%)', tooltip: '(Revenue sparepart - HPP sparepart) ÷ Revenue × 100%' },
      { id: 'avg_ticket', label: 'Avg Repair Ticket', tooltip: 'Rata-rata nilai per tiket servis (termasuk part + jasa)' },
      { id: 'service_per_mekanik', label: 'Servis per Mekanik/Hari', tooltip: 'Produktivitas rata-rata per mekanik' }
    ]
  },
  rental: {
    CAT_1: { key: 'SERVICE', label: 'Pendapatan Sewa', icon: '🚗', color: '#FFD700' },
    CAT_2: { key: 'PRODUCT', label: 'Aksesoris / Add-On Sewa', icon: '🎒', color: '#00ff88' },
    CAT_3: { key: 'ADDON',   label: 'Extra Service (Supir, dll)', icon: '👨‍✈️', color: '#ff8800' },
    CAT_4: { key: 'ACADEMY', label: 'Voucher / Paket Khusus', icon: '🎟️', color: '#00aaff' },
    PRIMARY_METRIC: 'Unit Terlaris',
    SEAT_LABEL: 'Armada',
    STAFF_METRIC: 'Trx per Staff/Hari',
    COGS_LABEL: 'HPP Addon/BBM',
    UNIQUE_KPI: [
      { id: 'fleet_utilization', label: 'Fleet Utilization (%)', tooltip: 'Unit/armada aktif disewa ÷ total unit × 100%' },
      { id: 'avg_rental_duration', label: 'Avg Rental Duration (Hari)', tooltip: 'Rata-rata lamanya periode sewa per transaksi' },
      { id: 'revenue_per_unit', label: 'Revenue per Unit/Hari', tooltip: 'Total revenue ÷ total unit ÷ hari aktif' },
      { id: 'idle_rate', label: 'Idle Rate (%)', tooltip: '% waktu armada tidak disewa (100% - Utilization Rate)' }
    ]
  },
  cleaning: {
    CAT_1: { key: 'SERVICE', label: 'Paket Cuci / Layanan', icon: '🧼', color: '#FFD700' },
    CAT_2: { key: 'PRODUCT', label: 'Produk (Parfum/Cleaner)', icon: '🧴', color: '#00ff88' },
    CAT_3: { key: 'ADDON',   label: 'Express / Premium Upgrade', icon: '⚡', color: '#ff8800' },
    CAT_4: { key: 'ACADEMY', label: 'Paket Langganan', icon: '📅', color: '#00aaff' },
    PRIMARY_METRIC: 'Paket Terlaris',
    SEAT_LABEL: 'Mesin',
    STAFF_METRIC: 'Cucian per Staff/Hari',
    COGS_LABEL: 'HPP Chemical/Cleaner',
    UNIQUE_KPI: [
      { id: 'orders_per_day', label: 'Order per Hari', tooltip: 'Volume order cuci yang masuk per hari' },
      { id: 'avg_turnaround', label: 'Avg Turnaround Time', tooltip: 'Rata-rata waktu dari masuk sampai selesai' },
      { id: 'addon_upgrade_rate', label: 'Upgrade Rate (%)', tooltip: '% customer yang upgrade ke paket express/premium' },
      { id: 'repeat_customer_rate', label: 'Repeat Customer Rate (%)', tooltip: '% pelanggan yang kembali dalam 30 hari' }
    ]
  },
  consulting: {
    CAT_1: { key: 'SERVICE', label: 'Sesi Konsultasi', icon: '💼', color: '#FFD700' },
    CAT_2: { key: 'PRODUCT', label: 'E-Book / Modul Digital', icon: '📚', color: '#00ff88' },
    CAT_3: { key: 'ADDON',   label: 'Follow-Up Session', icon: '📞', color: '#ff8800' },
    CAT_4: { key: 'ACADEMY', label: 'Workshop / Retainer', icon: '🎯', color: '#00aaff' },
    PRIMARY_METRIC: 'Sesi Terlaris',
    SEAT_LABEL: 'Room',
    STAFF_METRIC: 'Klien per Konsultan/Hari',
    COGS_LABEL: 'HPP Modul/Material',
    UNIQUE_KPI: [
      { id: 'hourly_rate', label: 'Effective Hourly Rate', tooltip: 'Total revenue ÷ total jam konsultasi' },
      { id: 'client_retention', label: 'Client Retention Rate (%)', tooltip: '% klien yang melanjutkan ke sesi berikutnya' },
      { id: 'proposal_conversion', label: 'Conversion Rate (%)', tooltip: '% booking dari total inquiry yang masuk' },
      { id: 'avg_engagement_value', label: 'Avg Engagement Value', tooltip: 'Total revenue ÷ jumlah klien unik' }
    ]
  },
  vape: {
    CAT_1: { key: 'LIQUID', label: 'Liquid (Saltnic/Freebase)', icon: '💨', color: '#FFD700' },
    CAT_2: { key: 'DEVICE', label: 'Device (Mod/Pod/AIO)', icon: '🔌', color: '#00ff88' },
    CAT_3: { key: 'RECOIL', label: 'Recoil & Jasa Vaporista', icon: '🛠️', color: '#ff8800' },
    CAT_4: { key: 'ACC',    label: 'Aksesoris (Coil/Cotton/Battery)', icon: '🔋', color: '#00aaff' },
    PRIMARY_METRIC: 'Liquid Terlaris',
    SEAT_LABEL: 'Vapor Bar',
    STAFF_METRIC: 'Jasa per Vaporista/Hari',
    COGS_LABEL: 'HPP Liquid & Device',
    UNIQUE_KPI: [
      { id: 'tasting_bar_match', label: 'Tasting Log Match Rate (%)', tooltip: 'Rasio kesesuaian profil rasa liquid di tasting bar' },
      { id: 'recoil_volume', label: 'Volume Recoil/Hari', tooltip: 'Rata-rata pengerjaan recoil/rewick per hari' },
      { id: 'commission_payout', label: 'Total Komisi Vaporista', tooltip: 'Total komisi 40% terbayarkan ke Vaporista' },
      { id: 'avg_vape_ticket', label: 'Avg Vape Ticket Value', tooltip: 'Rata-rata transaksi per customer' }
    ]
  },
  gadget: {
    CAT_1: { key: 'GADGET', label: 'Unit Gadget (IMEI)', icon: '📱', color: '#FFD700' },
    CAT_2: { key: 'REPAIR', label: 'Jasa Servis & Part', icon: '🔧', color: '#00ff88' },
    CAT_3: { key: 'TRADEIN', label: 'Tukar Tambah (Trade-In)', icon: '♻️', color: '#ff8800' },
    CAT_4: { key: 'ACC',    label: 'Aksesoris & Gadget Care', icon: '🎧', color: '#00aaff' },
    PRIMARY_METRIC: 'Gadget Terlaris',
    SEAT_LABEL: 'Rak/Counter',
    STAFF_METRIC: 'Servis per Teknisi/Hari',
    COGS_LABEL: 'HPP Unit Gadget',
    UNIQUE_KPI: [
      { id: 'imei_in_stock', label: 'IMEI Ready Stock', tooltip: 'Jumlah unit serial number aktif yang siap dijual' },
      { id: 'repair_completion', label: 'Repair Resolution Rate (%)', tooltip: '% servis selesai tepat waktu' },
      { id: 'tradein_value', label: 'Volume Tukar Tambah', tooltip: 'Total nilai transaksi trade-in' },
      { id: 'avg_gadget_ticket', label: 'Avg Ticket Value', tooltip: 'Rata-rata nilai per transaksi penjualan unit/servis' }
    ]
  },
  hotel: {
    CAT_1: { key: 'ROOM',   label: 'Kamar (Room Booking)', icon: '🏨', color: '#FFD700' },
    CAT_2: { key: 'FOOD',   label: 'Food & Room Service', icon: '🍳', color: '#ff4444' },
    CAT_3: { key: 'EXTRA',  label: 'Extra Bed & Breakfast', icon: '🛏️', color: '#ff8800' },
    CAT_4: { key: 'EVENT',  label: 'Meeting Room / Event', icon: '🤝', color: '#00aaff' },
    PRIMARY_METRIC: 'Kamar Terpopuler',
    SEAT_LABEL: 'Nomor Kamar',
    STAFF_METRIC: 'SOP Inspect per Housekeeper/Hari',
    COGS_LABEL: 'Cost Operational Kamar',
    UNIQUE_KPI: [
      { id: 'room_occupancy', label: 'Occupancy Rate (%)', tooltip: 'Persentase kamar terisi ÷ total kamar tersedia × 100%' },
      { id: 'adr_kpi', label: 'Average Daily Rate (ADR)', tooltip: 'Rata-rata pendapatan per kamar terisi' },
      { id: 'revpar_kpi', label: 'Revenue per Available Room (RevPAR)', tooltip: 'ADR × Occupancy Rate' },
      { id: 'cleaning_turnaround', label: 'Avg Cleaning Time (Menit)', tooltip: 'Rata-rata waktu pembersihan kamar dari kotor ke siap huni' }
    ]
  },
  surfing: {
    CAT_1: { key: 'RENTAL', label: 'Sewa Papan (Surf Board Rental)', icon: '🏄', color: '#FFD700' },
    CAT_2: { key: 'SERVICE', label: 'Kelas / Sesi Instruktur', icon: '🌊', color: '#00ff88' },
    CAT_3: { key: 'PRODUCT', label: 'Pakaian & Perlengkapan Surf', icon: '👕', color: '#ff8800' },
    CAT_4: { key: 'ACADEMY', label: 'Surf Camp & Coaching', icon: '🏆', color: '#00aaff' },
    PRIMARY_METRIC: 'Papan / Sesi Terlaris',
    SEAT_LABEL: 'Papan',
    STAFF_METRIC: 'Sesi per Instruktur/Hari',
    COGS_LABEL: 'HPP Perlengkapan Surfing',
    UNIQUE_KPI: [
      { id: 'board_occupancy', label: 'Board Utilization %', tooltip: 'Rasio papan sewa terpakai ÷ total kapasitas' },
      { id: 'coaching_ratio', label: 'Sesi Instruktur per Hari', tooltip: 'Rata-rata sesi kelas berselancar per hari' },
      { id: 'gear_sales', label: 'Surf Gear Attach Rate %', tooltip: 'Persentase sewa papan yang dibarengi pembelian surf gear' },
      { id: 'avg_surf_ticket', label: 'Avg Surf Ticket Value', tooltip: 'Rata-rata nilai transaksi sewa/kursus' }
    ]
  },
  distributor: {
    CAT_1: { key: 'PRODUCT', label: 'Nugget & Frozen', icon: '❄️', color: '#FFD700' },
    CAT_2: { key: 'DRY',     label: 'Dry Food / Snack', icon: '🍪', color: '#00ff88' },
    CAT_3: { key: 'BEVERAGE', label: 'Minuman / FMCG', icon: '🧃', color: '#ff8800' },
    CAT_4: { key: 'OTHER',    label: 'Lainnya / Retur', icon: '📦', color: '#00aaff' },
    PRIMARY_METRIC: 'Toko Terpopuler',
    SEAT_LABEL: 'Gudang',
    STAFF_METRIC: 'Kunjungan per Sales/Hari',
    COGS_LABEL: 'HPP Barang FMCG',
    UNIQUE_KPI: [
      { id: 'ar_aging', label: 'Piutang Jatuh Tempo', tooltip: 'Jumlah piutang yang mendekati atau melewati jatuh tempo' },
      { id: 'retur_rate', label: 'Retur Rate (%)', tooltip: 'Persentase nilai barang retur dibanding total omzet' },
      { id: 'out_of_stock_kpi', label: 'OutOfStock Items', tooltip: 'Jumlah item dengan stok di bawah batas minimum' },
      { id: 'profit_per_toko_kpi', label: 'Avg Profit per Toko', tooltip: 'Total laba bersih ÷ jumlah toko aktif' }
    ]
  }
};

export const getAnalyticsTerms = (businessType = 'barbershop') => {
  const base = ANALYTICS_DICT[businessType] || ANALYTICS_DICT['barbershop'];

  // =====================================================================
  // KPI FORMULA ENGINE — Per-Industry Adaptive Scorecard
  // Injected here so finance/page.js always receives callable functions
  // =====================================================================
  const KPI_MAP = {
    barbershop: {
      kpi1_label: 'Avg Layanan/Kapster/Hari',
      kpi1_icon: '✂️',
      kpi1_formula: (gross, trx, unique, days, mix) => {
        const svcTrx = unique?.totalServices || 0;
        return svcTrx > 0 && days > 0 ? `${(svcTrx / days).toFixed(1)} svc/hari` : '0 svc/hari';
      },
      kpi2_label: 'Retail Attach Rate',
      kpi2_icon: '🧴',
      kpi2_formula: (gross, trx, unique, days, mix) => {
        const pct = trx > 0 ? ((unique?.retailTrx || 0) / trx) * 100 : 0;
        return `${pct.toFixed(1)}%`;
      },
      kpi3_label: 'Add-On Rate',
      kpi3_icon: '💆',
      kpi3_formula: (gross, trx, unique, days, mix) => {
        const pct = trx > 0 ? ((unique?.addonOrders || 0) / trx) * 100 : 0;
        return `${pct.toFixed(1)}%`;
      },
      kpi4_label: 'Avg Transaction Price',
      kpi4_icon: '💰',
      kpi4_formula: (gross, trx, unique, days, mix) => {
        const atp = trx > 0 ? Math.round(gross / trx) : 0;
        return `Rp ${atp.toLocaleString()}`;
      },
    },
    fnb: {
      kpi1_label: 'Food Cost %',
      kpi1_icon: '🍔',
      kpi1_formula: (gross, trx, unique, days, mix) => {
        const foodRev = mix?.cat2 || 0;
        const pct = gross > 0 ? (foodRev / gross) * 100 : 0;
        return `${pct.toFixed(1)}%`;
      },
      kpi2_label: 'Covers per Hari',
      kpi2_icon: '☕',
      kpi2_formula: (gross, trx, unique, days, mix) => {
        return days > 0 ? `${Math.round(trx / days)} covers` : '0 covers';
      },
      kpi3_label: 'Add-On Attachment Rate',
      kpi3_icon: '➕',
      kpi3_formula: (gross, trx, unique, days, mix) => {
        const pct = trx > 0 ? ((unique?.addonOrders || 0) / trx) * 100 : 0;
        return `${pct.toFixed(1)}%`;
      },
      kpi4_label: 'Avg Cover Value',
      kpi4_icon: '💰',
      kpi4_formula: (gross, trx, unique, days, mix) => {
        const val = trx > 0 ? Math.round(gross / trx) : 0;
        return `Rp ${val.toLocaleString()}`;
      },
    },
    clinic: {
      kpi1_label: 'Volume Pasien/Hari',
      kpi1_icon: '💉',
      kpi1_formula: (gross, trx, unique, days, mix) => `${days > 0 ? Math.round(trx / days) : 0} pasien`,
      kpi2_label: 'Avg Treatment Value',
      kpi2_icon: '🩺',
      kpi2_formula: (gross, trx, unique, days, mix) => `Rp ${trx > 0 ? Math.round(gross / trx).toLocaleString() : 0}`,
      kpi3_label: 'Product Prescription Rate',
      kpi3_icon: '💊',
      kpi3_formula: (gross, trx, unique, days, mix) => {
        const pct = trx > 0 ? ((unique?.retailTrx || 0) / trx) * 100 : 0;
        return `${pct.toFixed(1)}%`;
      },
      kpi4_label: 'Add-On Rate',
      kpi4_icon: '➕',
      kpi4_formula: (gross, trx, unique, days, mix) => {
        const pct = trx > 0 ? ((unique?.addonOrders || 0) / trx) * 100 : 0;
        return `${pct.toFixed(1)}%`;
      },
    },
    retail: {
      kpi1_label: 'Basket Value Rata-rata',
      kpi1_icon: '🛍️',
      kpi1_formula: (gross, trx, unique, days, mix) => `Rp ${trx > 0 ? Math.round(gross / trx).toLocaleString() : 0}`,
      kpi2_label: 'Trx per Hari',
      kpi2_icon: '🧾',
      kpi2_formula: (gross, trx, unique, days, mix) => `${days > 0 ? Math.round(trx / days) : 0} trx`,
      kpi3_label: 'Bundle / Upsell Rate',
      kpi3_icon: '📦',
      kpi3_formula: (gross, trx, unique, days, mix) => {
        const pct = trx > 0 ? ((unique?.addonOrders || 0) / trx) * 100 : 0;
        return `${pct.toFixed(1)}%`;
      },
      kpi4_label: 'Revenue Produk (%)',
      kpi4_icon: '💰',
      kpi4_formula: (gross, trx, unique, days, mix) => {
        const pct = gross > 0 ? ((mix?.cat1 || 0) / gross) * 100 : 0;
        return `${pct.toFixed(1)}%`;
      },
    },
    gym: {
      kpi1_label: 'Sesi PT per Hari',
      kpi1_icon: '🏋️',
      kpi1_formula: (gross, trx, unique, days, mix) => `${days > 0 ? Math.round((unique?.totalServices || 0) / days) : 0} sesi`,
      kpi2_label: 'Revenue per Member',
      kpi2_icon: '💪',
      kpi2_formula: (gross, trx, unique, days, mix) => `Rp ${trx > 0 ? Math.round(gross / trx).toLocaleString() : 0}`,
      kpi3_label: 'Membership Add-On Rate',
      kpi3_icon: '🎫',
      kpi3_formula: (gross, trx, unique, days, mix) => {
        const pct = trx > 0 ? ((unique?.addonOrders || 0) / trx) * 100 : 0;
        return `${pct.toFixed(1)}%`;
      },
      kpi4_label: 'Avg Transaction Price',
      kpi4_icon: '💰',
      kpi4_formula: (gross, trx, unique, days, mix) => `Rp ${trx > 0 ? Math.round(gross / trx).toLocaleString() : 0}`,
    },
    mechanic: {
      kpi1_label: 'Servis per Mekanik/Hari',
      kpi1_icon: '🔧',
      kpi1_formula: (gross, trx, unique, days, mix) => `${days > 0 ? Math.round(trx / days) : 0} unit`,
      kpi2_label: 'Avg Repair Ticket',
      kpi2_icon: '⚙️',
      kpi2_formula: (gross, trx, unique, days, mix) => `Rp ${trx > 0 ? Math.round(gross / trx).toLocaleString() : 0}`,
      kpi3_label: 'Parts Attach Rate',
      kpi3_icon: '🚗',
      kpi3_formula: (gross, trx, unique, days, mix) => {
        const pct = gross > 0 ? ((mix?.cat2 || 0) / gross) * 100 : 0;
        return `${pct.toFixed(1)}%`;
      },
      kpi4_label: 'Add-On / Layanan Tambahan',
      kpi4_icon: '🛠️',
      kpi4_formula: (gross, trx, unique, days, mix) => {
        const pct = trx > 0 ? ((unique?.addonOrders || 0) / trx) * 100 : 0;
        return `${pct.toFixed(1)}%`;
      },
    },
    rental: {
      kpi1_label: 'Fleet Utilization (%)',
      kpi1_icon: '🚗',
      kpi1_formula: (gross, trx, unique, days, mix) => `${days > 0 ? Math.round(trx / days) : 0} trx/hari`,
      kpi2_label: 'Revenue per Unit/Hari',
      kpi2_icon: '💰',
      kpi2_formula: (gross, trx, unique, days, mix) => `Rp ${trx > 0 ? Math.round(gross / trx).toLocaleString() : 0}`,
      kpi3_label: 'Extra Service Rate',
      kpi3_icon: '👨‍✈️',
      kpi3_formula: (gross, trx, unique, days, mix) => {
        const pct = trx > 0 ? ((unique?.addonOrders || 0) / trx) * 100 : 0;
        return `${pct.toFixed(1)}%`;
      },
      kpi4_label: 'Avg Sewa Value',
      kpi4_icon: '🎟️',
      kpi4_formula: (gross, trx, unique, days, mix) => `Rp ${trx > 0 ? Math.round(gross / trx).toLocaleString() : 0}`,
    },
    cleaning: {
      kpi1_label: 'Order per Hari',
      kpi1_icon: '🧼',
      kpi1_formula: (gross, trx, unique, days, mix) => `${days > 0 ? Math.round(trx / days) : 0} order`,
      kpi2_label: 'Avg Order Value',
      kpi2_icon: '🧴',
      kpi2_formula: (gross, trx, unique, days, mix) => `Rp ${trx > 0 ? Math.round(gross / trx).toLocaleString() : 0}`,
      kpi3_label: 'Express Upgrade Rate',
      kpi3_icon: '⚡',
      kpi3_formula: (gross, trx, unique, days, mix) => {
        const pct = trx > 0 ? ((unique?.addonOrders || 0) / trx) * 100 : 0;
        return `${pct.toFixed(1)}%`;
      },
      kpi4_label: 'Repeat Customer Rate',
      kpi4_icon: '📅',
      kpi4_formula: (gross, trx, unique, days, mix) => `${days > 0 ? Math.round(trx / days) : 0} trx/hari`,
    },
    consulting: {
      kpi1_label: 'Effective Hourly Rate',
      kpi1_icon: '💼',
      kpi1_formula: (gross, trx, unique, days, mix) => `Rp ${trx > 0 ? Math.round(gross / trx).toLocaleString() : 0}`,
      kpi2_label: 'Sesi per Hari',
      kpi2_icon: '📚',
      kpi2_formula: (gross, trx, unique, days, mix) => `${days > 0 ? Math.round(trx / days) : 0} sesi`,
      kpi3_label: 'Follow-Up Rate',
      kpi3_icon: '📞',
      kpi3_formula: (gross, trx, unique, days, mix) => {
        const pct = trx > 0 ? ((unique?.addonOrders || 0) / trx) * 100 : 0;
        return `${pct.toFixed(1)}%`;
      },
      kpi4_label: 'Avg Engagement Value',
      kpi4_icon: '🎯',
      kpi4_formula: (gross, trx, unique, days, mix) => `Rp ${trx > 0 ? Math.round(gross / trx).toLocaleString() : 0}`,
    },
    hotel: {
      kpi1_label: 'Occupancy Rate (%)',
      kpi1_icon: '🏨',
      kpi1_formula: (gross, trx, unique, days, mix) => {
        const occ = unique?.roomOccupancy || 0;
        return `${occ.toFixed(1)}%`;
      },
      kpi2_label: 'Average Daily Rate (ADR)',
      kpi2_icon: '🛏️',
      kpi2_formula: (gross, trx, unique, days, mix) => {
        const adr = unique?.adrValue || (trx > 0 ? Math.round(gross / trx) : 0);
        return `Rp ${adr.toLocaleString()}`;
      },
      kpi3_label: 'RevPAR',
      kpi3_icon: '📈',
      kpi3_formula: (gross, trx, unique, days, mix) => {
        const revpar = unique?.revparValue || (days > 0 ? Math.round(gross / (unique?.totalRooms || 10)) : 0);
        return `Rp ${revpar.toLocaleString()}`;
      },
      kpi4_label: 'Cleaning Turnaround',
      kpi4_icon: '🧹',
      kpi4_formula: (gross, trx, unique, days, mix) => {
        return `${unique?.avgCleaningMinutes || 45} menit`;
      },
    },
    gadget: {
      kpi1_label: 'IMEI Ready Stock',
      kpi1_icon: '📱',
      kpi1_formula: (gross, trx, unique, days, mix) => {
        return `${unique?.imeiReady || 0} unit`;
      },
      kpi2_label: 'Repair Resolution Rate',
      kpi2_icon: '🔧',
      kpi2_formula: (gross, trx, unique, days, mix) => {
        return `${unique?.repairResolution || 100}%`;
      },
      kpi3_label: 'Volume Tukar Tambah',
      kpi3_icon: '♻️',
      kpi3_formula: (gross, trx, unique, days, mix) => {
        const val = unique?.tradeInVolume || 0;
        return `Rp ${val.toLocaleString()}`;
      },
      kpi4_label: 'Avg Ticket Value',
      kpi4_icon: '💰',
      kpi4_formula: (gross, trx, unique, days, mix) => {
        const val = trx > 0 ? Math.round(gross / trx) : 0;
        return `Rp ${val.toLocaleString()}`;
      },
    },
    vape: {
      kpi1_label: 'Tasting Log Match',
      kpi1_icon: '💨',
      kpi1_formula: (gross, trx, unique, days, mix) => {
        return `${unique?.tastingMatch || 92}%`;
      },
      kpi2_label: 'Volume Recoil/Hari',
      kpi2_icon: '🛠️',
      kpi2_formula: (gross, trx, unique, days, mix) => {
        return `${days > 0 ? Math.round((unique?.recoilCount || 0) / days) : 0} coil`;
      },
      kpi3_label: 'Komisi Vaporista',
      kpi3_icon: '💸',
      kpi3_formula: (gross, trx, unique, days, mix) => {
        const comm = unique?.vaporistaCommission || 0;
        return `Rp ${comm.toLocaleString()}`;
      },
      kpi4_label: 'Avg Vape Ticket Value',
      kpi4_icon: '💰',
      kpi4_formula: (gross, trx, unique, days, mix) => {
        const val = trx > 0 ? Math.round(gross / trx) : 0;
        return `Rp ${val.toLocaleString()}`;
      },
    },
    surfing: {
      kpi1_label: 'Board Utilization',
      kpi1_icon: '🏄',
      kpi1_formula: (gross, trx, unique, days, mix) => {
        const util = unique?.boardUtilization || 84.5;
        return `${util.toFixed(1)}%`;
      },
      kpi2_label: 'Sesi Instruktur/Hari',
      kpi2_icon: '🌊',
      kpi2_formula: (gross, trx, unique, days, mix) => {
        return `${days > 0 ? Math.round((unique?.coachingSessions || 0) / days) : 0} sesi`;
      },
      kpi3_label: 'Gear Attach Rate',
      kpi3_icon: '🎒',
      kpi3_formula: (gross, trx, unique, days, mix) => {
        const pct = trx > 0 ? ((unique?.gearTrx || 0) / trx) * 100 : 0;
        return `${pct.toFixed(1)}%`;
      },
      kpi4_label: 'Avg Surf Ticket Value',
      kpi4_icon: '💰',
      kpi4_formula: (gross, trx, unique, days, mix) => {
        const val = trx > 0 ? Math.round(gross / trx) : 0;
        return `Rp ${val.toLocaleString()}`;
      },
    },
    distributor: {
      kpi1_label: 'Nilai Piutang Aktif',
      kpi1_icon: '💳',
      kpi1_formula: (gross, trx, unique, days, mix) => {
        const val = unique?.arActive || 0;
        return `Rp ${val.toLocaleString()}`;
      },
      kpi2_label: 'Retur Rate (%)',
      kpi2_icon: '♻️',
      kpi2_formula: (gross, trx, unique, days, mix) => {
        const pct = unique?.returRate || 0;
        return `${pct.toFixed(1)}%`;
      },
      kpi3_label: 'Item Stok Kritis',
      kpi3_icon: '⚠️',
      kpi3_formula: (gross, trx, unique, days, mix) => {
        return `${unique?.criticalStockItems || 0} SKU`;
      },
      kpi4_label: 'Laba per Toko',
      kpi4_icon: '🏪',
      kpi4_formula: (gross, trx, unique, days, mix) => {
        const val = unique?.profitPerToko || 0;
        return `Rp ${val.toLocaleString()}`;
      },
    },
  };

  const kpiSet = KPI_MAP[businessType] || KPI_MAP['barbershop'];
  return { ...base, ...kpiSet };
};
