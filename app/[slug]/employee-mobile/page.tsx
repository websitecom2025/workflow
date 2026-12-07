import React from 'react';
import DesktopKapster from '../kapster/page';
import MobileUI from '../kapster/components/EmployeeMobileUI';
import { isMobile } from '@/utils/device';

export default function EmployeeMobilePage({ params }: { params: { slug: string } }) {
  if (!isMobile()) {
    return <DesktopKapster params={params} />;
  }
  return <MobileUI params={params} />;
}
