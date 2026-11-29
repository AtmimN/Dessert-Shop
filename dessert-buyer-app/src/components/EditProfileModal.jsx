import { useState } from 'react';

export default function EditProfileModal({ user, onClose, onSave }) {
  const [username, setUsername] = useState(user?.username || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phone_number || '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onSave({
        username: username.trim(),
        phone_number: phoneNumber.trim(),
        password: password.trim()
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal memperbarui profil.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-brown-200 space-y-4">
        <div className="flex justify-between items-center pb-3 border-b border-brown-100">
          <div>
            <h3 className="text-lg font-extrabold text-brown-900">Edit Profil Pembeli</h3>
            <p className="text-xs text-brown-500">Perbarui nama/username, nomor HP, atau password Anda.</p>
          </div>
          <button
            onClick={onClose}
            className="text-brown-400 hover:text-brown-700 font-bold text-lg"
            aria-label="Tutup"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label className="block font-bold text-brown-800 mb-1 text-xs">Nama / Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 border border-brown-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              placeholder="Masukkan username"
            />
          </div>

          <div>
            <label className="block font-bold text-brown-800 mb-1 text-xs">Nomor HP</label>
            <input
              type="text"
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full px-3 py-2 border border-brown-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              placeholder="Masukkan nomor HP"
            />
          </div>

          <div>
            <label className="block font-bold text-brown-800 mb-1 text-xs">
              Password Baru <span className="font-normal text-brown-400">(opsional, kosongkan jika tidak diubah)</span>
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-brown-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              placeholder="Masukkan password baru"
            />
          </div>

          {error && (
            <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium">
              {error}
            </div>
          )}

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-brown-700 font-bold rounded-xl text-xs"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-brown-700 hover:bg-brown-800 disabled:bg-brown-400 text-white font-bold rounded-xl text-xs shadow"
            >
              {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
