import { useState, useEffect } from 'react';
import {
  History,
  Filter,
  Calendar,
  Package,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';

function formatWaktuWIB(isoString) {
  if (!isoString) return '-';
  try {
    const date = new Date(isoString);
    return (
      new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Jakarta',
      }).format(date) + ' WIB'
    );
  } catch {
    return isoString;
  }
}

export default function StockMovementsPage() {
  const [movements, setMovements] = useState([]);
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, per_page: 20 });
  const [loading, setLoading] = useState(true);
  const [apiErrorMsg, setApiErrorMsg] = useState('');

  // Parameter filter sesuai kontrak API GET /stock-movements
  const [productId, setProductId] = useState('');
  const [jenis, setJenis] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const isInvalidDateRange = Boolean(dateFrom && dateTo && dateTo < dateFrom);

  // Muat daftar produk untuk dropdown filter
  useEffect(() => {
    let active = true;
    axiosClient
      .get('/products', { params: { per_page: 100, sort: 'nama' } })
      .then((res) => {
        if (active) {
          setProducts(res.data?.data || []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Muat riwayat mutasi stok saat filter atau halaman berubah
  useEffect(() => {
    if (isInvalidDateRange) return;

    let active = true;

    const params = {
      page,
      per_page: 20,
    };
    if (productId) params.product_id = productId;
    if (jenis) params.jenis = jenis;
    if (dateFrom) params.from = dateFrom;
    if (dateTo) params.to = dateTo;

    axiosClient
      .get('/stock-movements', { params })
      .then((res) => {
        if (active) {
          setMovements(res.data?.data || []);
          if (res.data?.meta) {
            setMeta(res.data.meta);
          }
          setApiErrorMsg('');
        }
      })
      .catch((err) => {
        if (active) {
          if (err.response?.status === 422) {
            setApiErrorMsg(err.response.data?.message || 'Parameter filter tanggal tidak valid.');
          } else {
            setApiErrorMsg('Gagal memuat riwayat mutasi stok dari peladen.');
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, productId, jenis, dateFrom, dateTo, isInvalidDateRange]);

  const handleResetFilter = () => {
    setProductId('');
    setJenis('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
    setApiErrorMsg('');
    setLoading(true);
  };

  const displayedError = isInvalidDateRange
    ? 'Tanggal akhir tidak boleh lebih awal dari tanggal awal.'
    : apiErrorMsg;

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Riwayat Mutasi Stok</h1>
          <p className="text-sm text-slate-600 mt-1">
            Catatan kronologis seluruh transaksi pencatatan stok awal dan penyesuaian fisik gudang.
          </p>
        </div>

        {(productId || jenis || dateFrom || dateTo) && (
          <button
            onClick={handleResetFilter}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-sm font-medium cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Filter</span>
          </button>
        )}
      </div>

      {/* Bilah Filter */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
            Filter Barang
          </label>
          <div className="relative">
            <Package className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <select
              value={productId}
              onChange={(e) => {
                setProductId(e.target.value);
                setPage(1);
                if (!isInvalidDateRange) setLoading(true);
              }}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]"
            >
              <option value="">Semua Barang</option>
              {products.map((prod) => (
                <option key={prod.id} value={prod.id}>
                  {prod.nama}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
            Jenis Transaksi
          </label>
          <div className="relative">
            <Filter className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <select
              value={jenis}
              onChange={(e) => {
                setJenis(e.target.value);
                setPage(1);
                if (!isInvalidDateRange) setLoading(true);
              }}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]"
            >
              <option value="">Semua Jenis</option>
              <option value="SALDO_AWAL">SALDO AWAL</option>
              <option value="PENYESUAIAN">PENYESUAIAN</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
            Dari Tanggal (WIB)
          </label>
          <div className="relative">
            <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                const nextFrom = e.target.value;
                setDateFrom(nextFrom);
                setPage(1);
                if (!(nextFrom && dateTo && dateTo < nextFrom)) {
                  setLoading(true);
                }
              }}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
            Sampai Tanggal (WIB)
          </label>
          <div className="relative">
            <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                const nextTo = e.target.value;
                setDateTo(nextTo);
                setPage(1);
                if (!(dateFrom && nextTo && nextTo < dateFrom)) {
                  setLoading(true);
                }
              }}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]"
            />
          </div>
        </div>
      </div>

      {/* Notifikasi Error */}
      {displayedError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-red-700 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{displayedError}</span>
        </div>
      )}

      {/* Tabel Riwayat Mutasi */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#008B45]" />
            <h2 className="font-semibold text-slate-800 text-sm">Log Transaksi Stok</h2>
          </div>
          <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
            Total: {meta.total ?? movements.length} Transaksi
          </span>
        </div>

        {loading && !isInvalidDateRange ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Memuat riwayat mutasi stok...
          </div>
        ) : movements.length === 0 ? (
          <div className="p-12 text-center">
            <History className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-600">
              Belum ada catatan riwayat transaksi stok yang sesuai.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="py-3.5 px-6">Waktu (WIB)</th>
                    <th className="py-3.5 px-6">Nama Barang</th>
                    <th className="py-3.5 px-6">Jenis</th>
                    <th className="py-3.5 px-6 text-right">Perubahan Stok</th>
                    <th className="py-3.5 px-6">Petugas &amp; Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {movements.map((mov) => {
                    const isPositive = (mov.jumlah ?? 0) > 0;
                    return (
                      <tr key={mov.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-6 text-xs text-slate-600 whitespace-nowrap">
                          {formatWaktuWIB(mov.created_at)}
                        </td>
                        <td className="py-3.5 px-6">
                          <p className="font-semibold text-slate-900">
                            {mov.product?.nama || '(Produk)'}
                          </p>
                          {mov.barcode && (
                            <p className="text-xs font-mono text-slate-500 mt-0.5">
                              Barcode: {mov.barcode}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-6">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              mov.jenis === 'SALDO_AWAL'
                                ? 'bg-emerald-50 text-[#008B45] border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {mov.jenis === 'SALDO_AWAL' ? 'SALDO AWAL' : mov.jenis}
                          </span>
                        </td>
                        <td className="py-3.5 px-6 text-right whitespace-nowrap">
                          <span
                            className={`font-bold ${
                              isPositive ? 'text-[#008B45]' : 'text-red-600'
                            }`}
                          >
                            {isPositive ? `+${mov.jumlah}` : mov.jumlah}{' '}
                            {mov.product?.satuan || ''}
                          </span>
                        </td>
                        <td className="py-3.5 px-6">
                          <p className="text-xs font-semibold text-slate-700">
                            {mov.created_by?.name || 'Petugas'}
                          </p>
                          {mov.catatan && (
                            <p className="text-xs text-slate-500 mt-0.5">{mov.catatan}</p>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Paginasi */}
            {meta.last_page > 1 && (
              <div className="px-6 py-3.5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                <span>
                  Halaman <strong>{meta.current_page}</strong> dari <strong>{meta.last_page}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => {
                      setLoading(true);
                      setPage((p) => Math.max(1, p - 1));
                    }}
                    className="p-1.5 rounded-lg border border-slate-300 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    disabled={page >= meta.last_page}
                    onClick={() => {
                      setLoading(true);
                      setPage((p) => Math.min(meta.last_page, p + 1));
                    }}
                    className="p-1.5 rounded-lg border border-slate-300 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}