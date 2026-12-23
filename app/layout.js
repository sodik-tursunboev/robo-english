import { Unbounded, Manrope } from 'next/font/google';
import './globals.css';
import ErrorBoundary from '@/components/ErrorBoundary';
import VoiceInit from '@/components/VoiceInit';

// Both families ship Cyrillic (the UI is Russian). Unbounded for headings
// and numbers, Manrope for everything you actually read.
const displayFont = Unbounded({ subsets: ['latin', 'cyrillic'], weight: ['500', '600', '700'], variable: '--font-display' });
const bodyFont = Manrope({ subsets: ['latin', 'cyrillic'], weight: ['400', '500', '600', '700', '800'], variable: '--font-body' });

export const metadata = {
  title: 'Robo English · английский с роботом',
  description: 'Английский с нуля до B2',
};

export const viewport = { themeColor: '#F2F2EE' };

export default function RootLayout({ children }) {
  return (
    <html lang="ru" className={`${displayFont.variable} ${bodyFont.variable}`}>
      <body className="font-body min-h-screen antialiased">
        <VoiceInit />
        <ErrorBoundary>{children}</ErrorBoundary>
      </body>
    </html>
  );
}
