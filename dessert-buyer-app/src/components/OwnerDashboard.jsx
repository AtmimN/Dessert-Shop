import { useState, useEffect } from 'react';
import EISDashboard from './EISDashboard';
import { fetchDssRankings, approveDssBonusApi } from '../services/api';

export default function OwnerDashboard({
  salesTargets = [],
  onSaveSalesTarget,
  onLogout,
  user
}) {
  const [activePage, setActivePage] = useState('eis'); // 'eis' | 'bonus-approval' | 'sales-target'

  // --- Bonus Approval State ---
  const [dssPeriod, setDssPeriod] = useState('2026-10');
  const [rankings, setRankings] = useState([]);
  const [loadingRankings, setLoadingRankings] = useState(false);
  const [approvingId, setApprovingId] = useState(null);
  const [bonusMessage, setBonusMessage] = useState(null);

  // --- Sales Target State ---
  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const [inputTargetMonth, setInputTargetMonth] = useState(10);
  const [inputTargetYear, setInputTargetYear] = useState(2026);
  const [inputTargetAmount, setInputTargetAmount] = useState('15000000');
  const [targetSuccessMsg, setTargetSuccessMsg] = useState(false);

  const loadRankings = async (period) => {
    setLoadingRankings(true);
    try {
      const data = await fetchDssRankings(period);
      setRankings(data || []);
    } catch (err) {
      console.error('Failed to fetch rankings:', err);
      setRankings([]);
    } finally {
      setLoadingRankings(false);
    }
  };

  useEffect(() => {
    if (activePage === 'bonus-approval') {
      loadRankings(dssPeriod);
    }
  }, [activePage, dssPeriod]);

  useEffect(() => {
    const existing = salesTargets.find(
      t => Number(t.target_month) === Number(inputTargetMonth) && Number(t.target_year) === Number(inputTargetYear)
    );
    if (existing) {
      setInputTargetAmount(String(existing.target_amount));
    }
  }, [inputTargetMonth, inputTargetYear, salesTargets]);

  const handleApproveBonus = async (ranking) => {
    setApprovingId(ranking.employee_id);
    setBonusMessage(null);
    try {
      const res = await approveDssBonusApi(ranking.employee_id, dssPeriod);
      setBonusMessage({
        type: 'success',
        text: res.message || `Bonus untuk ${ranking.employee_name} periode ${dssPeriod} berhasil disetujui & dicairkan.`
      });
    } catch (err) {
      setBonusMessage({
        type: 'error',
        text: `Gagal menyetujui bonus: ${err.message}`
      });
    } finally {
      setApprovingId(null);
    }
  };

  const handleTargetSubmit = (e) => {
    e.preventDefault();
    if (!inputTargetAmount || Number(inputTargetAmount) <= 0) return;
    if (onSaveSalesTarget) {
      onSaveSalesTarget({
        target_month: Number(inputTargetMonth),
        target_year: Number(inputTargetYear),
        target_amount: Number(inputTargetAmount),
        manager_id: user?.user_id || 1
      });
    }
    setTargetSuccessMsg(true);
    setTimeout(() => setTargetSuccessMsg(false), 3000);
  };

  const sidebarItems = [
    {
      id: 'eis',
      label: 'EIS Executive Panel',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      )
    },
    {
      id: 'bonus-approval',
      label: 'Approval Bonus Finansial',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    },
    {
      id: 'sales-target',
      label: 'Set Target Penjualan',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
        </svg>
      )
    }
  ];

  return (
    <div className="min-h-screen flex bg-brown-50">
      {/* Left Sidebar */}
      <aside className="w-64 bg-brown-900 text-white flex flex-col h-screen sticky top-0">
        <div className="p-5 border-b border-brown-700">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-amber-500 text-brown-950 rounded">
              Owner
            </span>
            <h1 className="text-lg font-bold">Executive Panel</h1>
          </div>
          <p className="text-xs text-brown-300 mt-1">{user?.username || 'owner1'}</p>
        </div>

        <nav className="flex-1 py-4 overflow-y-auto">
          {sidebarItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors ${
                activePage === item.id
                  ? 'bg-brown-700 text-white border-r-4 border-amber-400'
                  : 'text-brown-300 hover:bg-brown-800 hover:text-white'
              }`}
            >
              {item.icon}
              <span className="flex-1 text-left">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-brown-700">
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 bg-brown-800 hover:bg-brown-700 text-brown-200 hover:text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        {/* Page 1: EIS Executive Panel */}
        {activePage === 'eis' && <EISDashboard user={user} />}

        {/* Page 2: Approval Bonus Finansial */}
        {activePage === 'bonus-approval' && (
          <div className="p-8 max-w-5xl mx-auto space-y-6">
            <div className="bg-gradient-to-r from-brown-900 to-amber-900 text-white rounded-2xl p-6 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold">Otorisasi & Approval Bonus Kasir</h2>
                <p className="text-sm text-brown-200 mt-1">
                  Ranking dihitung oleh Manager via Employee DSS (SAW). Owner berwenang menyetujui pencairan bonus finansial.
                </p>
              </div>
              <div className="flex items-center gap-2 bg-brown-950/60 p-2 rounded-xl border border-brown-700">
                <label className="text-xs font-semibold text-brown-300 px-2">Periode:</label>
                <select
                  value={dssPeriod}
                  onChange={(e) => setDssPeriod(e.target.value)}
                  className="bg-brown-900 border border-brown-600 text-white text-sm font-semibold rounded-lg px-3 py-1.5"
                >
                  <option value="2026-10">2026-10</option>
                  <option value="2026-11">2026-11</option>
                  <option value="2026-12">2026-12</option>
                </select>
              </div>
            </div>

            {bonusMessage && (
              <div
                className={`p-4 rounded-xl border text-sm font-semibold flex items-center justify-between ${
                  bonusMessage.type === 'success'
                    ? 'bg-green-50 border-green-300 text-green-800'
                    : 'bg-red-50 border-red-300 text-red-800'
                }`}
              >
                <span>{bonusMessage.type === 'success' ? '✅ ' : '❌ '}{bonusMessage.text}</span>
                <button onClick={() => setBonusMessage(null)} className="font-bold">✕</button>
              </div>
            )}

            <div className="bg-white rounded-2xl shadow-sm border border-brown-200 overflow-hidden">
              <div className="px-6 py-4 bg-brown-50 border-b border-brown-200 flex justify-between items-center">
                <h3 className="font-bold text-brown-900">Usulan Peringkat Karyawan Terbaik ({dssPeriod})</h3>
                <button
                  onClick={() => loadRankings(dssPeriod)}
                  className="text-xs font-bold text-amber-700 hover:text-amber-900"
                >
                  ↻ Refresh Data
                </button>
              </div>

              {loadingRankings ? (
                <div className="p-10 text-center text-brown-500 text-sm">Memuat ranking Employee DSS...</div>
              ) : rankings.length === 0 ? (
                <div className="p-10 text-center text-brown-500 text-sm">
                  Belum ada data ranking SAW untuk periode <strong>{dssPeriod}</strong>. Minta Manager melakukan Auto-Sync di Employee DSS terlebih dahulu.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-brown-100/70 text-brown-800 text-xs uppercase font-bold">
                    <tr>
                      <th className="px-6 py-3">Peringkat</th>
                      <th className="px-6 py-3">Nama Kasir</th>
                      <th className="px-6 py-3 text-center">Skor Akhir SAW (Vi)</th>
                      <th className="px-6 py-3 text-center">Status Usulan</th>
                      <th className="px-6 py-3 text-center">Keputusan Owner</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brown-100">
                    {rankings.map((r) => {
                      const isWinner = Number(r.rank_position) === 1;
                      return (
                        <tr key={r.ranking_id || r.employee_id} className={isWinner ? 'bg-amber-50/60' : ''}>
                          <td className="px-6 py-4 font-extrabold text-brown-900">
                            #{r.rank_position} {isWinner ? '🏆' : ''}
                          </td>
                          <td className="px-6 py-4 font-bold text-brown-900">{r.employee_name}</td>
                          <td className="px-6 py-4 text-center font-mono font-bold text-brown-800">
                            {Number(r.final_score).toFixed(4)}
                          </td>
                          <td className="px-6 py-4 text-center">
                            {isWinner ? (
                              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                Kandidat Bonus Utama
                              </span>
                            ) : (
                              <span className="text-xs text-brown-400">Kandidat</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-center">
                            {isWinner ? (
                              <button
                                onClick={() => handleApproveBonus(r)}
                                disabled={approvingId === r.employee_id}
                                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white text-xs font-bold rounded-xl shadow transition-colors"
                              >
                                {approvingId === r.employee_id ? 'Memproses...' : '💰 Approve & Cairkan Bonus'}
                              </button>
                            ) : (
                              <span className="text-xs text-brown-400">-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* Page 3: Set Target Penjualan */}
        {activePage === 'sales-target' && (
          <div className="p-8 max-w-5xl mx-auto space-y-6">
            <div className="bg-gradient-to-r from-brown-900 to-amber-900 text-white rounded-2xl p-6 shadow-lg">
              <h2 className="text-2xl font-extrabold">Penetapan Target Penjualan Strategis</h2>
              <p className="text-sm text-brown-200 mt-1">
                Target penjualan ditetapkan oleh Owner untuk mencegah bias operasional dan menjadi acuan kerja Manager di modul MIS.
              </p>
            </div>

            <form onSubmit={handleTargetSubmit} className="bg-white rounded-2xl p-6 border border-brown-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-brown-900">Set / Perbarui Target Omset Bulanan</h3>
                {targetSuccessMsg && (
                  <span className="text-xs font-bold text-green-700 bg-green-50 px-3 py-1 rounded-lg border border-green-200">
                    ✓ Target berhasil disimpan!
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-brown-700 mb-1">Bulan</label>
                  <select
                    value={inputTargetMonth}
                    onChange={(e) => setInputTargetMonth(Number(e.target.value))}
                    className="w-full border border-brown-300 rounded-xl p-2.5 text-sm bg-brown-50/40"
                  >
                    {monthNames.map((m, idx) => (
                      <option key={idx + 1} value={idx + 1}>{m}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-brown-700 mb-1">Tahun</label>
                  <input
                    type="number"
                    min="2020"
                    max="2030"
                    value={inputTargetYear}
                    onChange={(e) => setInputTargetYear(e.target.value)}
                    className="w-full border border-brown-300 rounded-xl p-2.5 text-sm bg-brown-50/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-brown-700 mb-1">Nominal Target (Rp)</label>
                  <input
                    type="number"
                    step="100000"
                    min="1000000"
                    required
                    value={inputTargetAmount}
                    onChange={(e) => setInputTargetAmount(e.target.value)}
                    className="w-full border border-brown-300 rounded-xl p-2.5 text-sm bg-brown-50/40"
                    placeholder="e.g. 25000000"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="bg-brown-800 hover:bg-brown-900 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow transition-colors"
                >
                  Simpan Target Penjualan
                </button>
              </div>
            </form>

            {/* Daftar Target Tersimpan */}
            <div className="bg-white rounded-2xl border border-brown-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-brown-50 border-b border-brown-200">
                <h3 className="font-bold text-brown-900 text-sm">Daftar Target Penjualan Terdaftar</h3>
              </div>
              <table className="w-full text-left text-sm">
                <thead className="bg-brown-100/60 text-brown-800 text-xs uppercase font-bold">
                  <tr>
                    <th className="px-6 py-3">Periode</th>
                    <th className="px-6 py-3 text-right">Target Omset</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brown-100">
                  {salesTargets.map((t, idx) => (
                    <tr key={t.target_id || idx}>
                      <td className="px-6 py-3 font-semibold text-brown-900">
                        {monthNames[(Number(t.target_month) - 1)] || t.target_month} {t.target_year}
                      </td>
                      <td className="px-6 py-3 text-right font-bold text-amber-900">
                        Rp {Number(t.target_amount).toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
