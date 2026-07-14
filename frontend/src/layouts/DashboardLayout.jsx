import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar.jsx';
import { Navbar } from '../components/Navbar.jsx';

const TITLES = {
  '/dashboard': 'Dashboard',
  '/medicines': 'Medicines',
  '/inventory': 'Inventory',
  '/suppliers': 'Suppliers',
  '/categories': 'Categories',
  '/orders': 'Orders',
  '/reports': 'Reports',
  '/shop': 'Shop',
  '/cart': 'Your cart',
};

const titleFor = (pathname) => {
  const match = Object.keys(TITLES).find((path) => pathname.startsWith(path));
  return match ? TITLES[match] : 'MediStock';
};

export function DashboardLayout() {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:pl-60">
        <Navbar title={titleFor(pathname)} onMenuClick={() => setSidebarOpen(true)} />
        <main className="mx-auto max-w-7xl p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
