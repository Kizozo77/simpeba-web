import { useState, useEffect } from 'react';
import {
  Printer,
  Search,
  Plus,
  Trash2,
  Barcode,
  AlertCircle,
  CheckCircle2,
  FileDown,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';

export default function LabelsPage() {
  const [products, setProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingProducts, setLoadingProducts] = useState(true);

  // Daftar antrean cetak label: [{ barcode, nama, tipe, copies }]
  const [printQueue, setPrintQueue] = useState([]);
  const [layout, setLayout] = useState('A4_3x8');
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = { per_page: 50, sort: 'nama' };
      if (searchQuery.trim()) params.q = searchQuery.trim();

      axiosClient
        .get('/products', { params })
        .then((res) => {
          if (active) setProducts(res.data?.data || []);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadingProducts(false);
        });
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const totalLabels = printQueue.reduce((sum, item) => sum + (Number(item.copies) || 0), 0);
  const exceedsMaxLabels = totalLabels > 400;
  const exceedsMaxItems = printQueue.length > 100;

  const handleAddBarcodeToQueue = (product, bc) => {
    const code = bc.barcode || bc.kode;
    if (!code) return;

    setErrorMsg('');
    setSuccessMsg('');

    setPrintQueue((prev) => {
      const existingIndex = prev.findIndex((item) => item.barcode === code);
      if (existingIndex >= 0) {
        const updated = [...prev];
        const nextCopies = Math.min(40, (updated[existingIndex].copies || 1) + 1);
        updated[existingIndex] = { ...updated[existingIndex], copies: nextCopies };
        return updated;
      }
      if (prev.length >= 100) {
        setErrorMsg('Maksimal 100 barcode berbeda dalam satu kali pencetakan.');
        return prev;
      }
      return [
        ...prev,
        {
          barcode: code,
          nama: product.nama,
          tipe: bc.tipe || 'PABRIK',
          copies: 1,
        },
      ];
    });
  };

  const handleUpdateCopies = (barcode, value) => {
    const num = Math.max(1, Math.min(40, Number(value) || 1));
    setPrintQueue((prev) =>
      prev.map((item) => (item.barcode === barcode ? { ...item, copies: num } : item))
    );
  };

  const handleRemoveItem = (barcode) => {
    setPrintQueue((prev) => prev.filter((item) => item.barcode !== barcode));
  };

  const handlePrintPdf = async () => {
    if (printQueue.length === 0 || exceedsMaxLabels || exceedsMaxItems) return;

    setGenerating(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const payload = {
        layout,
        items: printQueue.map((item) => ({
          barcode: item.barcode,
          copies: Number(item.copies) || 1,
        })),
      };

      const response = await axiosClient.post('/labels/print', payload, {
        responseType: 'blob',
      });

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const fileUrl = window.URL.createObjectURL(blob);

      // Buka pratinjau PDF di tab baru sekaligus picu unduhan
      window.open(fileUrl, '_blank', 'noopener,noreferrer');
      setSuccessMsg(
        `Dokumen PDF label (${totalLabels} label, tata letak ${
          layout === 'A4_3x8' ? 'Grid 3×8' : 'Grid 4×10'
        }) berhasil dibuat.`
      );
    } catch {
      setErrorMsg('Gagal membuat berkas PDF label barcode. Pastikan semua barcode masih terdaftar.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Cetak Lembar Label Barcode A4</h1>
        <p className="text-sm text-slate-600 mt-1">
          Pilih barang dan atur jumlah salinan label barcode untuk diunduh dalam format PDF siap cetak A4.
        </p>
      </div>

      {/* Notifikasi */}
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Panel Kiri: Pilih Barang & Barcode */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4 h-fit">
          <h2 className="font-bold text-slate-900 text-sm">1. Pilih Barcode Barang</h2>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setLoadingProducts(true);
              }}
              placeholder="Cari nama barang atau kode barcode..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]"
            />
          </div>

          {loadingProducts ? (
            <p className="text-xs text-slate-500 py-6 text-center">Memuat daftar barang...</p>
          ) : products.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">Tidak ada barang ditemukan.</p>
          ) : (
            <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
              {products.map((prod) => (
                <div key={prod.id} className="p-3.5 space-y-2 hover:bg-slate-50/70">
                  <p className="text-sm font-semibold text-slate-900">{prod.nama}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.isArray(prod.barcodes) && prod.barcodes.length > 0 ? (
                      prod.barcodes.map((bc, idx) => {
                        const code = bc.barcode || bc.kode;
                        return (
                          <button
                            key={bc.id || code || idx}
                            type="button"
                            onClick={() => handleAddBarcodeToQueue(prod, bc)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono bg-emerald-50 hover:bg-[#008B45] text-[#008B45] hover:text-white border border-emerald-200 transition-colors cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>{code}</span>
                          </button>
                        );
                      })
                    ) : (
                      <span className="text-xs text-slate-400 italic">Tidak ada barcode</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Panel Kanan: Pengaturan Tata Letak & Daftar Cetak */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h2 className="font-bold text-slate-900 text-sm">2. Daftar Antrean Cetak PDF</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Maksimal 40 salinan per barcode, total maksimal 400 label per cetak.
              </p>
            </div>

            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                exceedsMaxLabels
                  ? 'bg-red-100 text-red-700'
                  : 'bg-emerald-50 text-[#008B45] border border-emerald-200'
              }`}
            >
              Total: {totalLabels} / 400 Label
            </span>
          </div>

          {/* Pilihan Layout Kertas A4 */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Tata Letak Kertas A4
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setLayout('A4_3x8')}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  layout === 'A4_3x8'
                    ? 'border-[#008B45] bg-emerald-50/70 text-emerald-950'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <p className="text-sm font-bold">Grid 3 × 8 (24 Label / Halaman)</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ukuran label besar, cocok untuk kemasan dus atau rak.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setLayout('A4_4x10')}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  layout === 'A4_4x10'
                    ? 'border-[#008B45] bg-emerald-50/70 text-emerald-950'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <p className="text-sm font-bold">Grid 4 × 10 (40 Label / Halaman)</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ukuran label ringkas, cocok untuk satuan barang kecil.
                </p>
              </button>
            </div>
          </div>

          {/* Tabel Antrean Label */}
          {printQueue.length === 0 ? (
            <div className="p-10 text-center border-2 border-dashed border-slate-200 rounded-xl">
              <Printer className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-600">Belum ada label yang dipilih.</p>
              <p className="text-xs text-slate-400 mt-1">
                Klik tombol kode barcode di kolom sebelah kiri untuk menambahkannya ke antrean cetak.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                    <th className="py-3 px-4">Barang &amp; Kode Barcode</th>
                    <th className="py-3 px-4 w-32 text-center">Salinan (1–40)</th>
                    <th className="py-3 px-4 w-14 text-right">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {printQueue.map((item) => (
                    <tr key={item.barcode}>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{item.nama}</p>
                        <p className="text-xs font-mono text-[#008B45] flex items-center gap-1 mt-0.5">
                          <Barcode className="w-3.5 h-3.5" />
                          {item.barcode}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <input
                          type="number"
                          min={1}
                          max={40}
                          value={item.copies}
                          onChange={(e) => handleUpdateCopies(item.barcode, e.target.value)}
                          className="w-20 px-2.5 py-1.5 border border-slate-300 rounded-lg text-center text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                        />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.barcode)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Tombol Unduh PDF */}
          <button
            type="button"
            disabled={generating || printQueue.length === 0 || exceedsMaxLabels}
            onClick={handlePrintPdf}
            className="w-full py-3 rounded-xl bg-[#008B45] hover:bg-[#007339] disabled:bg-slate-300 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
          >
            <FileDown className="w-4 h-4" />
            <span>
              {generating
                ? 'Menyiapkan Dokumen PDF...'
                : `Buat & Buka Dokumen PDF (${totalLabels} Label)`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}