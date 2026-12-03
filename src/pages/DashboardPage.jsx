import { Link } from 'react-router-dom';
import { Package, Tags, ScanBarcode, History, Printer, ShieldCheck, UserCheck } from 'lucide-react';
import { isAdmin, ROLE_LABELS } from '../utils/roleHelper';

export default function DashboardPage() {
  const user = JSON.parse(localStorage.getItem('simpeba_user') || '{}');
  const adminRole = isAdmin(user);

  const quickActions = [
    {
      title: 'Katalog & Master Barang',
      desc: 'Lihat daftar inventaris gudang, jumlah stok terkini, pendaftaran barang baru, dan pengelolaan barcode.',
      path: '/products',
      icon: Package,
      color: 'bg-emerald-50 text-emerald-700',
    },
    {
      title: 'Kategori Barang',
      desc: adminRole
        ? 'Kelola pengelompokan kategori inventaris gudang dan penambahan kategori baru.'
        : 'Lihat daftar pengelompokan kategori barang yang tersedia di gudang.',
      path: '/categories',
      icon: Tags,
      color: 'bg-blue-50 text-blue-700',
    },
    {
      title: 'Input & Scan Stok Barang',
      desc: adminRole
        ? 'Pencatatan stok awal barang maupun penyesuaian koreksi stok fisik gudang.'
        : 'Pindai atau cari kode barcode untuk mencatat stok awal barang gudang.',
      path: '/stock-input',
      icon: ScanBarcode,
      color: 'bg-amber-50 text-amber-700',
    },
    {
      title: 'Riwayat Mutasi Stok',
      desc: 'Pantau seluruh catatan keluar-masuk dan pembaruan stok berdasarkan barang, tanggal, dan petugas.',
      path: '/stock-movements',
      icon: History,
      color: 'bg-purple-50 text-purple-700',
    },
    {
      title: 'Cetak Label Barcode A4',
      desc: 'Unduh dokumen PDF label barcode siap cetak pada kertas ukuran A4.',
      path: '/labels',
      icon: Printer,
      color: 'bg-slate-100 text-slate-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Banner Selamat Datang & Status Role */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full mb-2">
            {adminRole ? <ShieldCheck className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
            {ROLE_LABELS[user.role] || user.role}
          </span>
          <h1 className="text-2xl font-bold text-slate-900">
            Selamat Datang, {user.name || 'Petugas Gudang'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Portal Pengelolaan Inventaris dan Distribusi Barang — Biro Umum dan Keuangan.
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-xs text-slate-600">
          <p className="font-semibold text-slate-800 mb-1">Wewenang Akses:</p>
          {adminRole ? (
            <ul className="list-disc list-inside space-y-0.5 text-emerald-700">
              <li>Kelola Kategori, Ubah Data Barang &amp; Hapus Barcode</li>
              <li>Pencatatan Stok Awal &amp; Koreksi Penyesuaian Stok</li>
            </ul>
          ) : (
            <ul className="list-disc list-inside space-y-0.5 text-amber-700">
              <li>Pendaftaran Barang Baru &amp; Pemetaan Barcode</li>
              <li>Pencatatan Stok Awal &amp; Cetak Label Barcode</li>
            </ul>
          )}
        </div>
      </div>

      {/* Menu Cepat */}
      <div>
        <h2 className="text-base font-semibold text-slate-800 mb-3">Menu Utama Pengolahan Data</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className="bg-white rounded-xl border border-slate-200 p-5 hover:border-[#065F46] hover:shadow-md transition-all group"
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-4 ${item.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-slate-900 group-hover:text-[#065F46] transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  {item.desc}
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}