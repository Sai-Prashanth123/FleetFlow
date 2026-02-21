import './globals.css';
import { AuthProvider } from '@/context/AuthContext';

export const metadata = {
  title: 'FleetFlow — Fleet & Logistics Management',
  description: 'Centralized, rule-based digital hub for fleet lifecycle management, driver safety monitoring, and financial performance tracking.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
