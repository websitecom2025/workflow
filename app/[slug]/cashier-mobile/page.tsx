"use client";
import React from 'react';
import DesktopCashier from '../cashier/page';
import MobileUI from '../cashier/components/CashierMobileUI';
import { isMobile } from '@/utils/device';

export default function CashierMobilePage({ params }: { params: { slug: string } }) {
  if (!isMobile()) {
    return <DesktopCashier params={params} />;
  }
  return <MobileUI params={params} />;
}
