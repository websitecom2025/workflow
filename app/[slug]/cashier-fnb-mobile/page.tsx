"use client";
import React from 'react';
import DesktopCashierFnb from '../cashier-fnb/page';
import MobileUI from '../cashier-fnb/components/CashierFnbMobileUI';
import { isMobile } from '@/utils/device';

export default function CashierFnbMobilePage({ params }: { params: { slug: string } }) {
  if (!isMobile()) {
    return <DesktopCashierFnb params={params} />;
  }
  return <MobileUI params={params} />;
}
