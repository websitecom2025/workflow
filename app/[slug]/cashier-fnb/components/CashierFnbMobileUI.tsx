"use client";
import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { isMobile } from '@/utils/device';

interface ReceiptData {
  isReprint?: boolean;
  logoUrl?: string;
  taxInfo?: string;
  footerText?: string;
  fontFamily?: string;
  barcodeUrl?: string;
}

interface Settings {
  reprint_password?: string;
  receipt_logo?: string;
}

export default function CashierFnbMobileUI() {
  const [mobile, setMobile] = useState(false);
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);
  const [inputReprintPass, setInputReprintPass] = useState('');
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    setMobile(isMobile());
    // load settings placeholder – replace with real fetch if needed
    setSettings({ reprint_password: '123', receipt_logo: '/default-logo.png' });
  }, []);

  const handleReprintAuth = () => {
    if (!settings) return;
    if (inputReprintPass === (settings.reprint_password || '123')) {
      setReceiptData((prev) => ({ ...(prev || {}), isReprint: true }));
      setTimeout(() => {
        if (typeof window !== 'undefined') window.print();
      }, 800);
    } else {
      alert('Password reprint salah');
    }
  };

  if (!mobile) return null;

  return (
    <div className="p-4 flex flex-col gap-4 bg-background min-h-screen">
      {settings?.receipt_logo && (
        <Image src={settings.receipt_logo} alt="Logo" width={120} height={40} className="object-contain" />
      )}
      <input
        type="password"
        placeholder="Password Reprint"
        value={inputReprintPass}
        onChange={(e) => setInputReprintPass(e.target.value)}
        className="border rounded py-2 w-full text-sm font-normal transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
      />
      <button
        onClick={handleReprintAuth}
        className="w-full bg-primary text-white font-bold py-3 rounded-md hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        BUKA & CETAK STRUK
      </button>
      {receiptData && (
        <div className="print-area mt-4 border rounded border-border p-4 bg-card">
          {receiptData.isReprint && (
            <p className="text-center font-bold border-b border-border pb-2 mb-2">* REPRINT COPY *</p>
          )}
          {receiptData.logoUrl && (
            <Image src={receiptData.logoUrl} alt="Logo Struk" width={80} height={30} />
          )}
          {receiptData.taxInfo && <p>{receiptData.taxInfo}</p>}
          {receiptData.footerText && <p>{receiptData.footerText}</p>}
        </div>
      )}
    </div>
  );
}
