import React from 'react';
import DesktopFinance from '../finance/page';
import MobileUI from '../finance/components/FinanceMobileUI';
import { isMobile } from '@/utils/device';

export default function FinanceMobilePage({ params }: { params: { slug: string } }) {
  if (!isMobile()) {
    return <DesktopFinance params={params} />;
  }
  return <MobileUI params={params} />;
}
