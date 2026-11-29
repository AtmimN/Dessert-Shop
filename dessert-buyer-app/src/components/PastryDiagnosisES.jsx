import React, { useState, useEffect } from 'react';
import { 
  fetchPastryFailures, 
  fetchFailureSymptoms, 
  diagnoseProductionFailureApi,
  fetchExpertSystemLogs 
} from '../services/api';

export default function PastryDiagnosisES({ user }) {
  const [failures, setFailures] = useState([]);
  const [selectedFailureId, setSelectedFailureId] = useState('');
  const [currentFailure, setCurrentFailure] = useState(null);
  const [symptoms, setSymptoms] = useState([]);
  const [checkedSymptoms, setCheckedSymptoms] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [loadingSymptoms, setLoadingSymptoms] = useState(false);
  const [diagnosing, setDiagnosing] = useState(false);
  
  const [diagnosisResult, setDiagnosisResult] = useState(null);
  const [logs, setLogs] = useState([]);
  const [activeTab, setActiveTab] = useState('diagnose'); // 'diagnose' | 'logs'
  const [error, setError] = useState(null);

  useEffect(() => {
    loadFailures();
  }, []);

  const loadFailures = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPastryFailures();
      setFailures(data || []);
      if (data && data.length > 0) {
        setSelectedFailureId(data[0].failure_id);
        loadSymptoms(data[0].failure_id);
      }
    } catch (err) {
      setError(err.message || 'Gagal memuat target kegagalan pastry.');
    } finally {
      setLoading(false);
    }
  };

  const loadSymptoms = async (failureId) => {
    if (!failureId) return;
    setLoadingSymptoms(true);
    setDiagnosisResult(null);
    setCheckedSymptoms([]);
    try {
      const res = await fetchFailureSymptoms(failureId);
      setCurrentFailure(res.failure);
      setSymptoms(res.symptoms || []);
    } catch (err) {
      setError(err.message || 'Gagal memuat gejala untuk masalah ini.');
    } finally {
      setLoadingSymptoms(false);
    }
  };

  const handleSelectFailure = (e) => {
    const fid = e.target.value;
    setSelectedFailureId(fid);
    loadSymptoms(fid);
  };

  const handleToggleSymptom = (code) => {
    setCheckedSymptoms(prev => 
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    );
  };

  const handleDiagnose = async () => {
    if (!selectedFailureId) return;
    setDiagnosing(true);
    setError(null);
    try {
      const res = await diagnoseProductionFailureApi(
        parseInt(selectedFailureId),
        checkedSymptoms,
        user?.user_id || null
      );
      setDiagnosisResult(res);
    } catch (err) {
      setError(err.message || 'Gagal melakukan diagnosis backward chaining.');
    } finally {
      setDiagnosing(false);
    }
  };

  const loadLogs = async () => {
    try {
      const data = await fetchExpertSystemLogs();
      setLogs(data || []);
    } catch (err) {
      console.warn('Gagal memuat log:', err);
    }
  };

  useEffect(() => {
    if (activeTab === 'logs') {
      loadLogs();
    }
  }, [activeTab]);

  return (
    <div className="space-y-6 p-1 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-stone-900 via-amber-950 to-stone-900 p-6 rounded-2xl text-white shadow-md border border-amber-900/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="bg-amber-600/90 text-white text-xs px-2.5 py-0.5 rounded-full font-bold shadow-sm">
                Expert System · Backward Chaining
              </span>
              <span className="text-xs text-amber-200/80">Head Pastry Chef Troubleshooting</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <span>🔬</span> Diagnosis Kegagalan Produksi Pastry
            </h2>
            <p className="text-sm text-stone-300 mt-1 max-w-2xl">
              Sistem pakar penalaran mundur (*backward chaining*): Mulai dari hipotesis masalah kue/pastry yang gagal, lacak mundur gejala proses adonan & oven, lalu dapatkan akar masalah dan panduan korektif presisi.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('diagnose')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'diagnose'
                  ? 'bg-amber-500 text-stone-950 shadow-md'
                  : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
              }`}
            >
              🛠️ Meja Diagnosis
            </button>
            <button
              onClick={() => setActiveTab('logs')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'logs'
                  ? 'bg-amber-500 text-stone-950 shadow-md'
                  : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
              }`}
            >
              📜 Log Konsultasi ({logs.length || '•'})
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-sm flex items-center justify-between">
          <p><span className="font-bold">Perhatian:</span> {error}</p>
          <button onClick={() => setError(null)} className="text-xs font-bold">✕</button>
        </div>
      )}

      {activeTab === 'diagnose' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Kolom Kiri: Form Hipotesis & Checklist Gejala (5 Kolom) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-2xl shadow-sm border border-brown-200 p-6 space-y-5">
              <div>
                <label className="block text-xs font-bold text-brown-800 uppercase tracking-wider mb-2">
                  1. Pilih Kasus / Sasaran Kegagalan (Goal Hypothesis)
                </label>
                <select
                  value={selectedFailureId}
                  onChange={handleSelectFailure}
                  disabled={loading}
                  className="w-full p-3 text-sm font-semibold border-2 border-brown-200 rounded-xl focus:border-amber-600 focus:outline-none bg-brown-50/50 text-brown-900"
                >
                  {failures.map(f => (
                    <option key={f.failure_id} value={f.failure_id}>
                      [{f.dessert_category}] {f.title}
                    </option>
                  ))}
                </select>
                {currentFailure && currentFailure.description && (
                  <p className="text-xs text-brown-500 mt-2 bg-amber-50/60 p-2.5 rounded-lg border border-amber-200/60">
                    ℹ️ <strong>Ciri Fisik:</strong> {currentFailure.description}
                  </p>
                )}
              </div>

              {/* Checklist Gejala */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-brown-800 uppercase tracking-wider">
                    2. Verifikasi Gejala Proses (Symptoms Trace)
                  </label>
                  <span className="text-[11px] text-amber-800 bg-amber-100 font-semibold px-2 py-0.5 rounded-full">
                    {checkedSymptoms.length} Terpilih
                  </span>
                </div>
                <p className="text-xs text-brown-500 mb-3">
                  Beri tanda centang pada setiap anomali yang terjadi selama proses pengadukan, pencampuran, resting, atau pemanggangan:
                </p>

                {loadingSymptoms ? (
                  <div className="py-8 text-center text-brown-400 text-xs animate-pulse">
                    Mengambil indikator gejala pakar...
                  </div>
                ) : symptoms.length === 0 ? (
                  <p className="text-xs text-brown-400 italic">Tidak ada pertanyaan gejala terdaftar.</p>
                ) : (
                  <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {symptoms.map(sym => {
                      const isChecked = checkedSymptoms.includes(sym.symptom_code);
                      return (
                        <label
                          key={sym.symptom_id}
                          className={`flex items-start gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                            isChecked
                              ? 'border-amber-600 bg-amber-50/80 shadow-xs'
                              : 'border-brown-200 hover:border-amber-300 bg-white'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleSymptom(sym.symptom_code)}
                            className="mt-0.5 h-4 w-4 rounded border-brown-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                          />
                          <span className={`text-xs leading-relaxed ${isChecked ? 'font-semibold text-brown-950' : 'text-brown-700'}`}>
                            {sym.question_text}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Tombol Lacak Akar Masalah */}
              <button
                type="button"
                onClick={handleDiagnose}
                disabled={diagnosing || checkedSymptoms.length === 0}
                className="w-full py-3.5 px-4 bg-amber-600 hover:bg-amber-700 disabled:bg-brown-200 disabled:text-brown-400 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-sm active:scale-98"
              >
                <span>🔍</span>
                {diagnosing ? 'Melacak Basis Pengetahuan...' : 'Lacak Akar Masalah (Backward Chain)'}
              </button>
            </div>
          </div>

          {/* Kolom Kanan: Hasil Diagnosis Akar Masalah & Tindakan Korektif (7 Kolom) */}
          <div className="lg:col-span-7 space-y-5">
            {diagnosisResult ? (
              <div className="bg-white rounded-2xl shadow-sm border border-brown-200 p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-brown-100 gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full uppercase tracking-wider">
                      Hasil Analisis Pakar Dapur
                    </span>
                    <h3 className="text-xl font-extrabold text-brown-900 mt-1.5">
                      {diagnosisResult.failure?.title}
                    </h3>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className={`inline-block text-xs font-bold px-3 py-1 rounded-full ${
                      diagnosisResult.total_roots_found > 0 
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                        : 'bg-rose-100 text-rose-800 border border-rose-300'
                    }`}>
                      {diagnosisResult.total_roots_found} Akar Masalah Terbukti
                    </span>
                  </div>
                </div>

                {diagnosisResult.diagnoses && diagnosisResult.diagnoses.length > 0 ? (
                  <div className="space-y-4">
                    {diagnosisResult.diagnoses.map((diag, idx) => (
                      <div 
                        key={diag.diagnosis_id}
                        className="p-5 rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-50/70 via-white to-orange-50/50 shadow-sm space-y-3.5"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-amber-700 text-white font-bold text-xs flex items-center justify-center">
                            #{idx + 1}
                          </span>
                          <h4 className="text-sm font-bold text-brown-950">
                            Gejala Terverifikasi: "{diag.symptom_description}"
                          </h4>
                        </div>

                        {/* Root Cause */}
                        <div className="p-3 bg-white rounded-xl border border-amber-200 text-xs">
                          <span className="font-bold text-rose-700 flex items-center gap-1 mb-1">
                            ⚠️ Akar Masalah (Root Cause):
                          </span>
                          <p className="text-brown-800 font-medium leading-relaxed">
                            {diag.root_cause}
                          </p>
                        </div>

                        {/* Action Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                          {/* Corrective Action */}
                          <div className="p-3 bg-emerald-50/80 rounded-xl border border-emerald-200 text-xs">
                            <span className="font-bold text-emerald-800 flex items-center gap-1 mb-1">
                              🔧 Tindakan Koreksi Langsung:
                            </span>
                            <p className="text-emerald-950 leading-relaxed">
                              {diag.corrective_action}
                            </p>
                          </div>

                          {/* Preventive Measure */}
                          <div className="p-3 bg-blue-50/80 rounded-xl border border-blue-200 text-xs">
                            <span className="font-bold text-blue-800 flex items-center gap-1 mb-1">
                              🛡️ Langkah Pencegahan Batch Selanjutnya:
                            </span>
                            <p className="text-blue-950 leading-relaxed">
                              {diag.preventive_measure}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center text-brown-500 bg-brown-50 rounded-2xl p-6">
                    <span className="text-3xl">🧐</span>
                    <h4 className="text-base font-bold text-brown-800 mt-2">Gejala Belum Cukup untuk Membuktikan Hipotesis</h4>
                    <p className="text-xs text-brown-500 mt-1 max-w-md mx-auto">
                      Gejala yang Anda centang belum memicu bukti kuat pada rule inferensi saat ini. Cobalah periksa kembali kondisi oven dan adonan di form sebelah kiri.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              /* State Kosong saat belum mendiagnosis */
              <div className="bg-white rounded-2xl shadow-sm border border-brown-200 p-12 text-center flex flex-col items-center justify-center min-h-[420px]">
                <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center text-3xl mb-4 shadow-inner">
                  🧪
                </div>
                <h3 className="text-lg font-bold text-brown-900">
                  Meja Diagnosis Siap Digunakan
                </h3>
                <p className="text-xs text-brown-500 max-w-sm mt-1.5 leading-relaxed">
                  Pilih jenis kegagalan di panel sebelah kiri, centang satu atau lebih gejala proses yang terjadi, lalu klik <strong>"Lacak Akar Masalah"</strong> untuk melihat rincian pemecahan masalah dari Head Baker.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab Riwayat Log Konsultasi */}
      {activeTab === 'logs' && (
        <div className="bg-white rounded-2xl shadow-sm border border-brown-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-brown-900">Histori Konsultasi & Diagnosis Sistem Pakar</h3>
              <p className="text-xs text-brown-500">Rekam jejak sesi tanya jawab pembeli (Forward Chaining) & diagnosis dapur (Backward Chaining)</p>
            </div>
            <button
              onClick={loadLogs}
              className="px-3 py-1.5 bg-brown-100 hover:bg-brown-200 text-brown-800 rounded-lg text-xs font-bold transition-colors"
            >
              🔄 Refresh
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs divide-y divide-brown-200">
              <thead className="bg-brown-50 text-brown-700 uppercase font-bold text-[10px]">
                <tr>
                  <th className="px-3 py-3 text-left">Waktu</th>
                  <th className="px-3 py-3 text-left">Modul Pakar</th>
                  <th className="px-3 py-3 text-left">Fakta Masukan (Input)</th>
                  <th className="px-3 py-3 text-left">Hasil Kesimpulan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brown-100">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-brown-400">
                      Belum ada log sesi konsultasi tercatat di database.
                    </td>
                  </tr>
                ) : (
                  logs.map(log => (
                    <tr key={log.log_id} className="hover:bg-brown-50/50">
                      <td className="px-3 py-3 text-brown-600 whitespace-nowrap">
                        {log.created_at ? new Date(log.created_at).toLocaleString('id-ID') : '-'}
                      </td>
                      <td className="px-3 py-3">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          log.consultation_type === 'menu_recommendation'
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-stone-100 text-stone-800 border border-stone-300'
                        }`}>
                          {log.consultation_type === 'menu_recommendation' ? '🍷 Sommelier Menu' : '🔬 Diagnosis Dapur'}
                        </span>
                      </td>
                      <td className="px-3 py-3 font-mono text-[11px] text-brown-800 max-w-xs truncate">
                        {JSON.stringify(log.input_data)}
                      </td>
                      <td className="px-3 py-3 text-brown-900 font-medium max-w-sm truncate">
                        {JSON.stringify(log.result_data)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

