import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ScanBarcode,
  Search,
  PackageCheck,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
  Calculator,
  ArrowRight,
  RotateCcw,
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

export default function StockInputPage() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('simpeba_user') || '{}');
  const adminRole = isAdmin(user);
  const barcodeInputRef = useRef(null);

  // Mode pencarian: 'scan' atau 'manual'
  const [searchMode, setSearchMode] = useState('scan');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [scanning, setScanning] = useState(false);

  // Pencarian manual produk
  const [productSearch, setProductSearch] = useState('');
  const [productOptions, setProductOptions] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  // Produk terpilih & matched_barcode
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [matchedBarcode, setMatchedBarcode] = useState(null);

  // State barcode tidak ditemukan (404)
  const [notFoundInfo, setNotFoundInfo] = useState(null);

  // Form transaksi stok
  const [clientUuid, setClientUuid] = useState(() => generateUUID());
  const [jenis, setJenis] = useState('SALDO_AWAL');
  const [jumlahScan, setJumlahScan] = useState('');
  const [catatan, setCatatan] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Feedback
  const [errorMsg, setErrorMsg] = useState('');
  const [successInfo, setSuccessInfo] = useState(null);

  // Auto-focus ke input barcode saat mode scan aktif
  useEffect(() => {
    if (searchMode === 'scan' && barcodeInputRef.current) {
      barcodeInputRef.current.focus();
    }
  }, [searchMode]);

  // Pencarian produk manual saat mode 'manual' aktif
  useEffect(() => {
    if (searchMode !== 'manual') return;
    let active = true;

    const timer = setTimeout(() => {
      setLoadingProducts(true);
      const params = { per_page: 20, sort: 'nama' };
      if (productSearch.trim()) params.q = productSearch.trim();

      axiosClient
        .get('/products', { params })
        .then((res) => {
          if (active) {
            setProductOptions(res.data?.data || []);
          }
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
  }, [searchMode, productSearch]);

  const handleScanLookup = async (e) => {
    e.preventDefault();
    const rawCode = barcodeInput.trim();
    if (!rawCode) return;

    setScanning(true);
    setErrorMsg('');
    setSuccessInfo(null);
    setNotFoundInfo(null);
    setSelectedProduct(null);
    setMatchedBarcode(null);

    try {
      const encoded = encodeURIComponent(rawCode);
      const response = await axiosClient.get(`/products/by-barcode/${encoded}`);
      const product = response.data?.data;
      const matched = response.data?.matched_barcode || null;

      setSelectedProduct(product);
      setMatchedBarcode(matched);
      setClientUuid(generateUUID());
      setJumlahScan('');
      setCatatan('');
    } catch (err) {
      if (err.response?.status === 404) {
        setNotFoundInfo({
          barcode: err.response.data?.barcode || rawCode,
          isValidEan13: err.response.data?.is_valid_ean13,
          message: err.response.data?.message || 'Barcode belum terdaftar.',
        });
      } else {
        setErrorMsg('Gagal memeriksa kode barcode ke peladen.');
      }
    } finally {
      setScanning(false);
    }
  };

  const handleSelectManualProduct = (product) => {
    setSelectedProduct(product);
    setMatchedBarcode(null);
    setNotFoundInfo(null);
    setErrorMsg('');
    setSuccessInfo(null);
    setClientUuid(generateUUID());
    setJumlahScan('');
    setCatatan('');
  };

  const handleReset = () => {
    setSelectedProduct(null);
    setMatchedBarcode(null);
    setNotFoundInfo(null);
    setBarcodeInput('');
    setJumlahScan('');
    setCatatan('');
    setErrorMsg('');
    setSuccessInfo(null);
    setClientUuid(generateUUID());
    if (searchMode === 'scan' && barcodeInputRef.current) {
      barcodeInputRef.current.focus();
    }
  };

  const isiPerScan = matchedBarcode?.isi_per_scan || 1;
  const parsedJumlahScan = Number(jumlahScan);
  const hasValidNumber = jumlahScan !== '' && !Number.isNaN(parsedJumlahScan) && parsedJumlahScan !== 0;
  const perubahanStok = hasValidNumber ? parsedJumlahScan * isiPerScan : 0;
  const currentStok = selectedProduct?.stok ?? 0;
  const estimasiStokAkhir = currentStok + perubahanStok;
  const isNegativeResult = selectedProduct && hasValidNumber && estimasiStokAkhir < 0;

  const handleSubmitMovement = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;

    if (!hasValidNumber) {
      setErrorMsg('Jumlah scan harus diisi dan tidak boleh 0.');
      return;
    }

    if (jenis === 'SALDO_AWAL' && parsedJumlahScan < 1) {
      setErrorMsg('Untuk SALDO_AWAL, jumlah scan minimal 1.');
      return;
    }

    if (jenis === 'PENYESUAIAN' && !catatan.trim()) {
      setErrorMsg('Catatan alasan penyesuaian wajib diisi.');
      return;
    }

    if (isNegativeResult) {
      setErrorMsg('Stok akhir tidak boleh kurang dari 0.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    setSuccessInfo(null);

    try {
      const payload = {
        client_uuid: clientUuid,
        jenis,
        jumlah_scan: parsedJumlahScan,
      };

      const matchedCode = matchedBarcode?.barcode || matchedBarcode?.kode;
      if (matchedCode) {
        payload.barcode = matchedCode;
      } else {
        payload.product_id = selectedProduct.id;
      }

      if (catatan.trim()) {
        payload.catatan = catatan.trim();
      }

      const response = await axiosClient.post('/stock-movements', payload);
      const created = response.data?.data;
      const stokTerbaru = created?.stok_setelah ?? estimasiStokAkhir;

      setSelectedProduct((prev) => (prev ? { ...prev, stok: stokTerbaru } : prev));
      setSuccessInfo({
        nama: selectedProduct.nama,
        satuan: selectedProduct.satuan,
        jenis,
        perubahan: created?.jumlah ?? perubahanStok,
        stokSetelah: stokTerbaru,
      });

      setJumlahScan('');
      setCatatan('');
      setClientUuid(generateUUID());
    } catch (err) {
      if (err.response?.status === 403) {
        setErrorMsg('Peran Anda tidak diizinkan melakukan transaksi PENYESUAIAN stok.');
      } else if (err.response?.status === 422) {
        const errors = err.response.data?.errors || {};
        const firstKey = Object.keys(errors)[0];
        setErrorMsg(
          (firstKey && errors[firstKey]?.[0]) ||
            err.response.data?.message ||
            'Data input stok tidak valid.'
        );
      } else {
        setErrorMsg('Terjadi gangguan saat menyimpan transaksi stok.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Input &amp; Scan Stok Barang</h1>
          <p className="text-sm text-slate-600 mt-1">
            Pindai kode barcode atau pilih barang untuk mencatat stok awal maupun penyesuaian fisik.
          </p>
        </div>

        {(selectedProduct || notFoundInfo) && (
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-sm font-medium cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Scan Barang Lain</span>
          </button>
        )}
      </div>

      {/* Tab Mode Pencarian */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => {
              setSearchMode('scan');
              setNotFoundInfo(null);
              setErrorMsg('');
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              searchMode === 'scan'
                ? 'bg-[#008B45] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <ScanBarcode className="w-4 h-4" />
            <span>Pindai / Input Barcode</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSearchMode('manual');
              setNotFoundInfo(null);
              setErrorMsg('');
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              searchMode === 'manual'
                ? 'bg-[#008B45] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>Pilih dari Daftar Barang</span>
          </button>
        </div>

        {searchMode === 'scan' ? (
          <form onSubmit={handleScanLookup} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <ScanBarcode className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                ref={barcodeInputRef}
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder="Arahkan scanner barcode atau ketik kode (contoh: UNM-000001) lalu tekan Enter..."
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]"
              />
            </div>
            <button
              type="submit"
              disabled={scanning || !barcodeInput.trim()}
              className="px-6 py-3 rounded-xl bg-[#008B45] hover:bg-[#007339] disabled:bg-slate-300 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              {scanning ? 'Mencari...' : 'Cek Barcode'}
            </button>
          </form>
        ) : (
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Ketik nama barang atau merek untuk memilih..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#008B45]"
              />
            </div>

            {loadingProducts ? (
              <p className="text-xs text-slate-500 py-2">Memuat daftar barang...</p>
            ) : (
              <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {productOptions.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 text-center">
                    Barang tidak ditemukan.
                  </p>
                ) : (
                  productOptions.map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => handleSelectManualProduct(prod)}
                      className={`w-full px-4 py-2.5 text-left flex items-center justify-between hover:bg-emerald-50/70 transition-colors cursor-pointer ${
                        selectedProduct?.id === prod.id ? 'bg-emerald-50' : ''
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{prod.nama}</p>
                        <p className="text-xs text-slate-500">
                          {prod.category?.nama || 'Tanpa Kategori'}
                          {prod.merek ? ` • ${prod.merek}` : ''}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#008B45] bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                        Stok: {prod.stok ?? 0} {prod.satuan}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Skenario 404: Barcode Belum Terdaftar */}
      {notFoundInfo && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-bold text-amber-950">
                Barcode <span className="font-mono underline">{notFoundInfo.barcode}</span> Belum Terdaftar
              </h3>
              <p className="text-sm text-amber-900">
                Kode barcode ini belum terhubung ke barang mana pun di sistem gudang.
              </p>
              {notFoundInfo.isValidEan13 === false && (
                <p className="text-xs font-semibold text-red-700 bg-red-100/80 px-3 py-1.5 rounded-lg inline-block mt-1">
                  Peringatan Checksum EAN-13: Format digit barcode tidak valid, pastikan hasil scan tidak terpotong.
                </p>
              )}
            </div>
          </div>

          <div className="pl-9">
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#008B45] hover:bg-[#007339] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Daftarkan Barang Baru di Katalog</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Notifikasi Sukses Input Stok */}
      {successInfo && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-emerald-900">
          <CheckCircle2 className="w-6 h-6 text-[#008B45] shrink-0 mt-0.5" />
          <div className="text-sm space-y-0.5">
            <p className="font-bold text-emerald-950">Transaksi Stok Berhasil Dicatat</p>
            <p>
              <strong>{successInfo.nama}</strong> ({successInfo.jenis}): perubahan{' '}
              <strong>
                {successInfo.perubahan > 0 ? `+${successInfo.perubahan}` : successInfo.perubahan}{' '}
                {successInfo.satuan}
              </strong>
              . Stok terkini sekarang:{' '}
              <span className="font-bold text-[#008B45]">
                {successInfo.stokSetelah} {successInfo.satuan}
              </span>
              .
            </p>
          </div>
        </div>
      )}

      {/* Skenario 200 OK: Produk Ditemukan -> Formulir Input Stok */}
      {selectedProduct && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Kartu Informasi Produk */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 h-fit">
            <div className="flex items-center gap-2.5 text-[#008B45]">
              <PackageCheck className="w-5 h-5" />
              <span className="text-xs font-bold uppercase tracking-wider">Barang Teridentifikasi</span>
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">{selectedProduct.nama}</h2>
              <p className="text-sm text-slate-500 mt-1">
                Kategori: {selectedProduct.category?.nama || 'Tanpa Kategori'}
                {selectedProduct.merek ? ` • Merek: ${selectedProduct.merek}` : ''}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Stok Saat Ini</span>
              <span className="text-xl font-extrabold text-[#008B45]">
                {currentStok} {selectedProduct.satuan}
              </span>
            </div>

            {matchedBarcode && (
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-1">
                <p className="font-semibold text-emerald-950">
                  Barcode Dipindai:{' '}
                  <span className="font-mono">{matchedBarcode.barcode || matchedBarcode.kode}</span>
                </p>
                {isiPerScan > 1 && (
                  <p className="font-bold text-[#008B45]">
                    Konversi Kemasan: 1 scan = {isiPerScan} {selectedProduct.satuan}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Form Pencatatan Stok */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-4">Formulir Pencatatan Stok</h3>

            {errorMsg && (
              <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-red-700 text-sm">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmitMovement} className="space-y-4">
              {/* Pilihan Jenis Transaksi */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Jenis Transaksi Stok
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setJenis('SALDO_AWAL')}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      jenis === 'SALDO_AWAL'
                        ? 'border-[#008B45] bg-emerald-50/70 text-emerald-950'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <p className="text-sm font-bold">SALDO AWAL</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Pendataan stok awal barang masuk gudang
                    </p>
                  </button>

                  {adminRole && (
                    <button
                      type="button"
                      onClick={() => setJenis('PENYESUAIAN')}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        jenis === 'PENYESUAIAN'
                          ? 'border-amber-500 bg-amber-50/70 text-amber-950'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <p className="text-sm font-bold">PENYESUAIAN (Koreksi)</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Koreksi selisih fisik (+ / -) khusus Admin
                      </p>
                    </button>
                  )}
                </div>
              </div>

              {/* Jumlah Scan */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isiPerScan > 1
                    ? `Jumlah Kemasan Dipindai (1 kemasan = ${isiPerScan} ${selectedProduct.satuan})`
                    : `Jumlah (${selectedProduct.satuan})`}{' '}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={jenis === 'SALDO_AWAL' ? 1 : -100000}
                  max={100000}
                  value={jumlahScan}
                  onChange={(e) => setJumlahScan(e.target.value)}
                  placeholder={
                    jenis === 'SALDO_AWAL'
                      ? 'Masukkan jumlah stok awal (contoh: 10)'
                      : 'Contoh: 5 atau -2 untuk pengurangan koreksi'
                  }
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                />
              </div>

              {/* Pratinjau Kalkulasi Otomatis */}
              {hasValidNumber && (
                <div
                  className={`p-3.5 rounded-xl border flex items-center justify-between text-xs ${
                    isNegativeResult
                      ? 'bg-red-50 border-red-200 text-red-800'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-[#008B45]" />
                    <span>
                      Perubahan:{' '}
                      <strong>
                        {perubahanStok > 0 ? `+${perubahanStok}` : perubahanStok}{' '}
                        {selectedProduct.satuan}
                      </strong>
                    </span>
                  </div>
                  <div>
                    Estimasi Stok Akhir:{' '}
                    <strong className={isNegativeResult ? 'text-red-700' : 'text-[#008B45]'}>
                      {estimasiStokAkhir} {selectedProduct.satuan}
                    </strong>
                  </div>
                </div>
              )}

              {/* Catatan */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Catatan / Lokasi Rak{' '}
                  {jenis === 'PENYESUAIAN' ? (
                    <span className="text-red-500">* (Wajib untuk Penyesuaian)</span>
                  ) : (
                    '(Opsional)'
                  )}
                </label>
                <input
                  type="text"
                  maxLength={500}
                  required={jenis === 'PENYESUAIAN'}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder={
                    jenis === 'PENYESUAIAN'
                      ? 'Tuliskan alasan penyesuaian stok fisik...'
                      : 'Contoh: Rak A-1 / Lemari ATK'
                  }
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#008B45]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !hasValidNumber || isNegativeResult}
                className="w-full py-3 rounded-xl bg-[#008B45] hover:bg-[#007339] disabled:bg-slate-300 text-white font-semibold text-sm transition-colors cursor-pointer shadow-sm"
              >
                {submitting ? 'Menyimpan Transaksi...' : 'Simpan Pencatatan Stok'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}