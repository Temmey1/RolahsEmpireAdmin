import type { Metadata } from 'next';

import { AdminProviders } from './providers';
import './globals.css';

import { Inter } from 'next/font/google';
const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'ROLAHS EMPIRE — Admin',
  description: 'Store management panel',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark">
      <body className={inter.className}>
        <AdminProviders>{children}</AdminProviders>
      </body>
    </html>
  );
}
