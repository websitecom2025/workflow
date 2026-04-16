export const metadata = {
  title: 'Enterprise Studio Hub',
  description: 'The Ultimate SaaS Platform',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, backgroundColor: '#050505', color: '#ffffff' }}>
        {children}
      </body>
    </html>
  )
}