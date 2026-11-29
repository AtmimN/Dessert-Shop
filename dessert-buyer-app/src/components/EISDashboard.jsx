import { useState, useEffect } from 'react';
import {
  fetchEISDashboard,
  fetchEISRevenueTrend,
  fetchEISAlerts,
  resolveEISAlertApi,
  createEISAlertApi,
  fetchEISScorecard,
  saveEISKPITargetApi,
  fetchEISProfitEstimator
} from '../services/api';

export default function EISDashboard({ user }) {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState('cockpit'); // 'cockpit' | 'alerts' | 'scorecard' | 'profit'

  // Period state
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [availablePeriods, setAvailablePeriods] = useState([]);

  // Data states
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Tab 1: Cockpit & Trend
  const [dashboardData, setDashboardData] = useState(null);
  const [trendData, setTrendData] = useState(null);

  // Tab 2: Alerts
  const [alertsData, setAlertsData] = useState([]);
  const [alertsSummary, setAlertsSummary] = useState(null);
  const [alertFilter, setAlertFilter] = useState('active'); // 'all' | 'active' | 'resolved'
  const [showAddAlertModal, setShowAddAlertModal] = useState(false);
  const [newAlertType, setNewAlertType] = useState('low_stock');
  const [newAlertSeverity, setNewAlertSeverity] = useState('warning');
  const [newAlertDesc, setNewAlertDesc] = useState('');
  const [newAlertEntity, setNewAlertEntity] = useState('');

  // Tab 3: Scorecard
  const [scorecardData, setScorecardData] = useState([]);
  const [showAddTargetModal, setShowAddTargetModal] = useState(false);
  const [targetPerspective, setTargetPerspective] = useState('financial');
  const [targetKpiName, setTargetKpiName] = useState('');
  const [targetValue, setTargetValue] = useState('');
  const [targetUnit, setTargetUnit] = useState('IDR');

  // Tab 4: Profit Estimator
  const [profitData, setProfitData] = useState(null);

  // Load all data
  const loadEISData = async (targetPeriod = null) => {
    setLoading(true);
    setErrorMsg('');
    try {
      // 1. Dashboard summary
      const dash = await fetchEISDashboard(targetPeriod);
      setDashboardData(dash);
      if (dash.period && !targetPeriod) {
        setSelectedPeriod(dash.period);
      }
      if (dash.available_periods) {
        setAvailablePeriods(dash.available_periods);
      }

      const activePeriod = targetPeriod || dash.period;

      // 2. Revenue trend
      const trend = await fetchEISRevenueTrend();
      setTrendData(trend);

      // 3. Alerts
      const alerts = await fetchEISAlerts(true);
      setAlertsData(alerts.data || []);
      setAlertsSummary(alerts.summary || null);

      // 4. Scorecard
      const sc = await fetchEISScorecard(activePeriod);
      setScorecardData(sc.scorecard || []);

      // 5. Profit Estimator
      const pe = await fetchEISProfitEstimator(activePeriod);
      setProfitData(pe);

    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Gagal memuat data EIS.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEISData();
  }, []);

  const handlePeriodChange = (newPeriod) => {
    setSelectedPeriod(newPeriod);
    loadEISData(newPeriod);
  };

  // Resolve alert handler
  const handleResolveAlert = async (alertId) => {
    try {
      await resolveEISAlertApi(alertId);
      setSuccessMsg(`Alert #${alertId} berhasil ditandai selesai.`);
      setTimeout(() => setSuccessMsg(''), 3000);
      // Reload alerts & dashboard
      const alerts = await fetchEISAlerts(true);
      setAlertsData(alerts.data || []);
      setAlertsSummary(alerts.summary || null);
      const dash = await fetchEISDashboard(selectedPeriod);
      setDashboardData(dash);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menyelesaikan alert');
    }
  };

  // Add manual alert handler
  const handleCreateAlert = async (e) => {
    e.preventDefault();
    if (!newAlertDesc.trim()) return;
    try {
      await createEISAlertApi({
        exception_type: newAlertType,
        severity: newAlertSeverity,
        description: newAlertDesc,
        related_entity: newAlertEntity || null
      });
      setShowAddAlertModal(false);
      setNewAlertDesc('');
      setNewAlertEntity('');
      setSuccessMsg('Alert anomali berhasil dicatat.');
      setTimeout(() => setSuccessMsg(''), 3000);
      const alerts = await fetchEISAlerts(true);
      setAlertsData(alerts.data || []);
      setAlertsSummary(alerts.summary || null);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mencatat alert');
    }
  };

  // Add/Update KPI target handler
  const handleSaveKPITarget = async (e) => {
    e.preventDefault();
    if (!targetKpiName.trim() || !targetValue) return;
    try {
      await saveEISKPITargetApi({
        period: selectedPeriod,
        perspective: targetPerspective,
        kpi_name: targetKpiName,
        target_value: Number(targetValue),
        unit: targetUnit
      });
      setShowAddTargetModal(false);
      setTargetKpiName('');
      setTargetValue('');
      setSuccessMsg('Target KPI berhasil diperbarui.');
      setTimeout(() => setSuccessMsg(''), 3000);
      const sc = await fetchEISScorecard(selectedPeriod);
      setScorecardData(sc.scorecard || []);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menyimpan target KPI');
    }
  };

  // Filtered alerts
  const filteredAlerts = alertsData.filter(item => {
    if (alertFilter === 'active') return !item.is_resolved;
    if (alertFilter === 'resolved') return item.is_resolved;
    return true;
  });

  // Calculate highest revenue in trend for chart scaling
  const maxTrendRevenue = trendData?.data?.length 
    ? Math.max(...trendData.data.map(d => d.total_revenue), 1)
    : 1;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-brown-900 via-brown-800 to-amber-900 text-white rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="p-2 bg-amber-500/20 text-amber-300 rounded-lg text-2xl font-black">🏢</span>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">Executive Information System (EIS)</h1>
              <p className="text-sm text-brown-200 mt-0.5">
                Cockpit View, Tren Pendapatan, Balanced Scorecard, dan Exception Center Toko Dessert
              </p>
            </div>
          </div>
        </div>

        {/* Period Selector & Action */}
        <div className="flex items-center gap-3 bg-brown-950/60 p-2 rounded-xl border border-brown-700/60">
          <label className="text-xs text-brown-300 font-semibold px-2">Periode:</label>
          <select
            value={selectedPeriod}
            onChange={(e) => handlePeriodChange(e.target.value)}
            className="bg-brown-900 border border-brown-600 text-white text-sm font-semibold rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400"
          >
            {availablePeriods.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <button
            onClick={() => loadEISData(selectedPeriod)}
            disabled={loading}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow"
            title="Muat ulang data"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Sync
          </button>
        </div>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div className="p-4 bg-red-100 border border-red-300 text-red-800 rounded-xl text-sm flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <span>❌</span>
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg('')} className="text-red-600 font-bold hover:text-red-900">✕</button>
        </div>
      )}
      {successMsg && (
        <div className="p-4 bg-green-100 border border-green-300 text-green-800 rounded-xl text-sm flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <span>✅</span>
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-green-600 font-bold hover:text-green-900">✕</button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-brown-200 pb-2">
        <button
          onClick={() => setActiveTab('cockpit')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all shadow-sm ${
            activeTab === 'cockpit'
              ? 'bg-brown-900 text-white shadow-brown-900/20'
              : 'bg-white text-brown-700 hover:bg-brown-100 border border-brown-200'
          }`}
        >
          <span>🎛️</span>
          <span>Cockpit & Trend</span>
        </button>

        <button
          onClick={() => setActiveTab('alerts')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all shadow-sm relative ${
            activeTab === 'alerts'
              ? 'bg-brown-900 text-white shadow-brown-900/20'
              : 'bg-white text-brown-700 hover:bg-brown-100 border border-brown-200'
          }`}
        >
          <span>🚨</span>
          <span>Exception & Alert Center</span>
          {alertsSummary?.unresolved > 0 && (
            <span className="ml-1 px-2 py-0.5 text-xs bg-red-500 text-white font-extrabold rounded-full animate-pulse">
              {alertsSummary.unresolved}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('scorecard')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all shadow-sm ${
            activeTab === 'scorecard'
              ? 'bg-brown-900 text-white shadow-brown-900/20'
              : 'bg-white text-brown-700 hover:bg-brown-100 border border-brown-200'
          }`}
        >
          <span>📊</span>
          <span>Operational Scorecard</span>
        </button>

        <button
          onClick={() => setActiveTab('profit')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all shadow-sm ${
            activeTab === 'profit'
              ? 'bg-brown-900 text-white shadow-brown-900/20'
              : 'bg-white text-brown-700 hover:bg-brown-100 border border-brown-200'
          }`}
        >
          <span>💰</span>
          <span>Profit Estimator & BCG Matrix</span>
        </button>
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="bg-white rounded-2xl p-12 text-center shadow border border-brown-200">
          <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-amber-600 border-t-transparent mb-4"></div>
          <p className="text-brown-700 font-semibold">Menghubungkan data eksekutif & mengkalkulasi metrik...</p>
        </div>
      )}

      {/* TAB 1: COCKPIT & TREND */}
      {!loading && activeTab === 'cockpit' && dashboardData && (
        <div className="space-y-6">
          {/* Cockpit KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Card 1: Revenue vs Target */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-brown-200 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between text-xs font-bold text-brown-500 uppercase tracking-wider mb-2">
                <span>Omset Bulan {dashboardData.period}</span>
                <span className="text-lg">💵</span>
              </div>
              <div className="text-2xl font-black text-brown-900">
                Rp {dashboardData.month.revenue.toLocaleString('id-ID')}
              </div>
              <div className="text-xs text-brown-500 mt-1">
                Target: Rp {dashboardData.month.target_revenue.toLocaleString('id-ID')}
              </div>

              {/* Progress bar */}
              <div className="mt-3">
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span className="text-brown-600">Pencapaian:</span>
                  <span className={dashboardData.month.achievement_percentage >= 90 ? 'text-green-600' : dashboardData.month.achievement_percentage >= 70 ? 'text-amber-600' : 'text-red-600'}>
                    {dashboardData.month.achievement_percentage}%
                  </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                  <div
                    className={`h-2.5 rounded-full ${
                      dashboardData.month.achievement_percentage >= 90
                        ? 'bg-green-600'
                        : dashboardData.month.achievement_percentage >= 70
                        ? 'bg-amber-500'
                        : 'bg-red-500'
                    }`}
                    style={{ width: `${Math.min(dashboardData.month.achievement_percentage, 100)}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Card 2: Gross Profit Estimator */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-brown-200 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between text-xs font-bold text-brown-500 uppercase tracking-wider mb-2">
                <span>Estimasi Laba Kotor</span>
                <span className="text-lg">📈</span>
              </div>
              <div className="text-2xl font-black text-green-700">
                Rp {dashboardData.profit.estimated_gross_profit.toLocaleString('id-ID')}
              </div>
              <div className="text-xs text-brown-500 mt-1">
                HPP (COGS): Rp {dashboardData.profit.total_cogs.toLocaleString('id-ID')}
              </div>
              <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-brown-100">
                <span className="text-brown-600 font-medium">Gross Margin:</span>
                <span className="px-2 py-0.5 bg-green-50 text-green-700 font-bold rounded-lg border border-green-200">
                  {dashboardData.profit.gross_margin_percentage}%
                </span>
              </div>
            </div>

            {/* Card 3: Transactions Breakdown */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-brown-200 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between text-xs font-bold text-brown-500 uppercase tracking-wider mb-2">
                <span>Total Transaksi</span>
                <span className="text-lg">🧾</span>
              </div>
              <div className="text-2xl font-black text-brown-900">
                {dashboardData.month.transactions} Pesanan
              </div>
              <div className="text-xs text-brown-500 mt-1">
                Hari ini: {dashboardData.today.transactions} tx (Rp {dashboardData.today.revenue.toLocaleString('id-ID')})
              </div>
              <div className="mt-3 flex gap-1.5 text-[11px] font-semibold pt-2 border-t border-brown-100">
                <span className="px-2 py-0.5 bg-green-100 text-green-800 rounded">
                  ✓ {dashboardData.month.status_breakdown.completed} selesai
                </span>
                <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded">
                  ⏳ {dashboardData.month.status_breakdown.pending} pending
                </span>
              </div>
            </div>

            {/* Card 4: Exceptions & Alerts Status */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-brown-200 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between text-xs font-bold text-brown-500 uppercase tracking-wider mb-2">
                <span>Exception & Alert</span>
                <span className="text-lg">⚠️</span>
              </div>
              <div className={`text-2xl font-black ${dashboardData.alerts.critical > 0 ? 'text-red-600' : dashboardData.alerts.total_unresolved > 0 ? 'text-amber-600' : 'text-green-700'}`}>
                {dashboardData.alerts.total_unresolved} Isu Aktif
              </div>
              <div className="text-xs text-brown-500 mt-1">
                {dashboardData.alerts.critical} kritis, {dashboardData.alerts.warning} peringatan
              </div>
              <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-brown-100">
                <span className="text-brown-600 font-medium">Staf Hadir:</span>
                <span className="font-bold text-brown-800">{dashboardData.hr.staff_present} orang</span>
              </div>
            </div>
          </div>

          {/* Top Product & Last Activity Spotlight */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Spotlight Produk Terlaris */}
            <div className="lg:col-span-1 bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-5 border border-amber-200 shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-800 bg-amber-200/60 px-2.5 py-1 rounded-full">
                  🌟 Bintang Penjualan Bulan Ini
                </span>
                {dashboardData.top_product ? (
                  <div className="mt-4">
                    <h3 className="text-xl font-bold text-brown-900">{dashboardData.top_product.name}</h3>
                    <p className="text-sm text-brown-600 mt-1">
                      Terjual <strong className="text-amber-900">{dashboardData.top_product.total_sold} porsi</strong> dengan omset{' '}
                      <strong className="text-green-800">Rp {Number(dashboardData.top_product.total_revenue).toLocaleString('id-ID')}</strong>
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-brown-500 mt-4 italic">Belum ada data penjualan tercatat di periode ini.</p>
                )}
              </div>
              <div className="mt-4 pt-3 border-t border-amber-200/80 text-xs text-amber-900 font-medium flex items-center justify-between">
                <span>Rekomendasi Eksekutif:</span>
                <span className="font-bold">Pertahankan Stok & Promosi Prioritas</span>
              </div>
            </div>

            {/* Quick Status Cockpit Info */}
            <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-brown-200 shadow-sm">
              <h3 className="text-base font-bold text-brown-900 mb-3 flex items-center gap-2">
                <span>🧭</span>
                <span>Catatan Cockpit Eksekutif & Ringkasan Operasional</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-brown-700">
                <div className="p-3 bg-brown-50 rounded-xl border border-brown-100">
                  <div className="font-bold text-brown-900 mb-1">Aktivitas Terakhir Toko</div>
                  {dashboardData.today.last_active ? (
                    <p>
                      Transaksi terakhir pada <strong className="text-brown-900">{dashboardData.today.last_active.last_active_date}</strong>{' '}
                      dengan {dashboardData.today.last_active.last_active_transactions} transaksi bernilai{' '}
                      <strong>Rp {Number(dashboardData.today.last_active.last_active_revenue).toLocaleString('id-ID')}</strong>.
                    </p>
                  ) : (
                    <p>Belum ada riwayat aktivitas.</p>
                  )}
                </div>

                <div className="p-3 bg-brown-50 rounded-xl border border-brown-100">
                  <div className="font-bold text-brown-900 mb-1">Status Kesiapan Gudang & HPP</div>
                  <p>
                    Margin laba kotor rata-rata berada pada kisaran{' '}
                    <strong className="text-green-700">{dashboardData.profit.gross_margin_percentage}%</strong>. 
                    Semua perhitungan dihitung otomatis dari resep Bill of Materials (BOM).
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-brown-100">
                <button
                  onClick={() => setActiveTab('alerts')}
                  className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs rounded-lg border border-red-200 transition-colors flex items-center gap-1.5"
                >
                  <span>Lihat {dashboardData.alerts.total_unresolved} Alert Anomali</span>
                  <span>→</span>
                </button>
                <button
                  onClick={() => setActiveTab('scorecard')}
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs rounded-lg border border-blue-200 transition-colors flex items-center gap-1.5"
                >
                  <span>Buka Balanced Scorecard</span>
                  <span>→</span>
                </button>
                <button
                  onClick={() => setActiveTab('profit')}
                  className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs rounded-lg border border-amber-200 transition-colors flex items-center gap-1.5"
                >
                  <span>Analisis Matriks BCG & Margin</span>
                  <span>→</span>
                </button>
              </div>
            </div>
          </div>

          {/* Revenue Trend Chart & Projection */}
          {trendData && trendData.data && (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-brown-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-brown-200 gap-2">
                <div>
                  <h2 className="text-lg font-bold text-brown-900 flex items-center gap-2">
                    <span>📊</span>
                    <span>Tren Omset Bulanan & Proyeksi Akhir Bulan</span>
                  </h2>
                  <p className="text-xs text-brown-500 mt-0.5">
                    Riwayat penjualan aktual berdasarkan transaksi selesai (Completed)
                  </p>
                </div>
                {trendData.projection && (
                  <div className="bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl text-xs text-amber-900">
                    <span className="font-bold">Proyeksi {trendData.projection.period}:</span>{' '}
                    Rp {Number(trendData.projection.projected_month_end).toLocaleString('id-ID')}
                  </div>
                )}
              </div>

              {/* Horizontal Bar Chart */}
              <div className="mt-6 space-y-4">
                {trendData.data.map((item) => {
                  const barWidth = Math.max(Math.round((item.total_revenue / maxTrendRevenue) * 100), 4);
                  return (
                    <div key={item.period} className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-brown-900 w-24">{item.label}</span>
                          <span className="text-brown-500 text-[11px]">({item.total_transactions} tx)</span>
                          {item.growth_percentage !== null && (
                            <span
                              className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded ${
                                item.growth_percentage >= 0
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {item.growth_percentage >= 0 ? `▲ +${item.growth_percentage}%` : `▼ ${item.growth_percentage}%`}
                            </span>
                          )}
                        </div>
                        <span className="font-extrabold text-brown-900">
                          Rp {item.total_revenue.toLocaleString('id-ID')}
                        </span>
                      </div>

                      {/* Bar */}
                      <div className="w-full bg-brown-100 rounded-full h-4 overflow-hidden relative">
                        <div
                          className="bg-gradient-to-r from-amber-600 to-brown-700 h-4 rounded-full transition-all duration-500"
                          style={{ width: `${barWidth}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Projection Box */}
              {trendData.projection && (
                <div className="mt-6 p-4 bg-brown-50 rounded-xl border border-brown-200 flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">🔮</span>
                    <div>
                      <div className="font-bold text-brown-900 text-sm">Metode Proyeksi Rata-Rata Harian</div>
                      <p className="text-brown-600 mt-0.5">
                        Berdasarkan {trendData.projection.active_days_sampled} hari aktif dengan rata-rata penjualan{' '}
                        <strong>Rp {Number(trendData.projection.daily_average).toLocaleString('id-ID')}/hari</strong>.
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-brown-500 block text-[11px]">Estimasi Akhir Bulan:</span>
                    <span className="text-lg font-black text-amber-900">
                      Rp {Number(trendData.projection.projected_month_end).toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: EXCEPTION & ALERT CENTER */}
      {!loading && activeTab === 'alerts' && (
        <div className="space-y-6">
          {/* Summary Pills & Action Bar */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-2xl border border-brown-200 shadow-sm">
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <button
                onClick={() => setAlertFilter('active')}
                className={`px-3 py-1.5 rounded-lg border transition-colors ${
                  alertFilter === 'active'
                    ? 'bg-red-600 text-white border-red-600'
                    : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                }`}
              >
                🚨 Aktif ({alertsSummary?.unresolved || 0})
              </button>
              <button
                onClick={() => setAlertFilter('resolved')}
                className={`px-3 py-1.5 rounded-lg border transition-colors ${
                  alertFilter === 'resolved'
                    ? 'bg-green-700 text-white border-green-700'
                    : 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                }`}
              >
                ✅ Selesai ({((alertsSummary?.total || 0) - (alertsSummary?.unresolved || 0))})
              </button>
              <button
                onClick={() => setAlertFilter('all')}
                className={`px-3 py-1.5 rounded-lg border transition-colors ${
                  alertFilter === 'all'
                    ? 'bg-brown-800 text-white border-brown-800'
                    : 'bg-brown-50 text-brown-700 border-brown-200 hover:bg-brown-100'
                }`}
              >
                Semua ({alertsSummary?.total || 0})
              </button>
            </div>

            <button
              onClick={() => setShowAddAlertModal(true)}
              className="px-4 py-2 bg-brown-800 hover:bg-brown-700 text-white text-xs font-bold rounded-xl shadow transition-colors flex items-center gap-1.5"
            >
              <span>➕</span>
              <span>Catat Anomali Manual</span>
            </button>
          </div>

          {/* List of Alerts */}
          {filteredAlerts.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-brown-200">
              <span className="text-4xl block mb-2">🎉</span>
              <h3 className="text-lg font-bold text-brown-800">Tidak ada anomali pada filter ini</h3>
              <p className="text-xs text-brown-500 mt-1">Sistem operasional dan KPI toko berjalan lancar.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAlerts.map(alert => {
                const isCritical = alert.severity === 'critical';
                const isWarning = alert.severity === 'warning';

                return (
                  <div
                    key={alert.id}
                    className={`bg-white rounded-2xl p-5 border shadow-sm transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      alert.is_resolved
                        ? 'border-gray-200 opacity-75'
                        : isCritical
                        ? 'border-red-300 bg-red-50/30'
                        : 'border-amber-300 bg-amber-50/20'
                    }`}
                  >
                    <div className="space-y-1.5 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Severity Badge */}
                        <span
                          className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                            alert.is_resolved
                              ? 'bg-gray-100 text-gray-600'
                              : isCritical
                              ? 'bg-red-600 text-white animate-pulse'
                              : isWarning
                              ? 'bg-amber-500 text-white'
                              : 'bg-blue-600 text-white'
                          }`}
                        >
                          {alert.severity}
                        </span>

                        {/* Type Badge */}
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-brown-100 text-brown-800">
                          {alert.exception_type}
                        </span>

                        {alert.related_entity && (
                          <span className="text-xs font-semibold text-brown-600">
                            Terkait: <strong className="text-brown-900">{alert.related_entity}</strong>
                          </span>
                        )}

                        <span className="text-[11px] text-brown-400">
                          Terdeteksi: {alert.detected_at}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-brown-900">
                        {alert.description}
                      </p>

                      {alert.is_resolved && (
                        <p className="text-xs text-green-700 flex items-center gap-1 font-medium">
                          <span>✓ Diselesaikan pada: {alert.resolved_at}</span>
                        </p>
                      )}
                    </div>

                    {/* Action Button */}
                    <div className="flex items-center gap-2 self-end md:self-center">
                      {!alert.is_resolved ? (
                        <button
                          onClick={() => handleResolveAlert(alert.id)}
                          className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
                        >
                          <span>✓</span>
                          <span>Tandai Selesai</span>
                        </button>
                      ) : (
                        <span className="px-3 py-1 bg-gray-100 text-gray-500 text-xs font-bold rounded-lg border border-gray-200">
                          Resolved
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: OPERATIONAL SCORECARD */}
      {!loading && activeTab === 'scorecard' && (
        <div className="space-y-6">
          {/* Balanced Scorecard Banner */}
          <div className="bg-white p-5 rounded-2xl border border-brown-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-lg font-bold text-brown-900 flex items-center gap-2">
                <span>📊</span>
                <span>Balanced Scorecard: 4 Perspektif Bisnis ({selectedPeriod})</span>
              </h2>
              <p className="text-xs text-brown-500 mt-0.5">
                Evaluasi kinerja komprehensif mengintegrasikan target strategis eksekutif vs metrik aktual operasional
              </p>
            </div>
            <button
              onClick={() => setShowAddTargetModal(true)}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow transition-colors flex items-center gap-1.5"
            >
              <span>⚙️</span>
              <span>Ubah / Tambah Target KPI</span>
            </button>
          </div>

          {/* Perspective Matrix */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {['financial', 'customer', 'process', 'hr'].map(persp => {
              const perspLabels = {
                financial: { title: '💵 1. Perspektif Keuangan (Financial)', desc: 'Pertumbuhan omset dan profitabilitas' },
                customer: { title: '👥 2. Perspektif Pelanggan (Customer)', desc: 'Loyalitas dan volume transaksi' },
                process: { title: '⚙️ 3. Perspektif Proses Internal (Process)', desc: 'Efisiensi dan persetujuan pesanan' },
                hr: { title: '🎓 4. Perspektif SDM (HR & Organization)', desc: 'Kinerja dan kedisiplinan staf' }
              };

              const items = scorecardData.filter(item => item.perspective === persp);

              return (
                <div key={persp} className="bg-white rounded-2xl p-5 border border-brown-200 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="pb-3 border-b border-brown-100 mb-4">
                      <h3 className="font-extrabold text-brown-900 text-sm">{perspLabels[persp].title}</h3>
                      <p className="text-[11px] text-brown-500 mt-0.5">{perspLabels[persp].desc}</p>
                    </div>

                    <div className="space-y-4">
                      {items.map(kpi => (
                        <div key={kpi.id} className="p-3 bg-brown-50/50 rounded-xl border border-brown-100 space-y-2">
                          <div className="flex justify-between items-start gap-2">
                            <span className="font-bold text-brown-900 text-xs">{kpi.kpi_name}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${kpi.status_color}`}>
                              {kpi.status_badge}
                            </span>
                          </div>

                          <div className="flex justify-between text-xs text-brown-600">
                            <span>
                              Aktual: <strong className="text-brown-900">
                                {kpi.unit === 'IDR' ? `Rp ${kpi.actual_value.toLocaleString('id-ID')}` : `${kpi.actual_value} ${kpi.unit}`}
                              </strong>
                            </span>
                            <span>
                              Target: <span className="text-brown-500">
                                {kpi.unit === 'IDR' ? `Rp ${kpi.target_value.toLocaleString('id-ID')}` : `${kpi.target_value} ${kpi.unit}`}
                              </span>
                            </span>
                          </div>

                          {/* Progress bar */}
                          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                            <div
                              className={`h-2 rounded-full ${
                                kpi.achievement_percentage >= 90
                                  ? 'bg-green-600'
                                  : kpi.achievement_percentage >= 70
                                  ? 'bg-amber-500'
                                  : 'bg-red-500'
                              }`}
                              style={{ width: `${Math.min(kpi.achievement_percentage, 100)}%` }}
                            ></div>
                          </div>
                          <div className="text-right text-[10px] text-brown-500 font-semibold">
                            Tercapai: {kpi.achievement_percentage}%
                          </div>
                        </div>
                      ))}

                      {items.length === 0 && (
                        <p className="text-xs text-brown-400 italic py-4 text-center">Belum ada KPI terdaftar pada perspektif ini.</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Explanation Footer */}
          <div className="p-4 bg-brown-50 border border-brown-200 rounded-xl text-xs text-brown-600 flex items-center gap-3">
            <span className="text-xl">💡</span>
            <span>
              <strong>Kriteria Status Balanced Scorecard:</strong> ✅ Tercapai (≥ 90% dari target) | ⚠️ Perhatian (70% – 89.9%) | ❌ Kritis (&lt; 70%). Metrik ini disinkronkan otomatis dari TPS, OAS, dan resep BOM.
            </span>
          </div>
        </div>
      )}

      {/* TAB 4: PROFIT ESTIMATOR & BCG MATRIX */}
      {!loading && activeTab === 'profit' && profitData && (
        <div className="space-y-6">
          {/* Summary Box */}
          <div className="bg-gradient-to-r from-amber-900 to-brown-900 text-white rounded-2xl p-6 shadow-md grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <span className="text-xs text-brown-300 uppercase font-semibold">Total Unit Terjual</span>
              <div className="text-2xl font-black mt-1">{profitData.summary.total_units_sold} Porsi</div>
            </div>
            <div>
              <span className="text-xs text-brown-300 uppercase font-semibold">Total Omset Penjualan</span>
              <div className="text-2xl font-black mt-1">Rp {profitData.summary.total_revenue.toLocaleString('id-ID')}</div>
            </div>
            <div>
              <span className="text-xs text-brown-300 uppercase font-semibold">Total Biaya Bahan (COGS)</span>
              <div className="text-2xl font-black text-amber-200 mt-1">Rp {profitData.summary.total_cogs.toLocaleString('id-ID')}</div>
            </div>
            <div>
              <span className="text-xs text-green-300 uppercase font-semibold">Total Estimasi Laba Kotor</span>
              <div className="text-2xl font-black text-green-400 mt-1">Rp {profitData.summary.total_gross_profit.toLocaleString('id-ID')}</div>
              <span className="text-[11px] text-green-200">Margin: {profitData.summary.overall_margin_percentage}%</span>
            </div>
          </div>

          {/* Table Products */}
          <div className="bg-white rounded-2xl shadow-sm border border-brown-200 overflow-hidden">
            <div className="p-5 border-b border-brown-200 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-brown-900 text-base">Rincian Laba per Menu & Kuadran BCG</h3>
                <p className="text-xs text-brown-500 mt-0.5">
                  HPP dihitung otomatis dari kebutuhan bahan baku (Bill of Materials) dikalikan harga beli bahan per satuan.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-brown-800">
                <thead className="bg-brown-50 text-brown-700 font-extrabold uppercase tracking-wider text-[11px] border-b border-brown-200">
                  <tr>
                    <th className="px-4 py-3.5">Nama Dessert</th>
                    <th className="px-4 py-3.5 text-right">Harga Jual</th>
                    <th className="px-4 py-3.5 text-right">HPP (BOM)</th>
                    <th className="px-4 py-3.5 text-right">Margin / Porsi</th>
                    <th className="px-4 py-3.5 text-center">Margin (%)</th>
                    <th className="px-4 py-3.5 text-center">Terjual</th>
                    <th className="px-4 py-3.5 text-right">Total Laba</th>
                    <th className="px-4 py-3.5 text-center">Klasifikasi BCG</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brown-100">
                  {profitData.products.map(p => (
                    <tr key={p.dessert_id} className="hover:bg-brown-50/50 transition-colors">
                      <td className="px-4 py-3 font-bold text-brown-900">{p.name}</td>
                      <td className="px-4 py-3 text-right">Rp {p.price.toLocaleString('id-ID')}</td>
                      <td className="px-4 py-3 text-right text-brown-600">Rp {p.hpp.toLocaleString('id-ID')}</td>
                      <td className="px-4 py-3 text-right font-semibold text-green-700">Rp {p.margin_unit.toLocaleString('id-ID')}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-0.5 rounded font-extrabold text-[11px] ${p.margin_percentage >= 50 ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                          {p.margin_percentage}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-bold">{p.units_sold}</td>
                      <td className="px-4 py-3 text-right font-black text-brown-900">Rp {p.profit_total.toLocaleString('id-ID')}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${p.bcg_class}`}>
                          {p.bcg_category}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* BCG Matrix Explanation Card */}
          <div className="bg-white rounded-2xl p-5 border border-brown-200 shadow-sm">
            <h4 className="font-extrabold text-brown-900 text-sm mb-3">Panduan Keputusan Eksekutif (Matriks BCG):</h4>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                <strong className="text-amber-900 block mb-1">Star ⭐ (Margin Tinggi + Laris)</strong>
                <p className="text-brown-700">Produk unggulan! Jaga stok bahan selalu cukup dan utamakan pada kampanye pemasaran.</p>
              </div>
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                <strong className="text-blue-900 block mb-1">Cash Cow 🐄 (Volume Tinggi, Margin Sedang)</strong>
                <p className="text-brown-700">Penghasil uang tunai stabil. Pertahankan efisiensi biaya bahan agar laba tetap maksimal.</p>
              </div>
              <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl">
                <strong className="text-purple-900 block mb-1">Opportunity 💡 (Margin Tinggi, Volume Rendah)</strong>
                <p className="text-brown-700">Potensi tinggi namun belum banyak dikenal. Uji coba promo bundling atau diskon pembeli baru.</p>
              </div>
              <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl">
                <strong className="text-gray-900 block mb-1">Underperformer ⚠️ (Margin & Volume Rendah)</strong>
                <p className="text-brown-700">Evaluasi resep atau pertimbangkan digantikan menu baru jika permintaan tidak kunjung naik.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Catat Anomali Manual */}
      {showAddAlertModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-brown-200 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-brown-100">
              <h3 className="text-base font-extrabold text-brown-900">Catat Anomali / Exception Manual</h3>
              <button onClick={() => setShowAddAlertModal(false)} className="text-brown-400 hover:text-brown-700 font-bold">✕</button>
            </div>

            <form onSubmit={handleCreateAlert} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-brown-800 block mb-1">Jenis Anomali:</label>
                <select
                  value={newAlertType}
                  onChange={(e) => setNewAlertType(e.target.value)}
                  className="w-full p-2 border border-brown-300 rounded-xl font-medium focus:ring-2 focus:ring-amber-500"
                >
                  <option value="low_stock">Stok Menipis / Kritis (low_stock)</option>
                  <option value="revenue_below_target">Omset di Bawah Target (revenue_below_target)</option>
                  <option value="no_transaction">Tidak Ada Transaksi (no_transaction)</option>
                  <option value="kpi_breach">Penyimpangan KPI (kpi_breach)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-brown-800 block mb-1">Tingkat Keparahan (Severity):</label>
                <select
                  value={newAlertSeverity}
                  onChange={(e) => setNewAlertSeverity(e.target.value)}
                  className="w-full p-2 border border-brown-300 rounded-xl font-medium focus:ring-2 focus:ring-amber-500"
                >
                  <option value="critical">Critical (Kritis - Merah)</option>
                  <option value="warning">Warning (Peringatan - Kuning)</option>
                  <option value="info">Info (Informasi - Biru)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-brown-800 block mb-1">Entitas Terkait (Opsional):</label>
                <input
                  type="text"
                  placeholder="Contoh: Dark Chocolate 70% / Kasir B / Omset"
                  value={newAlertEntity}
                  onChange={(e) => setNewAlertEntity(e.target.value)}
                  className="w-full p-2 border border-brown-300 rounded-xl font-medium focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="font-bold text-brown-800 block mb-1">Deskripsi Penyimpangan:</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Jelaskan kondisi penyimpangan atau risiko yang terdeteksi..."
                  value={newAlertDesc}
                  onChange={(e) => setNewAlertDesc(e.target.value)}
                  className="w-full p-2 border border-brown-300 rounded-xl font-medium focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddAlertModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-brown-700 font-bold rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow"
                >
                  Simpan Alert
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Ubah / Tambah Target KPI Scorecard */}
      {showAddTargetModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-brown-200 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-brown-100">
              <h3 className="text-base font-extrabold text-brown-900">Ubah / Tambah Target KPI ({selectedPeriod})</h3>
              <button onClick={() => setShowAddTargetModal(false)} className="text-brown-400 hover:text-brown-700 font-bold">✕</button>
            </div>

            <form onSubmit={handleSaveKPITarget} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-brown-800 block mb-1">Perspektif Balanced Scorecard:</label>
                <select
                  value={targetPerspective}
                  onChange={(e) => setTargetPerspective(e.target.value)}
                  className="w-full p-2 border border-brown-300 rounded-xl font-medium focus:ring-2 focus:ring-amber-500"
                >
                  <option value="financial">Keuangan (Financial)</option>
                  <option value="customer">Pelanggan (Customer)</option>
                  <option value="process">Proses Internal (Process)</option>
                  <option value="hr">SDM / Organisasi (HR)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-brown-800 block mb-1">Nama Indikator KPI:</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Omset Bulanan / Repeat Buyer Rate"
                  value={targetKpiName}
                  onChange={(e) => setTargetKpiName(e.target.value)}
                  className="w-full p-2 border border-brown-300 rounded-xl font-medium focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-brown-800 block mb-1">Nilai Target:</label>
                  <input
                    type="number"
                    required
                    step="any"
                    placeholder="Contoh: 15000000"
                    value={targetValue}
                    onChange={(e) => setTargetValue(e.target.value)}
                    className="w-full p-2 border border-brown-300 rounded-xl font-medium focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="font-bold text-brown-800 block mb-1">Satuan Unit:</label>
                  <input
                    type="text"
                    required
                    placeholder="IDR / persen / transaksi"
                    value={targetUnit}
                    onChange={(e) => setTargetUnit(e.target.value)}
                    className="w-full p-2 border border-brown-300 rounded-xl font-medium focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddTargetModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-brown-700 font-bold rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow"
                >
                  Simpan Target
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
