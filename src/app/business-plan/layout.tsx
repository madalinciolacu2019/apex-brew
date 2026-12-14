import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'APEX BREWS | Master Business Plan (Constanța & Omnichannel D2C)',
  description:
    'Comprehensive investor and operational business plan for APEX BREWS (Coffee × F1): Bd. Tomis nr. 65 Constanța turnkey venue conversion, 5-pillar revenue model, unit economics, and 36-month financial forecast.',
  openGraph: {
    title: 'APEX BREWS | Master Business Plan (EN / RO • EUR / RON)',
    description:
      'Turnkey physical venue conversion at Bd. Tomis nr. 65 Constanța + Omnichannel D2C Specialty Coffee & Motorsport Sim-Lounge Ecosystem.',
    type: 'website',
  },
};

export default function BusinessPlanLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
