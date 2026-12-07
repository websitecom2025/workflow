import React from 'react';
import DesktopAdmin from '../admin/page';
import MobileUI from '../admin/components/AdminMobileUI';
import { isMobile } from '@/utils/device';

export default function AdminMobilePage({ params }: { params: { slug: string } }) {
  if (!isMobile()) {
    return <DesktopAdmin params={params} />;
  }
  return <MobileUI params={params} />;
}
