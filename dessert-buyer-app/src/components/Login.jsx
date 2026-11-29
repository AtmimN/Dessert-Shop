import { useState } from 'react';
import { loginUser, registerBuyerApi } from '../services/api';

export default function Login({ onLogin }) {
  const [isWorker, setIsWorker] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [credential, setCredential] = useState(''); // password for both buyer and worker
  const [phoneNumber, setPhoneNumber] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (isRegister && !isWorker) {
        const res = await registerBuyerApi({
          username,
          password: credential,
          phone_number: phoneNumber
        });
        setSuccessMsg(res.message || 'Registrasi berhasil! Silakan login.');
        setIsRegister(false);
        setCredential('');
        setPhoneNumber('');
      } else {
        const user = await loginUser(username, credential, isWorker);
        if (user) {
          onLogin(user);
        }
      }
    } catch (err) {
      setError(
        err.message ||
          (isRegister
            ? 'Registrasi gagal. Periksa kembali data Anda.'
            : 'Kredensial salah. Periksa kembali username dan password Anda.')
      );
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (workerMode, registerMode) => {
    setIsWorker(workerMode);
    setIsRegister(registerMode);
    setError('');
    setSuccessMsg('');
    setUsername('');
    setCredential('');
    setPhoneNumber('');
  };

  return (
    <div className="min-h-screen bg-brown-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-brown-900">
          {isRegister ? 'Create your account' : 'Sign in to your account'}
        </h2>
        <p className="mt-2 text-center text-sm text-brown-600">
          Welcome to Sweet Delights Dessert Shop
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl sm:rounded-lg sm:px-10 border border-brown-100">
          <h3 className="text-xl font-bold text-center text-brown-800 mb-6 pb-2 border-b border-brown-100">
            {isWorker
              ? 'Worker Portal'
              : isRegister
              ? 'Buyer Registration'
              : 'Buyer Portal'}
          </h3>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="block text-sm font-medium text-brown-700">
                Username
              </label>
              <div className="mt-1">
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="appearance-none block w-full px-3 py-2 border border-brown-300 rounded-md shadow-sm placeholder-brown-400 focus:outline-none focus:ring-brown-500 focus:border-brown-500 sm:text-sm"
                  placeholder={
                    isWorker
                      ? "Enter 'Kasir A', 'manager1', or 'owner1'"
                      : "Enter 'buyer1'"
                  }
                />
              </div>
            </div>

            {isRegister && !isWorker && (
              <div>
                <label className="block text-sm font-medium text-brown-700">
                  Phone Number
                </label>
                <div className="mt-1">
                  <input
                    type="text"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 border border-brown-300 rounded-md shadow-sm placeholder-brown-400 focus:outline-none focus:ring-brown-500 focus:border-brown-500 sm:text-sm"
                    placeholder="Enter '081234567890'"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-brown-700">
                Password
              </label>
              <div className="mt-1">
                <input
                  type="password"
                  required
                  value={credential}
                  onChange={(e) => setCredential(e.target.value)}
                  className="appearance-none block w-full px-3 py-2 border border-brown-300 rounded-md shadow-sm placeholder-brown-400 focus:outline-none focus:ring-brown-500 focus:border-brown-500 sm:text-sm"
                  placeholder="Enter 'password123'"
                />
              </div>
            </div>

            {successMsg && (
              <div className="text-green-700 text-sm bg-green-50 p-2.5 rounded border border-green-200">
                {successMsg}
              </div>
            )}

            {error && (
              <div className="text-red-600 text-sm bg-red-50 p-2.5 rounded border border-red-200">
                {error}
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-brown-600 hover:bg-brown-700 disabled:bg-brown-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brown-500 transition-colors"
              >
                {loading
                  ? 'Memproses...'
                  : isRegister
                  ? 'Register'
                  : 'Sign in'}
              </button>
            </div>

            {!isWorker ? (
              <div className="mt-6 flex flex-col items-center space-y-3 border-t border-brown-100 pt-4">
                {!isRegister ? (
                  <>
                    <button
                      type="button"
                      onClick={() => switchMode(false, true)}
                      className="text-sm font-semibold text-amber-700 hover:text-amber-800"
                    >
                      Belum punya akun? Daftar sekarang (Register)
                    </button>
                    <button
                      type="button"
                      onClick={() => onLogin(null)}
                      className="text-sm font-medium text-brown-600 hover:text-brown-500 bg-brown-50 px-4 py-2 rounded border border-brown-200 w-full"
                    >
                      Continue as Guest (Offline/Walk-in sim)
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode(true, false)}
                      className="text-sm font-medium text-brown-600 hover:text-brown-500"
                    >
                      Continue as Worker
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchMode(false, false)}
                    className="text-sm font-medium text-brown-600 hover:text-brown-500"
                  >
                    Sudah punya akun? Kembali ke Login
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-6 flex flex-col items-center space-y-3 border-t border-brown-100 pt-4">
                <button
                  type="button"
                  onClick={() => switchMode(false, false)}
                  className="text-sm font-medium text-brown-600 hover:text-brown-500"
                >
                  Back as a buyer
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
