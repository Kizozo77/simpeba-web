import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Tags,
  ScanBarcode,
  History,
  Printer,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { isAdmin, ROLE_LABELS } from '../utils/roleHelper';
import logoUnimal from '../assets/logo-unimal.png';

export default function MainLayout({ children }) {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const user = JSON.parse(localStorage.getItem('simpeba_user') || '{}');
  const adminRole = isAdmin(user);

  const navItems = [
    { name: 'Ringkasan', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Katalog Barang', path: '/products', icon: Package },
    { name: 'Kategori Barang', path: '/categories', icon: Tags },
    { name: 'Input & Scan Stok', path: '/stock-input', icon: ScanBarcode },
    { name: 'Riwayat Stok', path: '/stock-movements', icon: History },
    { name: 'Cetak Label A4', path: '/labels', icon: Printer },
  ];

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await axiosClient.post('/auth/logout');
    } catch {
      // Tetap hapus sesi lokal
    } finally {
      localStorage.removeItem('simpeba_token');
      localStorage.removeItem('simpeba_user');
      setLoggingOut(false);
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-100">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/40 z-20 lg:hidden"
        />
      )}

      {/* Sidebar Kiri Terkunci Setinggi Layar (Sticky h-screen) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-30 h-screen bg-[#008B45] text-white flex flex-col shrink-0 transition-all duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${isCollapsed ? 'lg:w-20' : 'w-64'}`}
      >
        {/* Logo Unimal & Judul SIMPeBa */}
        <div
          className={`h-16 shrink-0 flex items-center border-b border-white/15 ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-5'
          }`}
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <img
              src={logoUnimal}
              alt="Logo Unimal"
              className="w-9 h-9 object-contain shrink-0 drop-shadow-sm"
            />
            {!isCollapsed && (
              <div className="whitespace-nowrap">
                <span className="font-bold text-lg tracking-wide block leading-none text-white">
                  SIMPeBa
                </span>
                <span className="text-[11px] text-emerald-100 block mt-0.5">
                  Universitas Malikussaleh
                </span>
              </div>
            )}
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-emerald-100 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigasi Menu */}
        <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                title={isCollapsed ? item.name : undefined}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center rounded-lg text-sm transition-colors ${
                    isCollapsed ? 'justify-center p-3' : 'gap-3 px-3.5 py-2.5'
                  } ${
                    isActive
                      ? 'bg-white text-[#008B45] shadow-sm font-bold'
                      : 'text-white/95 font-medium hover:bg-[#007339] hover:text-white'
                  }`
                }
              >
                <Icon className="w-5 h-5 shrink-0" />
                {!isCollapsed && <span className="whitespace-nowrap">{item.name}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Tombol Logout Selalu Terlihat di Bawah Sidebar */}
        <div className="p-3 shrink-0 border-t border-white/15">
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            title={isCollapsed ? 'Keluar Akun' : undefined}
            className={`w-full flex items-center justify-center rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer shadow-sm ${
              isCollapsed ? 'p-3' : 'gap-2 px-4 py-2.5'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isCollapsed && (
              <span className="whitespace-nowrap">
                {loggingOut ? 'Keluar...' : 'Keluar Akun'}
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Area Konten Utama */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              title={isCollapsed ? 'Buka Sidebar' : 'Tutup Sidebar'}
              className="hidden lg:flex p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#008B45] transition-colors cursor-pointer"
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-5 h-5" />
              ) : (
                <PanelLeftClose className="w-5 h-5" />
              )}
            </button>

            <h2 className="text-sm font-semibold text-slate-700 hidden sm:block">
              Sistem Informasi Manajemen Pengadaan dan Barang Gudang
            </h2>
          </div>

          {/* Nama Pengguna & Lencana Role */}
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-slate-800">
              {user.name || 'Pengguna'}
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                adminRole
                  ? 'bg-[#008B45]/15 text-[#008B45] border border-[#008B45]/30'
                  : 'bg-amber-100 text-amber-800 border border-amber-200'
              }`}
            >
              {ROLE_LABELS[user.role] || user.role}
            </span>
          </div>
        </header>

        {/* Isi Halaman */}
        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}