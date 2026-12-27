import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Tags,
  Boxes,
  AlertTriangle,
  Users,
  FileText,
  Menu,
  X,
} from 'lucide-react';
import { fetchInventoryOverview } from '../services/inventoryService';
import AiAssistantDrawer from '../components/AiAssistantDrawer';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/categories', label: 'Categories', icon: Tags },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/low-stock', label: 'Low Stock', icon: AlertTriangle, badgeKey: 'lowStock' },
  { to: '/vendors', label: 'Vendors', icon: Users },
  { to: '/invoices', label: 'Invoices', icon: FileText },
];

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lowStockCount, setLowStockCount] = useState(0);
  const location = useLocation();

  useEffect(() => {
    let active = true;
    fetchInventoryOverview()
      .then((data) => {
        if (active) setLowStockCount(data?.summary?.lowStockCount || 0);
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const navContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 text-slate-800">
      <div className="px-5 pt-7 pb-4 flex items-center justify-between border-b border-slate-200">
        <div className="flex items-center gap-3">
          <img
            src="/stockpilot-icon.png"
            alt="Stock Pilot"
            className="w-8 h-8 rounded-lg object-contain shrink-0"
          />
          <span className="text-lg font-extrabold text-slate-900 tracking-tight">
            Stock Pilot
          </span>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden text-slate-500 hover:text-slate-700 p-1"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 pt-9 pb-3 space-y-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end, badgeKey }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            <span className="flex items-center gap-3">
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </span>
            {badgeKey === 'lowStock' && lowStockCount > 0 && (
              <span className="px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-amber-100 text-amber-800 tabular-nums">
                {lowStockCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-200">
        <p className="text-xs font-medium text-slate-700">Warehouse Operations</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#EAEFF5]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 print:hidden">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-xs h-full z-10">
            {navContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden h-14 bg-white border-b border-slate-200 text-slate-900 px-4 flex items-center justify-between sticky top-0 z-30 print:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-1.5 -ml-1.5 text-slate-600 hover:text-slate-900"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <img
              src="/stockpilot-icon.png"
              alt="Stock Pilot"
              className="w-6 h-6 rounded object-contain"
            />
            <span className="font-extrabold text-slate-900 text-base tracking-tight">
              Stock Pilot
            </span>
          </div>
          <div className="w-6" />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
      <AiAssistantDrawer />
    </div>
  );
}
