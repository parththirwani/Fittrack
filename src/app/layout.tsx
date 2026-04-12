import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppShell } from '@/components/ui/AppShell';

export const metadata: Metadata = {
  title: 'FitTrack',
  description: 'Offline fitness tracker',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'FitTrack' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#0a0a0f',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
