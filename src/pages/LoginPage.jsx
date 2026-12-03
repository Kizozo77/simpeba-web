import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { ROLE_LABELS } from '../utils/roleHelper';

// Import aset gambar dari src/assets
import logoUnimal from '../assets/logo-unimal.png';
import gedungUnimal from '../assets/gedung-unimal.jpeg';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loginSuccessUser, setLoginSuccessUser] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoginSuccessUser(null);
    setLoading(true);

    try {
      const response = await axiosClient.post('/auth/login', {
        email: email.trim(),
        password: password,
        device_name: 'web-chrome',
      });

      const { token, user } = response.data.data;

      localStorage.setItem('simpeba_token', token);
      localStorage.setItem('simpeba_user', JSON.stringify(user));

      setLoginSuccessUser(user);

      setTimeout(() => {
        navigate('/dashboard');
      }, 1000);
    } catch (err) {
      if (!err.response) {
        setErrorMsg('Gagal terhubung ke server. Periksa koneksi internet Anda.');
      } else if (err.response.status === 422) {
        setErrorMsg(err.response.data?.message || 'Email atau kata sandi salah.');
      } else if (err.response.status === 429) {
        const retryAfter = err.response.headers['retry-after'] || 60;
        setErrorMsg(`Terlalu banyak percobaan masuk. Coba lagi dalam ${retryAfter} detik.`);
      } else {
        setErrorMsg('Terjadi gangguan pada layanan. Silakan coba beberapa saat lagi.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-white">
      {/* Sisi Kiri: Identitas Kampus & Visual Gedung dengan Hijau Resmi Unimal (#008B45) */}
      <div className="hidden lg:flex lg:w-[55%] bg-gradient-to-b from-[#007A3D] via-[#008B45] to-[#009E4F] text-white relative overflow-hidden flex-col justify-between">
        {/* Bagian Atas & Tengah */}
        <div className="p-12 z-10">
          {/* Header Logo Unimal */}
          <div className="flex items-center gap-3.5 mb-12">
            <img
              src={logoUnimal}
              alt="Logo Universitas Malikussaleh"
              className="w-14 h-14 object-contain drop-shadow"
            />
            <div className="leading-tight tracking-wide">
              <span className="block text-sm font-bold uppercase text-white">
                Universitas
              </span>
              <span className="block text-sm font-bold uppercase text-white">
                Malikussaleh
              </span>
            </div>
          </div>

          <div className="w-24 h-0.5 bg-white/40 mb-8" />

          {/* Headline Utama */}
          <h1 className="text-4xl xl:text-[42px] font-bold leading-tight mb-5 max-w-xl">
            Pengelolaan Inventaris &amp; Barang{' '}
            <span className="text-[#FACC15]">Gudang</span>
          </h1>

          <p className="text-white/95 text-lg leading-relaxed max-w-lg">
            Layanan terpadu untuk pencatatan stok, pelacakan barcode, dan manajemen data barang di lingkungan Universitas Malikussaleh.
          </p>
        </div>

        {/* Bagian Bawah: Foto Gedung Kampus dengan Gradasi Halus */}
        <div className="relative h-72 w-full mt-auto">
          <div className="absolute inset-0 bg-gradient-to-b from-[#008B45] via-transparent to-transparent z-10" />
          <img
            src={gedungUnimal}
            alt="Gedung Universitas Malikussaleh"
            className="w-full h-full object-cover object-center opacity-95"
          />
        </div>
      </div>

      {/* Sisi Kanan: Form Masuk Sistem */}
      <div className="w-full lg:w-[45%] flex items-center justify-center p-6 sm:p-12 bg-slate-50/50">
        <div className="w-full max-w-md">
          {/* Identitas Aplikasi di Atas Form */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <img
                src={logoUnimal}
                alt="Logo Unimal"
                className="w-12 h-12 object-contain"
              />
              <div className="text-left leading-tight">
                <span className="block text-xs font-bold uppercase text-[#008B45]">
                  Universitas
                </span>
                <span className="block text-xs font-bold uppercase text-[#008B45]">
                  Malikussaleh
                </span>
              </div>
            </div>

            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              SIMPeBa
            </h2>
            <p className="text-sm font-medium text-slate-600 mt-1">
              Sistem Informasi Manajemen Pengadaan dan Barang Gudang
            </p>
          </div>

          {/* Notifikasi Error / Sukses */}
          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-red-700 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {loginSuccessUser && (
            <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-emerald-800 text-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#008B45]" />
              <div>
                <p className="font-semibold">Berhasil Masuk</p>
                <p>
                  Selamat datang, {loginSuccessUser.name} ({ROLE_LABELS[loginSuccessUser.role] || loginSuccessUser.role})
                </p>
              </div>
            </div>
          )}

          {/* Form Input */}
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Email Akun Gudang
              </label>
              <div className="relative">
                <Mail className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  maxLength={255}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@gudang.unimal.ac.id"
                  className="w-full pl-11 pr-4 py-3 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008B45] focus:border-transparent text-sm text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full pl-11 pr-11 py-3 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008B45] focus:border-transparent text-sm text-slate-800"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#008B45] hover:bg-[#007339] disabled:bg-slate-400 text-white font-semibold py-3 rounded-xl transition-colors text-sm shadow-sm cursor-pointer mt-2"
            >
              {loading ? 'Memverifikasi Akun...' : 'Masuk ke Sistem'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}