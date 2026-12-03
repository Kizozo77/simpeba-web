import { useState, useEffect, useCallback } from 'react';
import {
  Package,
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  Barcode,
  AlertCircle,
  CheckCircle2,
  X,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Pencil,
  Trash2,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { isAdmin } from '../utils/roleHelper';

function generateUUID() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const SATUAN_OPTIONS = [
  'pcs',
  'rim',
  'box',
  'pak',
  'unit',
  'botol',
  'jerigen',
  'liter',
  'kg',
  'roll',
  'set',
];

export default function ProductsPage() {
  const user = JSON.parse(localStorage.getItem('simpeba_user') || '{}');
  const adminRole = isAdmin(user);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, per_page: 20 });
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [sortBy, setSortBy] = useState('nama');
  const [page, setPage] = useState(1);

  // Modal Tambah Produk
  const [showAddModal, setShowAddModal] = useState(false);
  const [clientUuid, setClientUuid] = useState(() => generateUUID());
  const [formData, setFormData] = useState({
    nama: '',
    category_id: '',
    satuan: 'pcs',
    merek: '',
    spesifikasi: '',
    barcode: '',
    isi_per_scan: 1,
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [conflictProduct, setConflictProduct] = useState(null);

  // Modal Edit Produk & Kelola Barcode
  const [editingProduct, setEditingProduct] = useState(null);
  const [editForm, setEditForm] = useState({
    nama: '',
    category_id: '',
    satuan: 'pcs',
    merek: '',
    spesifikasi: '',
  });
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState('');

  // Tambah Barcode Kemasan di Modal Edit
  const [newBarcodeCode, setNewBarcodeCode] = useState('');
  const [newBarcodeIsi, setNewBarcodeIsi] = useState(1);
  const [barcodeSubmitting, setBarcodeSubmitting] = useState(false);

  const [globalError, setGlobalError] = useState('');
  const [globalSuccess, setGlobalSuccess] = useState('');
  const [eanWarning, setEanWarning] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    let active = true;
    axiosClient
      .get('/categories')
      .then((res) => {
        if (active) {
          const list = Array.isArray(res.data?.data) ? res.data.data : [];
          setCategories(list);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const reloadProducts = useCallback(async () => {
    try {
      const params = {
        page,
        per_page: 15,
        sort: sortBy,
      };
      if (debouncedQuery.trim()) params.q = debouncedQuery.trim();
      if (selectedCategory) params.category_id = selectedCategory;

      const response = await axiosClient.get('/products', { params });
      setProducts(response.data?.data || []);
      if (response.data?.meta) {
        setMeta(response.data.meta);
      }
      setGlobalError('');
    } catch {
      setGlobalError('Gagal memuat daftar barang dari peladen.');
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, debouncedQuery, selectedCategory]);

  useEffect(() => {
    let active = true;

    const params = {
      page,
      per_page: 15,
      sort: sortBy,
    };
    if (debouncedQuery.trim()) params.q = debouncedQuery.trim();
    if (selectedCategory) params.category_id = selectedCategory;

    axiosClient
      .get('/products', { params })
      .then((response) => {
        if (active) {
          setProducts(response.data?.data || []);
          if (response.data?.meta) {
            setMeta(response.data.meta);
          }
          setGlobalError('');
        }
      })
      .catch(() => {
        if (active) {
          setGlobalError('Gagal memuat daftar barang dari peladen.');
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
  }, [page, sortBy, debouncedQuery, selectedCategory]);

  const openAddModal = () => {
    setClientUuid(generateUUID());
    setFormData({
      nama: '',
      category_id: '',
      satuan: 'pcs',
      merek: '',
      spesifikasi: '',
      barcode: '',
      isi_per_scan: 1,
    });
    setFormError('');
    setConflictProduct(null);
    setShowAddModal(true);
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    setConflictProduct(null);
    setEanWarning('');

    try {
      const payload = {
        client_uuid: clientUuid,
        nama: formData.nama.trim(),
        satuan: formData.satuan.trim().toLowerCase(),
      };

      if (formData.category_id) payload.category_id = Number(formData.category_id);
      if (formData.merek.trim()) payload.merek = formData.merek.trim();
      if (formData.spesifikasi.trim()) payload.spesifikasi = formData.spesifikasi.trim();
      if (formData.barcode.trim()) {
        payload.barcode = formData.barcode.trim();
        payload.isi_per_scan = Number(formData.isi_per_scan) || 1;
      }

      const response = await axiosClient.post('/products', payload);
      const created = response.data?.data;
      const warnings = response.data?.warnings;

      const internalBarcode = created?.barcodes?.find((b) => b.tipe === 'INTERNAL');
      const internalCode = internalBarcode?.barcode || internalBarcode?.kode;

      setGlobalSuccess(
        internalCode
          ? `Barang "${created.nama}" berhasil ditambahkan dengan kode barcode internal: ${internalCode}.`
          : `Barang "${created.nama}" berhasil ditambahkan ke katalog.`
      );

      if (Array.isArray(warnings) && warnings.length > 0) {
        setEanWarning(warnings.join(' '));
      }

      setShowAddModal(false);
      setLoading(true);
      await reloadProducts();
    } catch (err) {
      if (err.response?.status === 409) {
        setFormError('Kode barcode sudah terdaftar pada barang lain:');
        setConflictProduct(err.response.data?.data || null);
      } else if (err.response?.status === 422) {
        const errors = err.response.data?.errors || {};
        const firstField = Object.keys(errors)[0];
        setFormError(
          (firstField && errors[firstField]?.[0]) ||
            err.response.data?.message ||
            'Data barang tidak valid. Periksa kembali isian formulir.'
        );
      } else {
        setFormError('Terjadi gangguan saat menyimpan data barang baru.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Buka Modal Edit Produk
  const openEditModal = (product) => {
    setEditingProduct(product);
    setEditForm({
      nama: product.nama || '',
      category_id: product.category?.id ? String(product.category.id) : '',
      satuan: product.satuan || 'pcs',
      merek: product.merek || '',
      spesifikasi: product.spesifikasi || '',
    });
    setEditError('');
    setEditSuccess('');
    setNewBarcodeCode('');
    setNewBarcodeIsi(1);
  };

  // Simpan Perubahan Produk (PATCH /products/{id})
  const handleUpdateProduct = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;

    setEditSubmitting(true);
    setEditError('');
    setEditSuccess('');

    try {
      const payload = {
        nama: editForm.nama.trim(),
        category_id: editForm.category_id ? Number(editForm.category_id) : null,
        satuan: editForm.satuan.trim().toLowerCase(),
        merek: editForm.merek.trim() || null,
        spesifikasi: editForm.spesifikasi.trim() || null,
      };

      const response = await axiosClient.patch(`/products/${editingProduct.id}`, payload);
      const updated = response.data?.data;

      if (updated) {
        setEditingProduct(updated);
      }
      setEditSuccess('Perubahan data barang berhasil disimpan.');
      setGlobalSuccess(`Data barang "${editForm.nama.trim()}" berhasil diperbarui.`);
      setLoading(true);
      await reloadProducts();
    } catch (err) {
      if (err.response?.status === 403) {
        setEditError('Hanya Administrator Gudang yang dapat mengubah data barang.');
      } else if (err.response?.status === 422) {
        const errors = err.response.data?.errors || {};
        const firstField = Object.keys(errors)[0];
        setEditError(
          (firstField && errors[firstField]?.[0]) ||
            err.response.data?.message ||
            'Gagal memperbarui data barang.'
        );
      } else {
        setEditError('Terjadi gangguan saat memperbarui data barang.');
      }
    } finally {
      setEditSubmitting(false);
    }
  };

  // Tambah Barcode Kemasan ke Produk (POST /products/{id}/barcodes)
  const handleAddBarcodeToProduct = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;

    setBarcodeSubmitting(true);
    setEditError('');
    setEditSuccess('');

    try {
      const payload = {
        isi_per_scan: Number(newBarcodeIsi) || 1,
      };
      if (newBarcodeCode.trim()) {
        payload.barcode = newBarcodeCode.trim();
      }

      await axiosClient.post(`/products/${editingProduct.id}/barcodes`, payload);

      // Muat ulang detail produk untuk menyegarkan daftar barcode
      const detailRes = await axiosClient.get(`/products/${editingProduct.id}`);
      if (detailRes.data?.data) {
        setEditingProduct(detailRes.data.data);
      }
      setNewBarcodeCode('');
      setNewBarcodeIsi(1);
      setEditSuccess('Kode barcode baru berhasil ditambahkan ke barang ini.');
      setLoading(true);
      await reloadProducts();
    } catch (err) {
      if (err.response?.status === 409) {
        setEditError('Kode barcode tersebut sudah terdaftar pada barang lain.');
      } else if (err.response?.status === 422) {
        const errors = err.response.data?.errors || {};
        const firstField = Object.keys(errors)[0];
        setEditError(
          (firstField && errors[firstField]?.[0]) ||
            err.response.data?.message ||
            'Format barcode tidak valid.'
        );
      } else {
        setEditError('Gagal menambahkan barcode baru.');
      }
    } finally {
      setBarcodeSubmitting(false);
    }
  };

  // Hapus Barcode dari Produk (DELETE /barcodes/{id})
  const handleDeleteBarcode = async (barcodeId) => {
    if (!editingProduct || !barcodeId) return;

    setEditError('');
    setEditSuccess('');

    try {
      await axiosClient.delete(`/barcodes/${barcodeId}`);
      const detailRes = await axiosClient.get(`/products/${editingProduct.id}`);
      if (detailRes.data?.data) {
        setEditingProduct(detailRes.data.data);
      }
      setEditSuccess('Barcode berhasil dihapus dari barang.');
      setLoading(true);
      await reloadProducts();
    } catch (err) {
      if (err.response?.status === 422) {
        setEditError(
          err.response.data?.message ||
            'Barcode terakhir tidak dapat dihapus (setiap barang wajib memiliki minimal 1 barcode).'
        );
      } else {
        setEditError('Gagal menghapus barcode.');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Katalog &amp; Master Barang</h1>
          <p className="text-sm text-slate-600 mt-1">
            Daftar seluruh inventaris barang gudang beserta stok terkini dan kode barcode.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 bg-[#008B45] hover:bg-[#007339] text-white font-semibold px-4 py-2.5 rounded-xl text-sm shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Barang Baru</span>
        </button>
      </div>

      {/* Notifikasi */}
      {globalError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-red-700 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{globalError}</span>
        </div>
      )}

      {globalSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-emerald-800 text-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#008B45]" />
          <span>{globalSuccess}</span>
        </div>
      )}

      {eanWarning && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-amber-800 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
          <span>{eanWarning}</span>
        </div>
      )}

      {/* Bilah Pencarian, Filter Kategori, dan Urutan */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setLoading(true);
            }}
            placeholder="Cari nama barang, merek, atau scan barcode..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]"
          />
        </div>

        <div className="md:col-span-3 relative">
          <Filter className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setPage(1);
              setLoading(true);
            }}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]"
          >
            <option value="">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.nama}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3 relative">
          <ArrowUpDown className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
              setLoading(true);
            }}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]"
          >
            <option value="nama">Nama (A – Z)</option>
            <option value="-nama">Nama (Z – A)</option>
            <option value="-stok">Stok Terbanyak</option>
            <option value="stok">Stok Tersedikit</option>
            <option value="-created_at">Terbaru Ditambahkan</option>
          </select>
        </div>
      </div>

      {/* Tabel Katalog Barang */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-[#008B45]" />
            <h2 className="font-semibold text-slate-800 text-sm">Daftar Inventaris Barang</h2>
          </div>
          <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
            Total: {meta.total ?? products.length} Barang
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">Memuat data katalog barang...</div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center">
            <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-600">
              {debouncedQuery || selectedCategory
                ? 'Tidak ada barang yang cocok dengan kriteria pencarian.'
                : 'Belum ada data barang yang terdaftar di gudang.'}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="py-3.5 px-6">Nama Barang &amp; Merek</th>
                    <th className="py-3.5 px-6">Kategori</th>
                    <th className="py-3.5 px-6">Kode Barcode</th>
                    <th className="py-3.5 px-6 text-right">Stok Saat Ini</th>
                    {adminRole && <th className="py-3.5 px-6 text-center w-24">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {products.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-6">
                        <p className="font-semibold text-slate-900">{item.nama}</p>
                        {item.merek && (
                          <p className="text-xs text-slate-500 mt-0.5">Merek: {item.merek}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-6">
                        {item.category ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                            {item.category.nama}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Tanpa Kategori</span>
                        )}
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="flex flex-wrap gap-1.5">
                          {Array.isArray(item.barcodes) && item.barcodes.length > 0 ? (
                            item.barcodes.map((bc, idx) => {
                              const codeText = bc.barcode || bc.kode || '-';
                              return (
                                <span
                                  key={bc.id || codeText || idx}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-mono ${
                                    bc.tipe === 'INTERNAL'
                                      ? 'bg-emerald-50 text-[#008B45] border border-emerald-200'
                                      : 'bg-slate-100 text-slate-700 border border-slate-200'
                                  }`}
                                >
                                  <Barcode className="w-3.5 h-3.5 shrink-0" />
                                  <span>{codeText}</span>
                                  {bc.isi_per_scan > 1 && <span>(×{bc.isi_per_scan})</span>}
                                </span>
                              );
                            })
                          ) : (
                            <span className="text-xs text-slate-400">-</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                            item.stok > 0
                              ? 'bg-emerald-50 text-[#008B45]'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {item.stok ?? 0} {item.satuan}
                        </span>
                      </td>
                      {adminRole && (
                        <td className="py-3.5 px-6 text-center">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            title="Edit Barang & Barcode"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-[#008B45] hover:text-white transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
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

      {/* Modal Tambah Barang Baru */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900">Tambah Barang Baru</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs space-y-1">
                  <p className="font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {formError}
                  </p>
                  {conflictProduct && (
                    <p className="pl-5 text-red-800">
                      Produk terdaftar: <strong>{conflictProduct.nama}</strong> (Stok:{' '}
                      {conflictProduct.stok} {conflictProduct.satuan})
                    </p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Barang <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={200}
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  placeholder="Contoh: Kertas HVS A4 80gr Sinar Dunia"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kategori Barang
                  </label>
                  <select
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                  >
                    <option value="">-- Pilih Kategori --</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Satuan Dasar Stok <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={formData.satuan}
                    onChange={(e) => setFormData({ ...formData, satuan: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                  >
                    {SATUAN_OPTIONS.map((sat) => (
                      <option key={sat} value={sat}>
                        {sat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Merek (Opsional)
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={formData.merek}
                    onChange={(e) => setFormData({ ...formData, merek: e.target.value })}
                    placeholder="Contoh: Sinar Dunia / Epson"
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Isi per Scan Kemasan
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    disabled={!formData.barcode.trim()}
                    value={formData.isi_per_scan}
                    onChange={(e) => setFormData({ ...formData, isi_per_scan: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode Barcode Pabrik (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={64}
                  value={formData.barcode}
                  onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                  placeholder="Scan barcode atau kosongkan untuk kode internal otomatis"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Jika dikosongkan, sistem otomatis menerbitkan kode barcode internal (UNM-xxxxxx).
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Spesifikasi / Keterangan (Opsional)
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={formData.spesifikasi}
                  onChange={(e) => setFormData({ ...formData, spesifikasi: e.target.value })}
                  placeholder="Keterangan tambahan ukuran, warna, atau tipe barang..."
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-lg bg-[#008B45] hover:bg-[#007339] disabled:bg-slate-400 text-white text-sm font-semibold cursor-pointer"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Barang'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Produk & Kelola Multi-Barcode (Khusus ADMIN) */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-900">Edit Data Barang &amp; Barcode</h3>
                <p className="text-xs text-slate-500 mt-0.5">ID Barang: #{editingProduct.id}</p>
              </div>
              <button
                onClick={() => setEditingProduct(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
              {editError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-red-700 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{editError}</span>
                </div>
              )}

              {editSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2 text-emerald-800 text-xs">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#008B45]" />
                  <span>{editSuccess}</span>
                </div>
              )}

              {/* Form Ubah Informasi Barang */}
              <form onSubmit={handleUpdateProduct} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Barang <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={200}
                    value={editForm.nama}
                    onChange={(e) => setEditForm({ ...editForm, nama: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Kategori Barang
                    </label>
                    <select
                      value={editForm.category_id}
                      onChange={(e) => setEditForm({ ...editForm, category_id: e.target.value })}
                      className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                    >
                      <option value="">-- Tanpa Kategori --</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.nama}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Satuan Dasar Stok
                    </label>
                    <select
                      required
                      value={editForm.satuan}
                      onChange={(e) => setEditForm({ ...editForm, satuan: e.target.value })}
                      className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                    >
                      {SATUAN_OPTIONS.map((sat) => (
                        <option key={sat} value={sat}>
                          {sat}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Satuan tidak bisa diubah jika barang sudah memiliki riwayat stok.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Merek</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={editForm.merek}
                    onChange={(e) => setEditForm({ ...editForm, merek: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Spesifikasi / Keterangan
                  </label>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={editForm.spesifikasi}
                    onChange={(e) => setEditForm({ ...editForm, spesifikasi: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={editSubmitting}
                    className="px-5 py-2 rounded-lg bg-[#008B45] hover:bg-[#007339] disabled:bg-slate-400 text-white text-sm font-semibold cursor-pointer"
                  >
                    {editSubmitting ? 'Menyimpan...' : 'Simpan Perubahan Data'}
                  </button>
                </div>
              </form>

              {/* Bagian Kelola Multi-Barcode */}
              <div className="pt-5 border-t border-slate-200 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Daftar Barcode Terhubung ({editingProduct.barcodes?.length || 0})
                </h4>

                <div className="space-y-2">
                  {Array.isArray(editingProduct.barcodes) &&
                    editingProduct.barcodes.map((bc, idx) => {
                      const codeText = bc.barcode || bc.kode || '-';
                      return (
                        <div
                          key={bc.id || codeText || idx}
                          className="flex items-center justify-between px-3.5 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                        >
                          <div className="flex items-center gap-2 font-mono">
                            <Barcode className="w-4 h-4 text-[#008B45]" />
                            <span className="font-semibold text-slate-900">{codeText}</span>
                            <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-sans">
                              {bc.tipe || 'PABRIK'} • Isi: {bc.isi_per_scan || 1}{' '}
                              {editingProduct.satuan}
                            </span>
                          </div>

                          {bc.id && (
                            <button
                              type="button"
                              onClick={() => handleDeleteBarcode(bc.id)}
                              title="Hapus Barcode"
                              className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>

                {/* Form Tambah Barcode Kemasan Baru */}
                <form
                  onSubmit={handleAddBarcodeToProduct}
                  className="pt-2 grid grid-cols-1 sm:grid-cols-12 gap-2"
                >
                  <input
                    type="text"
                    maxLength={64}
                    value={newBarcodeCode}
                    onChange={(e) => setNewBarcodeCode(e.target.value)}
                    placeholder="Barcode dus/baru (kosong = UNM-)"
                    className="sm:col-span-6 px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                  />
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={newBarcodeIsi}
                    onChange={(e) => setNewBarcodeIsi(e.target.value)}
                    title="Isi per scan"
                    className="sm:col-span-3 px-3 py-2 border border-slate-300 rounded-lg text-xs text-center focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                  />
                  <button
                    type="submit"
                    disabled={barcodeSubmitting}
                    className="sm:col-span-3 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    {barcodeSubmitting ? '...' : '+ Barcode'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}