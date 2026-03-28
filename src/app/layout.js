import './globals.css';

export const metadata = {
  title: 'DocVault - Cloud Document Management System',
  description: 'Secure cloud-based document management with version control, real-time collaboration, encryption, and advanced search.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
