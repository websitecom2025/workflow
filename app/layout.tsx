import "./globals.css";

export const metadata = {
  title: 'Enterprise Studio Hub',
  description: 'The Ultimate SaaS Platform for Barbershop & Grooming',
  viewport: {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
    userScalable: false,
    viewportFit: 'cover',
  },
  themeColor: '#050505',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        {/* PWA Essentials */}
        <link rel="manifest" href="/manifest.json" />
        <meta name="application-name" content="Flowra Studio" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Flowra Studio" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="theme-color" content="#FFD700" />
        <meta name="format-detection" content="telephone=no" />
        {/* PWA Icons - Flowra Official Logo */}
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
        <link rel="icon" type="image/png" sizes="512x512" href="/icons/icon-512.png" />
        <link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png" />
        <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png" />
        <link rel="shortcut icon" href="/favicon.png" />
        {/* Service Worker Registration */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(function(reg) {
                    console.log('[PWA] Service Worker registered:', reg.scope);
                  }).catch(function(err) {
                    console.warn('[PWA] Service Worker failed:', err);
                  });
                });
              }
            `,
          }}
        />
      </head>
      <body style={{ margin: 0, backgroundColor: '#050505', color: '#ffffff', overscrollBehavior: 'none', WebkitOverflowScrolling: 'touch' }}>
        {children}
      </body>
    </html>
  )
}