import { NavLink } from 'react-router-dom';
import { Logo } from './Logo.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { ROLES, STAFF_ROLES } from '../utils/constants.js';

const Icon = ({ d }) => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', roles: STAFF_ROLES, icon: 'M3 13h8V3H3v10Zm10 8h8V11h-8v10ZM3 21h8v-6H3v6Zm10-12h8V3h-8v6Z' },
  { to: '/medicines', label: 'Medicines', roles: STAFF_ROLES, icon: 'M4 12a5 5 0 0 1 5-5h6a5 5 0 0 1 0 10H9a5 5 0 0 1-5-5Zm8-5v10' },
  { to: '/inventory', label: 'Inventory', roles: STAFF_ROLES, icon: 'M3 7l9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4' },
  { to: '/suppliers', label: 'Suppliers', roles: STAFF_ROLES, icon: 'M3 17V9l5-4 5 4v8M13 17v-5h8v5M3 17h18' },
  { to: '/categories', label: 'Categories', roles: STAFF_ROLES, icon: 'M4 5h7v7H4V5Zm9 0h7v7h-7V5ZM4 14h7v5H4v-5Zm9 0h7v5h-7v-5Z' },
  { to: '/orders', label: 'Orders', roles: [...STAFF_ROLES, ROLES.CUSTOMER], icon: 'M6 6h15l-1.5 9h-12L6 6Zm0 0-.8-3H2m7 18a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z' },
  { to: '/reports', label: 'Reports', roles: STAFF_ROLES, icon: 'M5 21V8m7 13V3m7 18v-9' },
  { to: '/shop', label: 'Shop', roles: [ROLES.CUSTOMER], icon: 'M4 7h16l-1 12H5L4 7Zm4 0V5a4 4 0 0 1 8 0v2' },
];

export function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth();
  const items = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  return (
    <>
      {/* Backdrop, mobile only */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-slate-200 bg-white
          transition-transform duration-200 lg:translate-x-0
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex h-16 items-center border-b border-slate-100 px-5">
          <Logo />
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <Icon d={item.icon} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-100 p-3">
          <div className="rounded-lg bg-slate-50 px-3 py-2.5">
            <p className="truncate text-sm font-medium text-slate-900">{user.name}</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {user.role.charAt(0) + user.role.slice(1).toLowerCase()}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
