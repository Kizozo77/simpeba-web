import { useState, useEffect, useCallback } from 'react';
import { Tags, Plus, Search, AlertCircle, CheckCircle2, FolderOpen } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { isAdmin } from '../utils/roleHelper';

function extractCategoryList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.categories)) return payload.data.categories;
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  if (Array.isArray(payload?.categories)) return payload.categories;
  return [];
}

function getCategoryName(cat) {
  return cat?.nama || cat?.name || cat?.nama_kategori || '(Tanpa Nama)';
}

export default function CategoriesPage() {
  const user = JSON.parse(localStorage.getItem('simpeba_user') || '{}');
  const adminRole = isAdmin(user);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // State form tambah kategori (khusus ADMIN)
  const [newName, setNewName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadCategories = useCallback(async () => {
    try {
      const response = await axiosClient.get('/categories');
      setCategories(extractCategoryList(response.data));
      setErrorMsg('');
    } catch {
      setErrorMsg('Gagal memuat daftar kategori dari server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    axiosClient
      .get('/categories')
      .then((response) => {
        if (active) {
          setCategories(extractCategoryList(response.data));
          setErrorMsg('');
        }
      })
      .catch(() => {
        if (active) {
          setErrorMsg('Gagal memuat daftar kategori dari server.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;

    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const response = await axiosClient.post('/categories', {
        nama: newName.trim(),
      });

      const createdData = response.data?.data || response.data;
      const createdName =
        createdData?.nama ||
        createdData?.name ||
        createdData?.nama_kategori ||
        newName.trim();

      setSuccessMsg(`Kategori "${createdName}" berhasil ditambahkan.`);
      setNewName('');
      setLoading(true);
      await loadCategories();
    } catch (err) {
      if (err.response?.status === 422) {
        const validationErrors =
          err.response.data?.errors?.nama || err.response.data?.errors?.name;
        setErrorMsg(
          validationErrors?.[0] ||
            err.response.data?.message ||
            'Nama kategori tidak valid atau sudah terdaftar.'
        );
      } else if (err.response?.status === 403) {
        setErrorMsg('Anda tidak memiliki wewenang untuk menambah kategori.');
      } else {
        setErrorMsg('Terjadi kesalahan saat menyimpan kategori baru.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const safeCategories = Array.isArray(categories) ? categories : [];
  const filteredCategories = safeCategories.filter((cat) =>
    getCategoryName(cat).toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kategori Barang</h1>
          <p className="text-sm text-slate-600 mt-1">
            Daftar pengelompokan jenis barang inventaris yang tersedia di gudang.
          </p>
        </div>

        {/* Kolom Pencarian */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari nama kategori..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#008B45] focus:border-transparent"
          />
        </div>
      </div>

      {/* Notifikasi Global */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-red-700 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-emerald-800 text-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#008B45]" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className={`grid grid-cols-1 ${adminRole ? 'lg:grid-cols-3' : ''} gap-6`}>
        {/* Form Tambah Kategori (Khusus ADMIN) */}
        {adminRole && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm h-fit">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="p-2 rounded-lg bg-[#008B45]/10 text-[#008B45]">
                <Plus className="w-5 h-5" />
              </div>
              <h2 className="font-bold text-slate-900">Tambah Kategori Baru</h2>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Nama Kategori
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Contoh: Alat Tulis Kantor"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#008B45] focus:border-transparent"
                />
                <p className="text-xs text-slate-400 mt-1">
                  Maksimal 100 karakter dan tidak boleh sama dengan kategori yang sudah ada.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting || !newName.trim()}
                className="w-full bg-[#008B45] hover:bg-[#007339] disabled:bg-slate-300 text-white font-semibold py-2.5 rounded-lg text-sm transition-colors cursor-pointer"
              >
                {submitting ? 'Menyimpan...' : 'Simpan Kategori'}
              </button>
            </form>
          </div>
        )}

        {/* Tabel Daftar Kategori */}
        <div
          className={`${
            adminRole ? 'lg:col-span-2' : ''
          } bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden`}
        >
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tags className="w-4 h-4 text-[#008B45]" />
              <h2 className="font-semibold text-slate-800 text-sm">
                Daftar Kategori Terdaftar
              </h2>
            </div>
            <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
              Total: {filteredCategories.length} Kategori
            </span>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Memuat data kategori...
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="p-10 text-center">
              <FolderOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-600">
                {searchTerm
                  ? 'Tidak ada kategori yang sesuai dengan pencarian.'
                  : 'Belum ada data kategori barang.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="py-3.5 px-6 w-16">No</th>
                    <th className="py-3.5 px-6">Nama Kategori</th>
                    <th className="py-3.5 px-6 text-right">Jumlah Barang</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredCategories.map((cat, index) => (
                    <tr key={cat.id || index} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-6 text-slate-500">{index + 1}</td>
                      <td className="py-3.5 px-6 font-medium text-slate-900">
                        {getCategoryName(cat)}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                          {cat.products_count ?? cat.jumlah_barang ?? 0} Item
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}