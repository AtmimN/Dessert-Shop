import React, { useState, useEffect, useCallback } from 'react';
import {
  fetchIngredients, createIngredientApi, updateIngredientApi, deleteIngredientApi,
  fetchRecipes, upsertRecipeApi,
  fetchProductionDss, saveProductionRecommendations,
  fetchSavedRecommendations, updateRecommendationStatusApi
} from '../services/api';

// ─── Ikon SVG kecil ──────────────────────────────────────
const IconRefresh = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);
const IconSave = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
  </svg>
);
const IconPlus = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
  </svg>
);
const IconTrash = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);
const IconEdit = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
  </svg>
);

const STATUS_COLOR = {
  suggested: 'bg-gray-100 text-gray-700',
  approved:  'bg-blue-100 text-blue-800',
  in_baking: 'bg-amber-100 text-amber-800',
  done:      'bg-emerald-100 text-emerald-800',
};
const STATUS_LABEL = {
  suggested: 'Disarankan',
  approved:  'Disetujui',
  in_baking: 'Sedang Dipanggang',
  done:      'Selesai',
};
const NEXT_STATUS = {
  suggested: 'approved',
  approved:  'in_baking',
  in_baking: 'done',
};
const NEXT_LABEL = {
  suggested: '✅ Setujui',
  approved:  '🔥 Mulai Panggang',
  in_baking: '✔️ Tandai Selesai',
};

// ════════════════════════════════════════════════════════════
export default function ProductionDSS({ desserts = [] }) {
  const [tab, setTab] = useState('dss');           // 'dss' | 'ingredients' | 'recipes' | 'history'
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // DSS state
  const [dssData, setDssData] = useState([]);
  const [dssWeights, setDssWeights] = useState({});
  const [saving, setSaving] = useState(false);

  // Ingredients state
  const [ingredients, setIngredients] = useState([]);
  const [ingForm, setIngForm] = useState({ name:'', unit:'', current_stock:'', minimum_stock:'', cost_per_unit:'' });
  const [editingIngId, setEditingIngId] = useState(null);

  // Recipes state
  const [recipes, setRecipes] = useState([]);
  const [selectedDessertId, setSelectedDessertId] = useState('');
  const [recipeItems, setRecipeItems] = useState([{ ingredient_id:'', quantity_required:'' }]);

  // History state
  const [history, setHistory] = useState([]);

  // ── Toast helper ─────────────────────────────────────────
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Loaders ──────────────────────────────────────────────
  const loadDss = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchProductionDss();
      setDssData(res.data || []);
      setDssWeights(res.weights || {});
    } catch (e) { showToast(e.message, 'error'); }
    finally { setLoading(false); }
  }, []);

  const loadIngredients = useCallback(async () => {
    try {
      const data = await fetchIngredients();
      setIngredients(data);
    } catch (e) { showToast(e.message, 'error'); }
  }, []);

  const loadRecipes = useCallback(async () => {
    try {
      const data = await fetchRecipes();
      setRecipes(data);
    } catch (e) { showToast(e.message, 'error'); }
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      const data = await fetchSavedRecommendations();
      setHistory(data);
    } catch (e) { showToast(e.message, 'error'); }
  }, []);

  useEffect(() => {
    if (tab === 'dss') loadDss();
    else if (tab === 'ingredients') loadIngredients();
    else if (tab === 'recipes') { loadIngredients(); loadRecipes(); }
    else if (tab === 'history') loadHistory();
  }, [tab]);

  // ── DSS: Simpan rekomendasi ke DB ────────────────────────
  const handleSaveRecommendations = async () => {
    setSaving(true);
    try {
      const res = await saveProductionRecommendations();
      showToast(res.message);
    } catch (e) { showToast(e.message, 'error'); }
    finally { setSaving(false); }
  };

  // ── Ingredient CRUD ──────────────────────────────────────
  const resetIngForm = () => {
    setIngForm({ name:'', unit:'', current_stock:'', minimum_stock:'', cost_per_unit:'' });
    setEditingIngId(null);
  };

  const handleIngSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      name: ingForm.name,
      unit: ingForm.unit,
      current_stock: parseFloat(ingForm.current_stock),
      minimum_stock: parseFloat(ingForm.minimum_stock),
      cost_per_unit: parseFloat(ingForm.cost_per_unit),
    };
    try {
      if (editingIngId) {
        await updateIngredientApi(editingIngId, payload);
        showToast('Bahan baku berhasil diperbarui.');
      } else {
        await createIngredientApi(payload);
        showToast('Bahan baku berhasil ditambahkan.');
      }
      resetIngForm();
      await loadIngredients();
    } catch (e) { showToast(e.message, 'error'); }
  };

  const handleEditIng = (ing) => {
    setEditingIngId(ing.ingredient_id);
    setIngForm({
      name: ing.name, unit: ing.unit,
      current_stock: ing.current_stock,
      minimum_stock: ing.minimum_stock,
      cost_per_unit: ing.cost_per_unit,
    });
  };

  const handleDeleteIng = async (id) => {
    if (!window.confirm('Yakin ingin menghapus bahan baku ini?')) return;
    try {
      await deleteIngredientApi(id);
      showToast('Bahan baku dihapus.');
      await loadIngredients();
    } catch (e) { showToast(e.message, 'error'); }
  };

  // ── Recipe Editor ─────────────────────────────────────────
  const handleSaveRecipe = async (e) => {
    e.preventDefault();
    const items = recipeItems
      .filter(it => it.ingredient_id && it.quantity_required)
      .map(it => ({ ingredient_id: parseInt(it.ingredient_id), quantity_required: parseFloat(it.quantity_required) }));
    if (!selectedDessertId) return showToast('Pilih dessert terlebih dahulu.', 'error');
    if (items.length === 0) return showToast('Tambahkan minimal 1 bahan baku.', 'error');
    try {
      await upsertRecipeApi(parseInt(selectedDessertId), items);
      showToast('Resep berhasil disimpan.');
      await loadRecipes();
    } catch (e) { showToast(e.message, 'error'); }
  };

  const recipesByDessert = recipes.reduce((acc, r) => {
    if (!acc[r.dessert_id]) acc[r.dessert_id] = { dessert_name: r.dessert_name, items: [] };
    acc[r.dessert_id].items.push(r);
    return acc;
  }, {});

  // ── History: Update Status ────────────────────────────────
  const handleStatusUpdate = async (recId, newStatus) => {
    try {
      await updateRecommendationStatusApi(recId, newStatus);
      showToast(`Status berhasil diperbarui ke "${STATUS_LABEL[newStatus]}".`);
      await loadHistory();
    } catch (e) { showToast(e.message, 'error'); }
  };

  // ── Render ────────────────────────────────────────────────
  const tabs = [
    { id: 'dss',         label: '📊 Prioritas DSS' },
    { id: 'ingredients', label: '🧂 Bahan Baku' },
    { id: 'recipes',     label: '📋 Resep / BOM' },
    { id: 'history',     label: '📜 Histori Rekomendasi' },
  ];

  return (
    <div className="space-y-6 p-1">
      {/* ── Header ── */}
      <div className="bg-gradient-to-r from-brown-900 via-brown-800 to-brown-900 p-6 rounded-xl text-white shadow-md border border-brown-700">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-amber-700/80 text-amber-200 text-xs px-2.5 py-0.5 rounded-full font-semibold border border-amber-600">
                DSS SAW Method
              </span>
              <span className="text-xs text-brown-300">Production & Restocking</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              DSS Produksi & Restok Dessert
            </h2>
            <p className="text-sm text-brown-200 mt-1">
              Rekomendasi prioritas produksi berbasis 4 kriteria bisnis: kecepatan jual, margin profit, defisit stok, dan ketahanan produk.
            </p>
          </div>
        </div>
      </div>

      {/* ── Toast ── */}
      {toast && (
        <div className={`px-4 py-3 rounded-lg text-sm flex items-center justify-between border shadow-sm ${
          toast.type === 'error'
            ? 'bg-rose-50 border-rose-300 text-rose-800'
            : 'bg-emerald-50 border-emerald-300 text-emerald-900'
        }`}>
          <span>{toast.type === 'error' ? '⚠️' : '✅'} {toast.msg}</span>
          <button onClick={() => setToast(null)} className="ml-4 text-xs font-bold text-gray-500 hover:text-gray-800">✕</button>
        </div>
      )}

      {/* ── Tabs ── */}
      <div className="flex border-b border-brown-200 gap-1">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-medium rounded-t-lg border-b-2 transition-colors ${
              tab === t.id
                ? 'border-brown-700 text-brown-900 bg-white'
                : 'border-transparent text-brown-500 hover:text-brown-800 hover:bg-brown-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ════════════════════════════════════════
          TAB 1 — Prioritas DSS
      ════════════════════════════════════════ */}
      {tab === 'dss' && (
        <div className="space-y-5">
          {/* Bobot Kriteria */}
          <section className="bg-white rounded-xl shadow-sm border border-brown-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-brown-900">Bobot Kriteria SAW</h3>
                <p className="text-xs text-brown-500">Empat kriteria yang digunakan untuk menilai prioritas produksi tiap dessert.</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={loadDss}
                  disabled={loading}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-brown-100 hover:bg-brown-200 text-brown-800 text-xs font-semibold rounded-lg transition-colors"
                >
                  <IconRefresh />
                  {loading ? 'Menghitung...' : 'Hitung Ulang'}
                </button>
                <button
                  onClick={handleSaveRecommendations}
                  disabled={saving || dssData.length === 0}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50"
                >
                  <IconSave />
                  {saving ? 'Menyimpan...' : 'Simpan Rekomendasi'}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { code:'C1', label:'Kecepatan Jual', src:'TPS Transaksi', weight:35, color:'bg-blue-50 border-blue-200 text-blue-800', type:'Benefit' },
                { code:'C2', label:'Margin Profit', src:'Resep + Harga', weight:25, color:'bg-emerald-50 border-emerald-200 text-emerald-800', type:'Benefit' },
                { code:'C3', label:'Defisit Stok', src:'Katalog Stok', weight:25, color:'bg-amber-50 border-amber-200 text-amber-800', type:'Cost' },
                { code:'C4', label:'Ketahanan Produk', src:'Default 3 hari', weight:15, color:'bg-rose-50 border-rose-200 text-rose-800', type:'Cost' },
              ].map(c => (
                <div key={c.code} className={`rounded-lg border p-3 ${c.color}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-sm">{c.code}</span>
                    <span className="text-xs font-semibold">{c.weight}%</span>
                  </div>
                  <p className="text-xs font-semibold leading-tight">{c.label}</p>
                  <p className="text-[10px] mt-0.5 opacity-70">{c.type} · {c.src}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Tabel Prioritas */}
          <section className="bg-white rounded-xl shadow-sm border border-brown-200 p-5">
            <h3 className="text-base font-bold text-brown-900 mb-3">
              Matriks Prioritas Produksi
              {dssData.length > 0 && (
                <span className="ml-2 text-xs font-normal text-brown-500">(berdasarkan transaksi TPS 14 hari terakhir)</span>
              )}
            </h3>
            {loading ? (
              <div className="py-12 text-center text-brown-400 text-sm">Menghitung matriks DSS...</div>
            ) : dssData.length === 0 ? (
              <div className="py-12 text-center text-brown-400 text-sm">
                Belum ada data. Pastikan tabel desserts, transactions, dan dessert_recipes sudah terisi.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm divide-y divide-brown-200">
                  <thead className="bg-brown-50 text-brown-700 uppercase text-xs font-semibold">
                    <tr>
                      <th className="px-3 py-3 text-center w-12">Rank</th>
                      <th className="px-3 py-3 text-left">Dessert</th>
                      <th className="px-3 py-3 text-right">C1 Vel<br/><span className="normal-case font-normal text-brown-400">qty/hari</span></th>
                      <th className="px-3 py-3 text-right">C2 Margin<br/><span className="normal-case font-normal text-brown-400">%</span></th>
                      <th className="px-3 py-3 text-right">C3 Stok<br/><span className="normal-case font-normal text-brown-400">sisa</span></th>
                      <th className="px-3 py-3 text-right">HPP/unit<br/><span className="normal-case font-normal text-brown-400">Rp</span></th>
                      <th className="px-3 py-3 text-center">Skor V_i</th>
                      <th className="px-3 py-3 text-center">Rekomendasi<br/><span className="normal-case font-normal text-brown-400">Porsi</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brown-100">
                    {dssData.map((d) => {
                      const isTop = d.rank === 1;
                      const isLowStock = d.stock <= 5;
                      return (
                        <tr key={d.dessert_id}
                          className={`transition-colors ${isTop ? 'bg-amber-50/80 border-l-4 border-amber-500' : 'hover:bg-brown-50/60'}`}
                        >
                          <td className="px-3 py-3 text-center">
                            {isTop
                              ? <span className="text-xl" title="Prioritas Tertinggi">🥇</span>
                              : <span className="w-6 h-6 rounded-full bg-brown-100 text-brown-700 inline-flex items-center justify-center text-xs font-bold">#{d.rank}</span>
                            }
                          </td>
                          <td className="px-3 py-3 font-semibold text-brown-900">
                            {d.dessert_name}
                            {isLowStock && (
                              <span className="ml-2 text-[10px] bg-rose-100 text-rose-700 border border-rose-200 px-1.5 py-0.5 rounded-full font-semibold">
                                ⚠ Stok Rendah
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right font-mono">{d.avg_qty_per_day}</td>
                          <td className="px-3 py-3 text-right font-mono">{d.profit_margin_pct}%</td>
                          <td className={`px-3 py-3 text-right font-mono ${isLowStock ? 'text-rose-700 font-bold' : ''}`}>{d.stock}</td>
                          <td className="px-3 py-3 text-right font-mono text-xs">
                            {d.hpp_per_unit > 0 ? `Rp ${d.hpp_per_unit.toLocaleString('id-ID')}` : <span className="text-brown-300">–</span>}
                          </td>
                          <td className="px-3 py-3 text-center font-extrabold font-mono text-brown-900">
                            {d.priority_score.toFixed(4)}
                          </td>
                          <td className="px-3 py-3 text-center">
                            <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold shadow-sm ${
                              isTop ? 'bg-amber-500 text-white' : 'bg-brown-100 text-brown-700'
                            }`}>
                              {d.recommended_batch} porsi
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ════════════════════════════════════════
          TAB 2 — Bahan Baku
      ════════════════════════════════════════ */}
      {tab === 'ingredients' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Form */}
          <section className="bg-white rounded-xl shadow-sm border border-brown-200 p-5 h-fit">
            <h3 className="text-base font-bold text-brown-900 mb-4">
              {editingIngId ? '✏️ Edit Bahan Baku' : '➕ Tambah Bahan Baku'}
            </h3>
            <form onSubmit={handleIngSubmit} className="space-y-3">
              {[
                { key:'name', label:'Nama Bahan', placeholder:'cth: Dark Chocolate 70%', type:'text' },
                { key:'unit', label:'Satuan', placeholder:'cth: gram, ml, pcs', type:'text' },
                { key:'current_stock', label:'Stok Saat Ini', placeholder:'cth: 1000', type:'number' },
                { key:'minimum_stock', label:'Batas Aman (Reorder Point)', placeholder:'cth: 200', type:'number' },
                { key:'cost_per_unit', label:'Harga per Satuan (Rp)', placeholder:'cth: 150', type:'number' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-brown-700 mb-1">{f.label}</label>
                  <input
                    type={f.type}
                    value={ingForm[f.key]}
                    onChange={e => setIngForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    required
                    min={f.type === 'number' ? '0' : undefined}
                    step={f.type === 'number' ? 'any' : undefined}
                    className="w-full px-3 py-2 text-sm border border-brown-300 rounded-lg focus:ring-2 focus:ring-brown-500 focus:outline-none"
                  />
                </div>
              ))}
              <div className="flex gap-2 pt-1">
                <button type="submit"
                  className="flex-1 bg-brown-800 hover:bg-brown-900 text-white py-2 px-3 rounded-lg text-sm font-semibold transition-colors">
                  {editingIngId ? 'Simpan Perubahan' : 'Tambah'}
                </button>
                {editingIngId && (
                  <button type="button" onClick={resetIngForm}
                    className="px-3 py-2 bg-gray-200 hover:bg-gray-300 text-brown-800 rounded-lg text-sm font-semibold transition-colors">
                    Batal
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* Table */}
          <section className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-brown-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-brown-900">Daftar Bahan Baku</h3>
              <button onClick={loadIngredients}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-brown-100 hover:bg-brown-200 text-brown-800 text-xs font-semibold rounded-lg transition-colors">
                <IconRefresh /> Refresh
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm divide-y divide-brown-200">
                <thead className="bg-brown-50 text-brown-700 uppercase text-xs font-semibold">
                  <tr>
                    <th className="px-3 py-3 text-left">Nama</th>
                    <th className="px-3 py-3 text-center">Satuan</th>
                    <th className="px-3 py-3 text-right">Stok</th>
                    <th className="px-3 py-3 text-right">Min Aman</th>
                    <th className="px-3 py-3 text-right">Harga/Sat</th>
                    <th className="px-3 py-3 text-center">Status</th>
                    <th className="px-3 py-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brown-100">
                  {ingredients.length === 0 ? (
                    <tr><td colSpan={7} className="py-8 text-center text-brown-400 text-xs">Belum ada bahan baku. Tambahkan di form kiri.</td></tr>
                  ) : ingredients.map(ing => {
                    const needsRestock = ing.current_stock <= ing.minimum_stock;
                    return (
                      <tr key={ing.ingredient_id} className={`transition-colors ${needsRestock ? 'bg-rose-50/60' : 'hover:bg-brown-50/60'}`}>
                        <td className="px-3 py-2.5 font-medium text-brown-900">{ing.name}</td>
                        <td className="px-3 py-2.5 text-center text-brown-600">{ing.unit}</td>
                        <td className={`px-3 py-2.5 text-right font-mono font-semibold ${needsRestock ? 'text-rose-700' : 'text-brown-800'}`}>
                          {Number(ing.current_stock).toLocaleString('id-ID')}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-brown-500">{Number(ing.minimum_stock).toLocaleString('id-ID')}</td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs text-brown-600">
                          Rp {Number(ing.cost_per_unit).toLocaleString('id-ID')}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          {needsRestock
                            ? <span className="inline-block px-2 py-0.5 rounded-full text-xs bg-rose-100 text-rose-700 font-semibold border border-rose-200">⚠ Restock!</span>
                            : <span className="inline-block px-2 py-0.5 rounded-full text-xs bg-emerald-100 text-emerald-700 font-semibold border border-emerald-200">✓ Aman</span>
                          }
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button onClick={() => handleEditIng(ing)}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors" title="Edit">
                              <IconEdit />
                            </button>
                            <button onClick={() => handleDeleteIng(ing.ingredient_id)}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded transition-colors" title="Hapus">
                              <IconTrash />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ════════════════════════════════════════
          TAB 3 — Resep / BOM
      ════════════════════════════════════════ */}
      {tab === 'recipes' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Recipe Editor */}
          <section className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-brown-200 p-5 h-fit">
            <h3 className="text-base font-bold text-brown-900 mb-4">✏️ Editor Resep Dessert</h3>
            <form onSubmit={handleSaveRecipe} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-brown-700 mb-1">Pilih Dessert</label>
                <select
                  value={selectedDessertId}
                  onChange={e => setSelectedDessertId(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-brown-300 rounded-lg focus:ring-2 focus:ring-brown-500 focus:outline-none"
                >
                  <option value="">-- Pilih dessert --</option>
                  {desserts.map(d => <option key={d.dessert_id} value={d.dessert_id}>{d.name}</option>)}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-brown-700">Bahan Baku (per 1 porsi)</label>
                  <button type="button"
                    onClick={() => setRecipeItems(prev => [...prev, { ingredient_id:'', quantity_required:'' }])}
                    className="flex items-center gap-1 text-xs text-brown-700 hover:text-brown-900 font-semibold">
                    <IconPlus /> Tambah Baris
                  </button>
                </div>
                <div className="space-y-2">
                  {recipeItems.map((item, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <select
                        value={item.ingredient_id}
                        onChange={e => {
                          const updated = [...recipeItems];
                          updated[idx].ingredient_id = e.target.value;
                          setRecipeItems(updated);
                        }}
                        className="flex-1 px-2 py-1.5 text-xs border border-brown-300 rounded focus:ring-1 focus:ring-brown-500 focus:outline-none"
                      >
                        <option value="">-- Bahan --</option>
                        {ingredients.map(i => <option key={i.ingredient_id} value={i.ingredient_id}>{i.name} ({i.unit})</option>)}
                      </select>
                      <input
                        type="number" min="0" step="any"
                        placeholder="Qty"
                        value={item.quantity_required}
                        onChange={e => {
                          const updated = [...recipeItems];
                          updated[idx].quantity_required = e.target.value;
                          setRecipeItems(updated);
                        }}
                        className="w-20 px-2 py-1.5 text-xs text-center border border-brown-300 rounded focus:ring-1 focus:ring-brown-500 focus:outline-none"
                      />
                      {recipeItems.length > 1 && (
                        <button type="button"
                          onClick={() => setRecipeItems(prev => prev.filter((_, i) => i !== idx))}
                          className="text-rose-500 hover:text-rose-700 p-1">
                          <IconTrash />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <button type="submit"
                className="w-full bg-brown-800 hover:bg-brown-900 text-white py-2 px-3 rounded-lg text-sm font-semibold transition-colors">
                Simpan Resep
              </button>
            </form>
          </section>

          {/* Recipe List */}
          <section className="lg:col-span-3 bg-white rounded-xl shadow-sm border border-brown-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-brown-900">Resep Tersimpan</h3>
              <button onClick={() => { loadIngredients(); loadRecipes(); }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-brown-100 hover:bg-brown-200 text-brown-800 text-xs font-semibold rounded-lg transition-colors">
                <IconRefresh /> Refresh
              </button>
            </div>
            {Object.entries(recipesByDessert).length === 0 ? (
              <div className="py-8 text-center text-brown-400 text-xs">Belum ada resep. Tambahkan melalui editor di sebelah kiri.</div>
            ) : (
              <div className="space-y-3">
                {Object.entries(recipesByDessert).map(([dessertId, { dessert_name, items }]) => (
                  <div key={dessertId} className="border border-brown-200 rounded-lg overflow-hidden">
                    <div className="bg-brown-100 px-4 py-2 flex items-center justify-between">
                      <span className="font-semibold text-sm text-brown-900">🍰 {dessert_name}</span>
                      <span className="text-xs text-brown-500">{items.length} bahan</span>
                    </div>
                    <table className="min-w-full text-xs">
                      <thead className="bg-brown-50 text-brown-600 uppercase text-[10px] font-semibold">
                        <tr>
                          <th className="px-3 py-2 text-left">Bahan</th>
                          <th className="px-3 py-2 text-right">Qty / Porsi</th>
                          <th className="px-3 py-2 text-right">Stok Bahan</th>
                          <th className="px-3 py-2 text-center">Cukup?</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brown-100">
                        {items.map(it => (
                          <tr key={it.recipe_id} className="hover:bg-brown-50/60">
                            <td className="px-3 py-2 text-brown-800">{it.ingredient_name} <span className="text-brown-400">({it.unit})</span></td>
                            <td className="px-3 py-2 text-right font-mono">{it.quantity_required}</td>
                            <td className="px-3 py-2 text-right font-mono text-brown-600">{Number(it.current_stock).toLocaleString('id-ID')}</td>
                            <td className="px-3 py-2 text-center">
                              {it.is_stock_sufficient
                                ? <span className="text-emerald-600">✓</span>
                                : <span className="text-rose-600 font-bold">✗</span>
                              }
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ════════════════════════════════════════
          TAB 4 — Histori Rekomendasi
      ════════════════════════════════════════ */}
      {tab === 'history' && (
        <section className="bg-white rounded-xl shadow-sm border border-brown-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-brown-900">Histori Rekomendasi Produksi</h3>
              <p className="text-xs text-brown-500 mt-0.5">
                Pantau dan perbarui status produksi. Saat ditandai <strong>Selesai</strong>, stok bahan baku akan otomatis dipotong dan stok dessert bertambah.
              </p>
            </div>
            <button onClick={loadHistory}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-brown-100 hover:bg-brown-200 text-brown-800 text-xs font-semibold rounded-lg transition-colors">
              <IconRefresh /> Refresh
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm divide-y divide-brown-200">
              <thead className="bg-brown-50 text-brown-700 uppercase text-xs font-semibold">
                <tr>
                  <th className="px-3 py-3 text-left">Tanggal</th>
                  <th className="px-3 py-3 text-left">Dessert</th>
                  <th className="px-3 py-3 text-center">Skor Prioritas</th>
                  <th className="px-3 py-3 text-center">Batch (porsi)</th>
                  <th className="px-3 py-3 text-center">Bahan Cukup?</th>
                  <th className="px-3 py-3 text-center">Status</th>
                  <th className="px-3 py-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brown-100">
                {history.length === 0 ? (
                  <tr><td colSpan={7} className="py-10 text-center text-brown-400 text-xs">
                    Belum ada histori. Simpan rekomendasi dari tab "Prioritas DSS" terlebih dahulu.
                  </td></tr>
                ) : history.map(h => (
                  <tr key={h.recommendation_id} className="hover:bg-brown-50/60 transition-colors">
                    <td className="px-3 py-3 text-brown-700 text-xs">{h.recommendation_date}</td>
                    <td className="px-3 py-3 font-semibold text-brown-900">{h.dessert_name}</td>
                    <td className="px-3 py-3 text-center font-mono font-bold text-brown-800">{Number(h.priority_score).toFixed(4)}</td>
                    <td className="px-3 py-3 text-center font-semibold text-brown-800">{h.recommended_batch}</td>
                    <td className="px-3 py-3 text-center">
                      {h.is_ingredients_sufficient
                        ? <span className="text-emerald-600 font-semibold text-xs">✓ Cukup</span>
                        : <span className="text-rose-600 font-semibold text-xs">✗ Kurang</span>
                      }
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_COLOR[h.status]}`}>
                        {STATUS_LABEL[h.status]}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      {NEXT_STATUS[h.status] ? (
                        <button
                          onClick={() => handleStatusUpdate(h.recommendation_id, NEXT_STATUS[h.status])}
                          className="px-2.5 py-1 bg-brown-800 hover:bg-brown-900 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                        >
                          {NEXT_LABEL[h.status]}
                        </button>
                      ) : (
                        <span className="text-xs text-emerald-600 font-semibold">🎉 Done</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

