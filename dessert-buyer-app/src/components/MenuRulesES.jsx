import { useState, useEffect } from 'react';
import {
  fetchMenuConsultantQuestions,
  fetchMenuRules,
  createMenuRuleApi,
  updateMenuRuleApi,
  deleteMenuRuleApi,
  createMenuOptionApi,
  fetchExpertSystemLogs
} from '../services/api';

export default function MenuRulesES({ desserts = [] }) {
  const [activeTab, setActiveTab] = useState('rules'); // 'rules' | 'options' | 'logs'
  const [rules, setRules] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form state for Add/Edit Rule
  const [editingRuleId, setEditingRuleId] = useState(null);
  const [ruleName, setRuleName] = useState('');
  const [dessertId, setDessertId] = useState('');
  const [selectedFacts, setSelectedFacts] = useState({});
  const [reasoning, setReasoning] = useState('');
  const [confidenceScore, setConfidenceScore] = useState('0.95');
  const [savingRule, setSavingRule] = useState(false);

  // Form state for Add Option
  const [optQuestionId, setOptQuestionId] = useState('');
  const [optLabel, setOptLabel] = useState('');
  const [optFactValue, setOptFactValue] = useState('');
  const [savingOpt, setSavingOpt] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [rulesData, questionsData, logsData] = await Promise.all([
        fetchMenuRules(),
        fetchMenuConsultantQuestions(),
        fetchExpertSystemLogs()
      ]);
      setRules(rulesData || []);
      setQuestions(questionsData || []);
      setLogs((logsData || []).filter(l => l.consultation_type === 'menu_recommendation'));
      if (desserts.length > 0 && !dessertId) {
        setDessertId(String(desserts[0].dessert_id));
      }
      if (questionsData && questionsData.length > 0 && !optQuestionId) {
        setOptQuestionId(String(questionsData[0].question_id));
      }
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memuat data Expert System.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const resetForm = () => {
    setEditingRuleId(null);
    setRuleName('');
    setDessertId(desserts.length > 0 ? String(desserts[0].dessert_id) : '');
    setSelectedFacts({});
    setReasoning('');
    setConfidenceScore('0.95');
  };

  const handleFactChange = (factKey, factValue) => {
    setSelectedFacts(prev => {
      const next = { ...prev };
      if (!factValue) {
        delete next[factKey];
      } else {
        next[factKey] = factValue;
      }
      return next;
    });
  };

  const handleRuleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (Object.keys(selectedFacts).length === 0) {
      setErrorMsg('Pilih minimal satu syarat fakta (Alergi, Rasa, atau Tekstur/Suhu).');
      return;
    }

    setSavingRule(true);
    try {
      const payload = {
        rule_name: ruleName.trim(),
        dessert_id: Number(dessertId),
        required_facts: selectedFacts,
        reasoning: reasoning.trim(),
        confidence_score: Number(confidenceScore)
      };

      if (editingRuleId) {
        const res = await updateMenuRuleApi(editingRuleId, payload);
        setSuccessMsg(res.message || 'Rule berhasil diperbarui.');
      } else {
        const res = await createMenuRuleApi(payload);
        setSuccessMsg(res.message || 'Rule baru berhasil ditambahkan.');
      }
      resetForm();
      await loadAll();
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menyimpan rule.');
    } finally {
      setSavingRule(false);
    }
  };

  const handleEditRule = (rule) => {
    setEditingRuleId(rule.rule_id);
    setRuleName(rule.rule_name);
    setDessertId(String(rule.dessert_id));
    setSelectedFacts(rule.required_facts || {});
    setReasoning(rule.reasoning || '');
    setConfidenceScore(String(rule.confidence_score ?? 0.95));
    setActiveTab('rules');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteRule = async (ruleId, name) => {
    if (!window.confirm(`Hapus rule "${name}"?`)) return;
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await deleteMenuRuleApi(ruleId);
      setSuccessMsg(res.message || 'Rule berhasil dihapus.');
      if (editingRuleId === ruleId) resetForm();
      await loadAll();
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menghapus rule.');
    }
  };

  const handleOptionSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    const q = questions.find(item => String(item.question_id) === String(optQuestionId));
    const factKey = q?.options?.[0]?.fact_key || (q?.question_code === 'allergy_nut' ? 'nut_free' : q?.question_code === 'flavor_pref' ? 'flavor' : 'serving');

    setSavingOpt(true);
    try {
      const res = await createMenuOptionApi({
        question_id: Number(optQuestionId),
        option_label: optLabel.trim(),
        fact_key: factKey,
        fact_value: optFactValue.trim().toLowerCase().replace(/\s+/g, '_')
      });
      setSuccessMsg(res.message || 'Opsi pertanyaan berhasil ditambahkan.');
      setOptLabel('');
      setOptFactValue('');
      await loadAll();
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menambahkan opsi.');
    } finally {
      setSavingOpt(false);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-brown-900 to-amber-900 text-white rounded-2xl p-6 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold flex items-center gap-2">
              <span>🍷</span>
              <span>Kelola Rules Expert System (Sommelier Pembeli)</span>
            </h2>
            <p className="text-sm text-brown-200 mt-1">
              Kelola basis aturan <strong>Forward Chaining</strong> (IF-THEN) untuk fitur rekomendasi <em>&ldquo;Tanya Sommelier&rdquo;</em> pada halaman pembeli.
            </p>
          </div>
          <div className="text-xs bg-brown-950/50 border border-brown-700 px-3 py-2 rounded-xl">
            Total Rules Aktif: <strong className="text-amber-300">{rules.length}</strong>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-brown-200 pb-2">
        <button
          onClick={() => setActiveTab('rules')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
            activeTab === 'rules'
              ? 'bg-brown-800 text-white shadow-sm'
              : 'bg-white text-brown-700 border border-brown-200 hover:bg-brown-100'
          }`}
        >
          📋 Kelola Rules ({rules.length})
        </button>
        <button
          onClick={() => setActiveTab('options')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
            activeTab === 'options'
              ? 'bg-brown-800 text-white shadow-sm'
              : 'bg-white text-brown-700 border border-brown-200 hover:bg-brown-100'
          }`}
        >
          🧩 Opsi Pertanyaan Sommelier
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
            activeTab === 'logs'
              ? 'bg-brown-800 text-white shadow-sm'
              : 'bg-white text-brown-700 border border-brown-200 hover:bg-brown-100'
          }`}
        >
          📜 Riwayat Konsultasi Pembeli ({logs.length})
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-300 text-red-800 rounded-xl text-sm flex justify-between items-center">
          <span>❌ {errorMsg}</span>
          <button onClick={() => setErrorMsg('')} className="font-bold">✕</button>
        </div>
      )}
      {successMsg && (
        <div className="p-4 bg-green-50 border border-green-300 text-green-800 rounded-xl text-sm flex justify-between items-center">
          <span>✅ {successMsg}</span>
          <button onClick={() => setSuccessMsg('')} className="font-bold">✕</button>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-brown-200 text-brown-600">
          Memuat basis pengetahuan Expert System...
        </div>
      ) : (
        <>
          {/* TAB 1: KELOLA RULES */}
          {activeTab === 'rules' && (
            <div className="space-y-6">
              {/* Form Add / Edit Rule */}
              <form onSubmit={handleRuleSubmit} className="bg-white rounded-2xl p-6 border border-brown-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-brown-100 pb-3">
                  <h3 className="text-base font-extrabold text-brown-900">
                    {editingRuleId ? `Edit Rule #${editingRuleId}` : 'Tambah Rule Rekomendasi Baru'}
                  </h3>
                  {editingRuleId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="text-xs font-bold text-brown-600 hover:text-brown-900 underline"
                    >
                      Batal Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <label className="block text-xs font-bold text-brown-700 mb-1">Nama Rule</label>
                    <input
                      type="text"
                      required
                      value={ruleName}
                      onChange={(e) => setRuleName(e.target.value)}
                      placeholder="Contoh: Rule Oreo Dessert Box"
                      className="w-full border border-brown-300 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-brown-700 mb-1">Target Dessert (THEN)</label>
                    <select
                      required
                      value={dessertId}
                      onChange={(e) => setDessertId(e.target.value)}
                      className="w-full border border-brown-300 rounded-xl p-2.5 text-sm bg-brown-50/40 focus:ring-2 focus:ring-amber-500"
                    >
                      {desserts.map(d => (
                        <option key={d.dessert_id} value={d.dessert_id}>
                          {d.name} (Rp {Number(d.price).toLocaleString('id-ID')})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-brown-700 mb-1">Confidence Score (0.10 – 1.00)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.10"
                      max="1.00"
                      required
                      value={confidenceScore}
                      onChange={(e) => setConfidenceScore(e.target.value)}
                      className="w-full border border-brown-300 rounded-xl p-2.5 text-sm font-mono focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                {/* Dynamic Premis / IF Conditions */}
                <div className="bg-brown-50/60 p-4 rounded-xl border border-brown-200 space-y-3">
                  <div className="text-xs font-extrabold text-brown-800 uppercase tracking-wider">
                    Syarat Fakta / Premis (IF) — Pilih kondisi yang harus terpenuhi
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {questions.map(q => {
                      const factKey = q.options?.[0]?.fact_key;
                      if (!factKey) return null;
                      return (
                        <div key={q.question_id}>
                          <label className="block text-xs font-bold text-brown-700 mb-1">
                            {q.question_code} ({factKey})
                          </label>
                          <select
                            value={selectedFacts[factKey] || ''}
                            onChange={(e) => handleFactChange(factKey, e.target.value)}
                            className="w-full border border-brown-300 rounded-lg p-2 text-xs bg-white"
                          >
                            <option value="">-- Tidak disyaratkan (Bebas) --</option>
                            {q.options.map(opt => (
                              <option key={opt.option_id} value={opt.fact_value}>
                                {opt.fact_value} — {opt.option_label}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-brown-700 mb-1">Penjelasan Pakar Sommelier (Reasoning)</label>
                  <textarea
                    rows={2}
                    required
                    value={reasoning}
                    onChange={(e) => setReasoning(e.target.value)}
                    placeholder="Jelaskan mengapa dessert ini direkomendasikan ketika kondisi di atas terpenuhi..."
                    className="w-full border border-brown-300 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingRule}
                    className="px-5 py-2.5 bg-brown-800 hover:bg-brown-900 disabled:bg-brown-400 text-white text-xs font-bold rounded-xl shadow transition-colors"
                  >
                    {savingRule ? 'Menyimpan...' : editingRuleId ? 'Simpan Perubahan Rule' : '+ Tambah Rule'}
                  </button>
                </div>
              </form>

              {/* Rules List Table */}
              <div className="bg-white rounded-2xl border border-brown-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 bg-brown-50 border-b border-brown-200">
                  <h3 className="font-bold text-brown-900 text-sm">Daftar Aturan Forward Chaining (es_menu_rules)</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-brown-100/70 text-brown-800 uppercase font-bold">
                      <tr>
                        <th className="px-4 py-3">Rule</th>
                        <th className="px-4 py-3">Syarat Fakta (IF)</th>
                        <th className="px-4 py-3">Rekomendasi (THEN)</th>
                        <th className="px-4 py-3 text-center">CF</th>
                        <th className="px-4 py-3">Reasoning</th>
                        <th className="px-4 py-3 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brown-100">
                      {rules.map(r => (
                        <tr key={r.rule_id} className="hover:bg-brown-50/50">
                          <td className="px-4 py-3 font-bold text-brown-900 whitespace-nowrap">
                            #{r.rule_id} {r.rule_name}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1">
                              {Object.entries(r.required_facts || {}).map(([k, v]) => (
                                <span key={k} className="px-2 py-0.5 bg-amber-50 text-amber-900 border border-amber-200 rounded font-mono text-[11px]">
                                  {k}={v}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-semibold text-brown-900 whitespace-nowrap">
                            {r.dessert_name}
                          </td>
                          <td className="px-4 py-3 text-center font-mono font-bold text-green-700">
                            {Math.round(Number(r.confidence_score) * 100)}%
                          </td>
                          <td className="px-4 py-3 text-brown-600 max-w-xs">
                            {r.reasoning}
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap space-x-2">
                            <button
                              onClick={() => handleEditRule(r)}
                              className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold rounded-lg"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteRule(r.rule_id, r.rule_name)}
                              className="px-2.5 py-1 bg-red-100 hover:bg-red-200 text-red-800 font-bold rounded-lg"
                            >
                              Hapus
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: OPSI PERTANYAAN */}
          {activeTab === 'options' && (
            <div className="space-y-6">
              <form onSubmit={handleOptionSubmit} className="bg-white rounded-2xl p-6 border border-brown-200 shadow-sm space-y-4">
                <h3 className="text-base font-extrabold text-brown-900">Tambah Opsi Jawaban Baru untuk Pembeli</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-brown-700 mb-1">Pertanyaan</label>
                    <select
                      value={optQuestionId}
                      onChange={(e) => setOptQuestionId(e.target.value)}
                      className="w-full border border-brown-300 rounded-xl p-2.5 text-xs bg-brown-50/40"
                    >
                      {questions.map(q => (
                        <option key={q.question_id} value={q.question_id}>
                          Step {q.step_order}: {q.question_text}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-brown-700 mb-1">Label Pilihan (Tampil di Pembeli)</label>
                    <input
                      type="text"
                      required
                      value={optLabel}
                      onChange={(e) => setOptLabel(e.target.value)}
                      placeholder="Contoh: Pandan Harum & Tradisional"
                      className="w-full border border-brown-300 rounded-xl p-2.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-brown-700 mb-1">Nilai Fakta (fact_value)</label>
                    <input
                      type="text"
                      required
                      value={optFactValue}
                      onChange={(e) => setOptFactValue(e.target.value)}
                      placeholder="Contoh: pandan"
                      className="w-full border border-brown-300 rounded-xl p-2.5 text-xs font-mono"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingOpt}
                    className="px-5 py-2 bg-brown-800 hover:bg-brown-900 text-white text-xs font-bold rounded-xl shadow"
                  >
                    {savingOpt ? 'Menambahkan...' : '+ Tambah Opsi'}
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {questions.map(q => (
                  <div key={q.question_id} className="bg-white rounded-2xl p-5 border border-brown-200 shadow-sm space-y-3">
                    <div className="text-xs font-extrabold text-amber-800 uppercase">Step {q.step_order} — {q.question_code}</div>
                    <h4 className="font-bold text-brown-900 text-sm">{q.question_text}</h4>
                    <ul className="space-y-1.5 text-xs">
                      {(q.options || []).map(opt => (
                        <li key={opt.option_id} className="p-2 bg-brown-50 rounded-lg border border-brown-100 flex justify-between gap-2">
                          <span className="text-brown-800">{opt.option_label}</span>
                          <span className="font-mono font-bold text-amber-900">{opt.fact_value}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: LOG KONSULTASI */}
          {activeTab === 'logs' && (
            <div className="bg-white rounded-2xl border border-brown-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-brown-50 border-b border-brown-200">
                <h3 className="font-bold text-brown-900 text-sm">Riwayat Konsultasi Menu Pembeli (Forward Chaining)</h3>
              </div>
              {logs.length === 0 ? (
                <div className="p-10 text-center text-brown-500 text-sm">Belum ada riwayat konsultasi pembeli.</div>
              ) : (
                <div className="divide-y divide-brown-100">
                  {logs.map(log => (
                    <div key={log.log_id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-brown-900">
                          Log #{log.log_id} • {log.created_at}
                        </div>
                        <div className="text-brown-600 mt-1">
                          Fakta Input: <code className="bg-brown-50 px-1.5 py-0.5 rounded">{JSON.stringify(log.input_data)}</code>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="px-2.5 py-1 bg-green-50 text-green-800 border border-green-200 rounded-lg font-semibold">
                          Rekomendasi: {(log.result_data?.recommended || []).join(', ') || '-'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
