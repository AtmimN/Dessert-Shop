import React, { useState, useMemo, useEffect } from 'react';
import {
  fetchDssCriteria,
  fetchDssEvaluations,
  syncDssData,
  approveDssBonusApi
} from '../services/api';

// Criteria definitions according to instruction6.md
const initialCriteria = [
  { id: 'C1', name: 'Kuantitas Transaksi', type: 'benefit', weight: 0.40, source: 'TPS (Completed Orders)' },
  { id: 'C2', name: 'Rasio Tepat Waktu', type: 'benefit', weight: 0.25, source: 'OAS (Attendance)' },
  { id: 'C3', name: 'Sikap & Pelayanan', type: 'benefit', weight: 0.20, source: 'Manager Rating' },
  { id: 'C4', name: 'Frekuensi Izin/Cuti', type: 'cost', weight: 0.15, source: 'OAS (Leave Requests)' },
];

const initialRawData = [
  { id: 2, name: 'Kasir A', scores: { C1: 120, C2: 95, C3: 88, C4: 2 }, isAuto: { C1: true, C2: true, C3: false, C4: true } },
  { id: 3, name: 'Kasir B', scores: { C1: 150, C2: 90, C3: 92, C4: 1 }, isAuto: { C1: true, C2: true, C3: false, C4: true } },
  { id: 4, name: 'Kasir C', scores: { C1: 110, C2: 98, C3: 85, C4: 3 }, isAuto: { C1: true, C2: true, C3: false, C4: true } },
];

export default function EmployeeDSS() {
  const [period, setPeriod] = useState('2026-10');
  const [criteria, setCriteria] = useState(initialCriteria);
  const [rawData, setRawData] = useState(initialRawData);
  const [approvedCashier, setApprovedCashier] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState(null);
  const [isApproving, setIsApproving] = useState(false);

  // Load criteria and real evaluation data from database on mount or period change
  const loadDssData = async (targetPeriod) => {
    try {
      const [critRes, evalRes] = await Promise.all([
        fetchDssCriteria().catch(() => null),
        fetchDssEvaluations(targetPeriod).catch(() => null)
      ]);

      if (critRes && critRes.length > 0) {
        setCriteria(critRes.map(c => ({
          id: c.criteria_code,
          name: c.name,
          type: c.attribute_type,
          weight: Number(c.weight),
          source: c.criteria_code === 'C1' ? 'TPS (Completed Orders)' :
            c.criteria_code === 'C2' ? 'OAS (Attendance)' :
              c.criteria_code === 'C3' ? 'Manager Rating' : 'OAS (Leave Requests)'
        })));
      }

      if (evalRes && evalRes.cashiers && evalRes.cashiers.length > 0) {
        const cashiersMap = {};
        evalRes.cashiers.forEach(c => {
          cashiersMap[c.user_id] = {
            id: c.user_id,
            name: c.username,
            scores: { C1: 0, C2: 0, C3: 85, C4: 1 },
            isAuto: { C1: true, C2: true, C3: false, C4: true }
          };
        });

        if (evalRes.evaluations && evalRes.evaluations.length > 0) {
          evalRes.evaluations.forEach(ev => {
            const empId = ev.employee_id;
            const code = ev.criteria_code;
            if (cashiersMap[empId]) {
              cashiersMap[empId].scores[code] = Number(ev.raw_score);
              cashiersMap[empId].isAuto[code] = Boolean(ev.is_auto_generated);
            }
          });
          setRawData(Object.values(cashiersMap));
        }
      }
    } catch (err) {
      console.warn('DSS initial load notice:', err);
    }
  };

  useEffect(() => {
    loadDssData(period);
  }, [period]);

  // Handle Sync from TPS & OAS button
  const handleSyncFromTpsOas = async () => {
    setIsSyncing(true);
    setSyncMessage(null);
    try {
      const res = await syncDssData(period);
      if (res.success) {
        setSyncMessage({
          type: 'success',
          text: `⚡ Sinkronisasi Sukses: Data aktual berhasil ditarik dari modul TPS (Transaksi Selesai) dan OAS (Presensi & Cuti Kasir) untuk periode ${period}!`
        });
        await loadDssData(period);
      }
    } catch (err) {
      setSyncMessage({
        type: 'error',
        text: `Gagal sinkronisasi data: ${err.message}`
      });
    } finally {
      setIsSyncing(false);
    }
  };

  // Dynamic SAW Normalization
  const normalizedData = useMemo(() => {
    const maxValues = {};
    const minValues = {};

    criteria.forEach((c) => {
      const values = rawData.map((d) => Number(d.scores[c.id]) || 0);
      if (c.type === 'benefit') {
        maxValues[c.id] = Math.max(...values, 0.0001);
      } else {
        const positiveVals = values.filter((v) => v > 0);
        minValues[c.id] = positiveVals.length > 0 ? Math.min(...positiveVals) : 1;
      }
    });

    return rawData.map((d) => {
      const normScores = {};
      criteria.forEach((c) => {
        const raw = Number(d.scores[c.id]) || 0;
        if (c.type === 'benefit') {
          normScores[c.id] = maxValues[c.id] ? raw / maxValues[c.id] : 0;
        } else {
          normScores[c.id] = raw > 0 ? minValues[c.id] / raw : 0;
        }
      });

      // SAW Final Score calculation: sum(Rij * Wj)
      const finalScore = criteria.reduce((sum, c) => sum + (normScores[c.id] * c.weight), 0);
      return { id: d.id, name: d.name, scores: d.scores, isAuto: d.isAuto, normScores, finalScore };
    });
  }, [rawData, criteria]);

  // Sort descending by final score
  const sortedData = useMemo(() => {
    return [...normalizedData].sort((a, b) => b.finalScore - a.finalScore);
  }, [normalizedData]);

  // Update raw score dynamically
  const handleScoreChange = (cashierId, critId, value) => {
    const numVal = Math.max(0, parseFloat(value) || 0);
    setRawData((prev) =>
      prev.map((item) =>
        item.id === cashierId
          ? {
            ...item,
            scores: { ...item.scores, [critId]: numVal },
            isAuto: { ...item.isAuto, [critId]: false }
          }
          : item
      )
    );
  };

  const handleApproveBonus = async (cashier) => {
    setIsApproving(true);
    try {
      await approveDssBonusApi(cashier.id, period);
      setApprovedCashier(cashier.name);
    } catch (err) {
      alert(`Gagal approve bonus: ${err.message}`);
    } finally {
      setIsApproving(false);
    }
  };

  return (
    <div className="space-y-8 p-1">
      {/* Header Banner with Controls */}
      <div className="bg-gradient-to-r from-brown-900 via-brown-800 to-brown-900 p-6 rounded-xl text-white shadow-md border border-brown-700">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-amber-700/80 text-amber-200 text-xs px-2.5 py-0.5 rounded-full font-semibold border border-amber-600">
                DSS SAW Method
              </span>
              <span className="text-xs text-brown-300">Simple Additive Weighting</span>
              <span className="bg-emerald-800/80 text-emerald-200 text-xs px-2 py-0.5 rounded-full font-medium border border-emerald-600">
                Live DB Sync
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white">Employee of the Month DSS</h2>
            <p className="text-sm text-brown-200 mt-1">
              Sistem Pendukung Keputusan pemilihan karyawan terbaik berbasis matriks normalisasi & pembobotan objektif.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-brown-950/70 border border-brown-700 rounded-lg px-3 py-1.5 flex items-center gap-2">
              <span className="text-xs text-brown-300 font-medium">Periode:</span>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="bg-transparent text-amber-300 text-xs font-bold focus:outline-none cursor-pointer"
              >
                <option value="2026-10" className="bg-brown-900 text-white">Oktober 2026 (2026-10)</option>
                <option value="2026-11" className="bg-brown-900 text-white">November 2026 (2026-11)</option>
                <option value="2026-12" className="bg-brown-900 text-white">Desember 2026 (2026-12)</option>
              </select>
            </div>

            <button
              onClick={handleSyncFromTpsOas}
              disabled={isSyncing}
              className={`px-4 py-2 rounded-lg text-xs font-bold shadow-md transition-all flex items-center gap-2 ${isSyncing
                ? 'bg-amber-800 text-amber-200 cursor-not-allowed opacity-80'
                : 'bg-amber-500 hover:bg-amber-600 text-brown-950 active:scale-95'
                }`}
            >
              <span className={isSyncing ? 'animate-spin' : ''}>⚡</span>
              <span>{isSyncing ? 'Menarik Data...' : 'Tarik Data Mentah dari TPS & OAS'}</span>
            </button>
          </div>
        </div>
      </div>

      {syncMessage && (
        <div className={`p-4 rounded-lg text-sm flex items-center justify-between border shadow-sm animate-fade-in ${syncMessage.type === 'success'
          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
          : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}>
          <div className="flex items-center gap-2">
            <span>{syncMessage.type === 'success' ? '✅' : '⚠️'}</span>
            <p className="font-medium">{syncMessage.text}</p>
          </div>
          <button
            onClick={() => setSyncMessage(null)}
            className="text-xs font-bold text-gray-500 hover:text-gray-800 ml-4"
          >
            ✕
          </button>
        </div>
      )}

      {approvedCashier && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-lg flex items-center justify-between shadow-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <span className="text-xl">🎉</span>
            <p className="text-sm font-semibold">
              Bonus Employee of the Month berhasil disetujui untuk <strong>{approvedCashier}</strong>!
            </p>
          </div>
          <button
            onClick={() => setApprovedCashier(null)}
            className="text-xs text-emerald-700 hover:text-emerald-900 font-bold px-2 py-1"
          >
            Tutup
          </button>
        </div>
      )}

      {/* 1. Criteria & Weights Table */}
      <section className="bg-white rounded-xl shadow-sm border border-brown-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-brown-900">1. Criteria & Weights Table</h3>
            <p className="text-xs text-brown-500">Daftar kriteria baku, sumber data, dan bobot preferensi penilai</p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-brown-100 text-brown-800 rounded-full">
            Total Bobot: 1.00 (100%)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-brown-200 text-sm">
            <thead className="bg-brown-50 text-brown-700 uppercase text-xs font-semibold">
              <tr>
                <th className="px-4 py-3 text-left">Kode</th>
                <th className="px-4 py-3 text-left">Nama Kriteria</th>
                <th className="px-4 py-3 text-left">Sumber Data Terintegrasi</th>
                <th className="px-4 py-3 text-center">Tipe Kriteria</th>
                <th className="px-4 py-3 text-right">Bobot Desimal</th>
                <th className="px-4 py-3 text-right">Persentase</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brown-100">
              {criteria.map((c) => (
                <tr key={c.id} className="hover:bg-brown-50/60 transition-colors">
                  <td className="px-4 py-3 font-bold text-brown-900">{c.id}</td>
                  <td className="px-4 py-3 text-brown-800 font-medium">{c.name}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-amber-100/80 text-amber-900 border border-amber-200">
                      <span>{c.id === 'C1' ? '🛒' : c.id === 'C2' ? '⏱️' : c.id === 'C3' ? '⭐' : '📅'}</span>
                      {c.source || 'Modul MSI'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${c.type === 'benefit'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                        }`}
                    >
                      {c.type === 'benefit' ? 'Benefit (Maksimasi)' : 'Cost (Minimasi)'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-brown-800 font-semibold">{c.weight.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right text-brown-600">{(c.weight * 100).toFixed(0)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Keterangan Logika Kriteria */}
        <div className="mt-4 pt-4 border-t border-brown-100 grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-brown-700">
          <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200">
            <strong>C1 (Kuantitas Transaksi / Benefit):</strong> Semakin banyak transaksi selesai yang ditangani kasir, semakin tinggi skor kinerjanya.
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200">
            <strong>C2 (Rasio Tepat Waktu / Benefit):</strong> Semakin tinggi persentase kehadiran tepat waktu (<em>on-time</em>) di OAS, semakin tinggi skor kinerjanya.
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200">
            <strong>C3 (Sikap &amp; Pelayanan / Benefit):</strong> Semakin baik nilai penilaian sikap dan pelayanan dari manajer, semakin tinggi skor kinerjanya.
          </div>
          <div className="p-2.5 rounded-lg bg-rose-50/70 border border-rose-200">
            <strong>C4 (Frekuensi Izin/Cuti / Cost):</strong> Semakin kecil jumlah izin/cuti yang diajukan kasir, semakin tinggi skor kinerjanya.
          </div>
        </div>
      </section>

      {/* 2. Raw Evaluation Matrix */}
      <section className="bg-white rounded-xl shadow-sm border border-brown-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-2">
          <div>
            <h3 className="text-lg font-bold text-brown-900">2. Raw Evaluation Matrix (Nilai Mentah)</h3>
            <p className="text-xs text-brown-500">
              Nilai mentah kasir untuk masing-masing kriteria. Kolom bertanda <span className="text-emerald-700 font-semibold">Auto</span> terisi otomatis dari transaksi TPS & presensi/cuti OAS, dan nilai tetap dapat disesuaikan manajer (What-If simulation).
            </p>
          </div>
          <span className="text-xs text-brown-600 bg-brown-100 px-2.5 py-1 rounded-md font-mono self-start md:self-auto">
            Input Dinamis & Real-time
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-brown-200 text-sm">
            <thead className="bg-brown-50 text-brown-700 uppercase text-xs font-semibold">
              <tr>
                <th className="px-4 py-3 text-left">Nama Kasir</th>
                {criteria.map((c) => (
                  <th key={c.id} className="px-4 py-3 text-center">
                    <div>{c.id}</div>
                    <div className="text-[10px] font-normal text-brown-500 normal-case">
                      {c.name} ({c.type})
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-brown-100">
              {rawData.map((d) => (
                <tr key={d.id} className="hover:bg-brown-50/60 transition-colors">
                  <td className="px-4 py-3 font-bold text-brown-900 flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-brown-200 text-brown-800 font-bold flex items-center justify-center text-xs">
                      {d.name.charAt(d.name.length - 1) || 'K'}
                    </span>
                    <span>{d.name}</span>
                  </td>
                  {criteria.map((c) => {
                    const isCellAuto = d.isAuto && d.isAuto[c.id];
                    return (
                      <td key={c.id} className="px-4 py-2 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={d.scores[c.id]}
                            onChange={(e) => handleScoreChange(d.id, c.id, e.target.value)}
                            className="w-20 px-2 py-1 text-center font-mono text-sm border border-brown-300 rounded focus:ring-2 focus:ring-brown-500 focus:outline-none"
                          />
                          {isCellAuto ? (
                            <span
                              title="Data ditarik otomatis dari database TPS/OAS"
                              className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-1 py-0.5 rounded cursor-help"
                            >
                              Auto
                            </span>
                          ) : (
                            <span
                              title="Nilai input manual / evaluasi manajer"
                              className="text-[10px] bg-gray-100 text-gray-600 font-normal px-1 py-0.5 rounded"
                            >
                              Manual
                            </span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Normalized Matrix */}
      <section className="bg-white rounded-xl shadow-sm border border-brown-200 p-6">
        <div className="mb-4">
          <h3 className="text-lg font-bold text-brown-900">3. Normalized Matrix (Nilai Normalisasi R_ij)</h3>
          <p className="text-xs text-brown-500">
            Nilai mentah dinormalisasi menjadi rentang desimal 0-1 berdasarkan rumus:
            <span className="font-semibold text-brown-700 ml-1">Benefit = X_ij / Max(X_j)</span>,
            <span className="font-semibold text-brown-700 ml-1">Cost = Min(X_j) / X_ij</span>.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-brown-200 text-sm">
            <thead className="bg-brown-50 text-brown-700 uppercase text-xs font-semibold">
              <tr>
                <th className="px-4 py-3 text-left">Nama Kasir</th>
                {criteria.map((c) => (
                  <th key={c.id} className="px-4 py-3 text-center">
                    <div>{c.id} (R_ij)</div>
                    <div className="text-[10px] font-normal text-brown-500 normal-case">{c.type}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-brown-100">
              {normalizedData.map((d) => (
                <tr key={d.id} className="hover:bg-brown-50/60 transition-colors">
                  <td className="px-4 py-3 font-bold text-brown-900">{d.name}</td>
                  {criteria.map((c) => (
                    <td key={c.id} className="px-4 py-3 text-center font-mono font-semibold text-brown-800">
                      {d.normScores[c.id].toFixed(4)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Final Ranking (Leaderboard) */}
      <section className="bg-white rounded-xl shadow-sm border border-brown-200 p-6">
        <div className="mb-4">
          <h3 className="text-lg font-bold text-brown-900">4. Final Ranking (Leaderboard)</h3>
          <p className="text-xs text-brown-500">
            Perhitungan nilai preferensi akhir: V_i = ∑ (W_j × R_ij). Diurutkan dari skor tertinggi ke terendah.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-brown-200 text-sm">
            <thead className="bg-brown-50 text-brown-700 uppercase text-xs font-semibold">
              <tr>
                <th className="px-4 py-3 text-center w-24">Peringkat</th>
                <th className="px-4 py-3 text-left">Nama Kasir</th>
                <th className="px-4 py-3 text-center">Skor Akhir (V_i)</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-center w-40">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brown-100">
              {sortedData.map((d, idx) => {
                const isWinner = idx === 0;
                return (
                  <tr
                    key={d.id}
                    className={`transition-colors ${isWinner
                      ? 'bg-amber-50/80 border-l-4 border-amber-500 font-semibold'
                      : 'hover:bg-brown-50/60'
                      }`}
                  >
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {isWinner ? (
                          <span className="text-xl" title="Juara 1">🏆</span>
                        ) : (
                          <span className="w-6 h-6 rounded-full bg-brown-100 text-brown-700 inline-flex items-center justify-center text-xs font-bold">
                            #{idx + 1}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-brown-900 font-bold">
                      {d.name}
                      {isWinner && (
                        <span className="ml-2 text-xs text-amber-700 bg-amber-200/70 border border-amber-300 px-2 py-0.5 rounded-full">
                          Karyawan Terbaik (Juara 1)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-base font-extrabold text-brown-900">
                      {d.finalScore.toFixed(4)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {isWinner ? (
                        <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500 text-white shadow-sm">
                          Terpilih
                        </span>
                      ) : (
                        <span className="text-xs text-brown-400">Kandidat</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {isWinner ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
                          <span>📤</span>
                          Diusulkan ke Owner
                        </span>
                      ) : (
                        <span className="text-xs text-brown-400">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

