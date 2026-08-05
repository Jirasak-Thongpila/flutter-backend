export const metadata = {
  title: 'Daily Accounting API & System Logs',
  description: 'REST API Server and System Audit Logs Dashboard',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, backgroundColor: '#0d1117' }}>
        {children}
      </body>
    </html>
  );
}
