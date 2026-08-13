import type { Metadata } from 'next';
import '../frontend/styles/index.css';

export const metadata: Metadata = {
  title: 'Identity Access and Management Portal',
  description: 'Identity Access and Management Portal',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
