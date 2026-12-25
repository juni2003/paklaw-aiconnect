// The root layout, a server component. It needs no 'use client': the chat's client component is rendered by the page.

import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'PakLaw — Ask the Constitution',
  description: 'Ask the Constitution of Pakistan 1973, grounded in verbatim articles, answered on your own AI account through TensorPass AI Connect.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
