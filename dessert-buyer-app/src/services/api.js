const API_BASE_URL = 'http://127.0.0.1:8000';

/**
 * 1. AUTHENTICATION API
 */
export async function loginUser(username, credential, isWorker) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(`${API_BASE_URL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, credential, is_worker: isWorker }),
      signal: controller.signal
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || 'Login failed');
    }
    return data.user;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Koneksi ke server timeout (10 detik). Pastikan backend FastAPI & MySQL sedang berjalan.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function registerBuyerApi({ username, password, phone_number }) {
  const response = await fetch(`${API_BASE_URL}/api/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, phone_number })
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || 'Registrasi gagal');
  }
  return data;
}

export async function updateProfileApi(userId, { username, phone_number, password }) {
  const response = await fetch(`${API_BASE_URL}/api/users/${userId}/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, phone_number, password: password || null })
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || 'Gagal memperbarui profil');
  }
  return data;
}

/**
 * 2. DESSERTS CATALOG API
 */
export async function fetchDesserts() {
  const response = await fetch(`${API_BASE_URL}/api/desserts`);
  if (!response.ok) throw new Error('Failed to fetch desserts');
  const result = await response.json();
  return result.data;
}

export async function createDessertApi(dessertData) {
  const response = await fetch(`${API_BASE_URL}/api/desserts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dessertData)
  });
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.detail || 'Failed to create dessert');
  }
  return await response.json();
}

export async function updateDessertApi(dessertId, dessertData) {
  const response = await fetch(`${API_BASE_URL}/api/desserts/${dessertId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dessertData)
  });
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.detail || 'Failed to update dessert');
  }
  return await response.json();
}

export async function deleteDessertApi(dessertId) {
  const response = await fetch(`${API_BASE_URL}/api/desserts/${dessertId}`, {
    method: 'DELETE'
  });
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.detail || 'Failed to delete dessert');
  }
  return await response.json();
}

/**
 * 3. TPS TRANSACTIONS API
 */
export async function fetchTransactions() {
  const response = await fetch(`${API_BASE_URL}/api/transactions`);
  if (!response.ok) throw new Error('Failed to fetch transactions');
  const result = await response.json();
  return result.data;
}

export async function checkoutOrderApi(orderData) {
  const response = await fetch(`${API_BASE_URL}/api/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(orderData)
  });
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.detail || 'Failed to checkout order');
  }
  return await response.json();
}

export async function approveTransactionApi(transactionId, cashierId) {
  const response = await fetch(`${API_BASE_URL}/api/transactions/${transactionId}/approve`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cashier_id: cashierId })
  });
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.detail || 'Failed to approve transaction');
  }
  return await response.json();
}

/**
 * 4. OAS API (ATTENDANCES & LEAVE REQUESTS)
 */
export async function fetchAttendances() {
  const response = await fetch(`${API_BASE_URL}/api/attendances`);
  if (!response.ok) throw new Error('Failed to fetch attendances');
  const result = await response.json();
  return result.data;
}

export async function clockInApi(userId) {
  const response = await fetch(`${API_BASE_URL}/api/attendances/clock-in`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_id: userId })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Clock in failed');
  return data;
}

export async function clockOutApi(userId) {
  const response = await fetch(`${API_BASE_URL}/api/attendances/clock-out`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_id: userId })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Clock out failed');
  return data;
}

export async function fetchLeaveRequests() {
  const response = await fetch(`${API_BASE_URL}/api/leave-requests`);
  if (!response.ok) throw new Error('Failed to fetch leave requests');
  const result = await response.json();
  return result.data;
}

export async function submitLeaveRequestApi(leaveData) {
  const response = await fetch(`${API_BASE_URL}/api/leave-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(leaveData)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Submit leave failed');
  return data;
}

export async function updateLeaveStatusApi(requestId, status) {
  const response = await fetch(`${API_BASE_URL}/api/leave-requests/${requestId}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Update leave status failed');
  return data;
}

/**
 * 5. KMS API (ARTICLES & FAQS)
 */
export async function fetchArticles() {
  const response = await fetch(`${API_BASE_URL}/api/articles`);
  if (!response.ok) throw new Error('Failed to fetch articles');
  const result = await response.json();
  return result.data;
}

export async function createArticleApi(articleData) {
  const response = await fetch(`${API_BASE_URL}/api/articles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(articleData)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Create article failed');
  return data;
}

export async function updateArticleApi(articleId, articleData) {
  const response = await fetch(`${API_BASE_URL}/api/articles/${articleId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(articleData)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Update article failed');
  return data;
}

export async function deleteArticleApi(articleId) {
  const response = await fetch(`${API_BASE_URL}/api/articles/${articleId}`, {
    method: 'DELETE'
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Delete article failed');
  return data;
}

export async function fetchFaqs() {
  const response = await fetch(`${API_BASE_URL}/api/faqs`);
  if (!response.ok) throw new Error('Failed to fetch faqs');
  const result = await response.json();
  return result.data;
}

export async function createFaqApi(faqData) {
  const response = await fetch(`${API_BASE_URL}/api/faqs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(faqData)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Create faq failed');
  return data;
}

export async function updateFaqApi(faqId, faqData) {
  const response = await fetch(`${API_BASE_URL}/api/faqs/${faqId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(faqData)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Update faq failed');
  return data;
}

export async function deleteFaqApi(faqId) {
  const response = await fetch(`${API_BASE_URL}/api/faqs/${faqId}`, {
    method: 'DELETE'
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Delete faq failed');
  return data;
}

/**
 * 6. MIS API (SALES TARGETS & ANALYTICS VIEWS)
 */
export async function fetchSalesTargets() {
  const response = await fetch(`${API_BASE_URL}/api/sales-targets`);
  if (!response.ok) throw new Error('Failed to fetch sales targets');
  const result = await response.json();
  return result.data;
}

export async function saveSalesTargetApi(targetData) {
  const response = await fetch(`${API_BASE_URL}/api/sales-targets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(targetData)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Save sales target failed');
  return data;
}

export async function fetchBestSellersAnalytics() {
  const response = await fetch(`${API_BASE_URL}/api/analytics/best-sellers`);
  if (!response.ok) throw new Error('Failed to fetch best sellers');
  const result = await response.json();
  return result.data;
}

export async function fetchCashierPerformanceAnalytics() {
  const response = await fetch(`${API_BASE_URL}/api/analytics/cashier-performance`);
  if (!response.ok) throw new Error('Failed to fetch cashier performance');
  const result = await response.json();
  return result.data;
}

/**
 * 7. DSS API (SAW CRITERIA & RANKINGS)
 */
export async function fetchDssCriteria() {
  const response = await fetch(`${API_BASE_URL}/api/dss/criteria`);
  if (!response.ok) throw new Error('Failed to fetch dss criteria');
  const result = await response.json();
  return result.data;
}

export async function updateDssWeightsApi(items) {
  const response = await fetch(`${API_BASE_URL}/api/dss/criteria/weights`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Gagal memperbarui bobot kriteria DSS');
  return data;
}

export async function fetchDssRankings(period = '2026-10') {
  const response = await fetch(`${API_BASE_URL}/api/dss/rankings/${period}`);
  if (!response.ok) throw new Error('Failed to fetch dss rankings');
  const result = await response.json();
  return result.data;
}

export async function fetchDssEvaluations(period = '2026-10') {
  const response = await fetch(`${API_BASE_URL}/api/dss/evaluations/${period}`);
  if (!response.ok) throw new Error('Failed to fetch dss evaluations');
  const result = await response.json();
  return result;
}

export async function syncDssData(period = '2026-10') {
  const response = await fetch(`${API_BASE_URL}/api/dss/sync/${period}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Gagal sinkronisasi data DSS');
  return data;
}

export async function approveDssBonusApi(employeeId, period = '2026-10') {
  const response = await fetch(`${API_BASE_URL}/api/dss/approve-bonus`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ employee_id: employeeId, period })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Gagal menyetujui bonus');
  return data;
}

export async function updateDssRawScoreApi(scoreData) {
  const response = await fetch(`${API_BASE_URL}/api/dss/evaluations/update`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(scoreData)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || 'Gagal update nilai');
  return data;
}


/**
 * 8. DSS PRODUKSI — Ingredients, Recipes, Recommendations
 */

// ---------- Ingredients ----------
export async function fetchIngredients() {
  const res = await fetch(`${API_BASE_URL}/api/production/ingredients`);
  if (!res.ok) throw new Error('Gagal mengambil data bahan baku');
  const result = await res.json();
  return result.data;
}

export async function createIngredientApi(data) {
  const res = await fetch(`${API_BASE_URL}/api/production/ingredients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.detail || 'Gagal tambah bahan baku');
  return result;
}

export async function updateIngredientApi(id, data) {
  const res = await fetch(`${API_BASE_URL}/api/production/ingredients/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.detail || 'Gagal update bahan baku');
  return result;
}

export async function deleteIngredientApi(id) {
  const res = await fetch(`${API_BASE_URL}/api/production/ingredients/${id}`, {
    method: 'DELETE'
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.detail || 'Gagal hapus bahan baku');
  return result;
}

// ---------- Recipes ----------
export async function fetchRecipes() {
  const res = await fetch(`${API_BASE_URL}/api/production/recipes`);
  if (!res.ok) throw new Error('Gagal mengambil data resep');
  const result = await res.json();
  return result.data;
}

export async function upsertRecipeApi(dessertId, items) {
  const res = await fetch(`${API_BASE_URL}/api/production/recipes/${dessertId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items })
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.detail || 'Gagal simpan resep');
  return result;
}

// ---------- DSS Calculation ----------
export async function fetchProductionDss() {
  const res = await fetch(`${API_BASE_URL}/api/production/dss`);
  if (!res.ok) throw new Error('Gagal menghitung DSS produksi');
  const result = await res.json();
  return result;
}

export async function saveProductionRecommendations() {
  const res = await fetch(`${API_BASE_URL}/api/production/dss/save`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.detail || 'Gagal menyimpan rekomendasi');
  return result;
}

// ---------- Recommendations ----------
export async function fetchSavedRecommendations() {
  const res = await fetch(`${API_BASE_URL}/api/production/recommendations`);
  if (!res.ok) throw new Error('Gagal mengambil histori rekomendasi');
  const result = await res.json();
  return result.data;
}

export async function updateRecommendationStatusApi(recId, newStatus) {
  const res = await fetch(`${API_BASE_URL}/api/production/recommendations/${recId}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recommendation_id: recId, new_status: newStatus })
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.detail || 'Gagal update status');
  return result;
}

/**
 * 9. EXPERT SYSTEM API
 */

// Forward Chaining: Konsultan Menu
export async function fetchMenuConsultantQuestions() {
  const res = await fetch(`${API_BASE_URL}/api/expert-system/menu/questions`);
  if (!res.ok) throw new Error('Gagal mengambil daftar pertanyaan sommelier');
  const result = await res.json();
  return result.data;
}

export async function consultMenuApi(answers, userId = null) {
  const res = await fetch(`${API_BASE_URL}/api/expert-system/menu/recommend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers, user_id: userId })
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.detail || 'Gagal melakukan konsultasi menu');
  return result;
}

// Kelola Rules Forward Chaining (Manager)
export async function fetchMenuRules() {
  const res = await fetch(`${API_BASE_URL}/api/expert-system/menu/rules`);
  if (!res.ok) throw new Error('Gagal mengambil daftar rules sommelier');
  const result = await res.json();
  return result.data;
}

export async function createMenuRuleApi(ruleData) {
  const res = await fetch(`${API_BASE_URL}/api/expert-system/menu/rules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(ruleData)
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.detail || 'Gagal menambahkan rule');
  return result;
}

export async function updateMenuRuleApi(ruleId, ruleData) {
  const res = await fetch(`${API_BASE_URL}/api/expert-system/menu/rules/${ruleId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(ruleData)
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.detail || 'Gagal memperbarui rule');
  return result;
}

export async function deleteMenuRuleApi(ruleId) {
  const res = await fetch(`${API_BASE_URL}/api/expert-system/menu/rules/${ruleId}`, {
    method: 'DELETE'
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.detail || 'Gagal menghapus rule');
  return result;
}

export async function createMenuOptionApi(optionData) {
  const res = await fetch(`${API_BASE_URL}/api/expert-system/menu/options`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(optionData)
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.detail || 'Gagal menambahkan opsi pertanyaan');
  return result;
}

export async function fetchExpertSystemLogs() {
  const res = await fetch(`${API_BASE_URL}/api/expert-system/logs`);
  if (!res.ok) throw new Error('Gagal mengambil riwayat log sistem pakar');
  const result = await res.json();
  return result.data;
}

/**
 * 9. EIS (EXECUTIVE INFORMATION SYSTEM) API
 */
export async function fetchEISDashboard(period = null) {
  const url = period 
    ? `${API_BASE_URL}/api/eis/dashboard?period=${encodeURIComponent(period)}` 
    : `${API_BASE_URL}/api/eis/dashboard`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Gagal mengambil data EIS Dashboard');
  return await res.json();
}

export async function fetchEISRevenueTrend() {
  const res = await fetch(`${API_BASE_URL}/api/eis/revenue-trend`);
  if (!res.ok) throw new Error('Gagal mengambil data tren pendapatan');
  return await res.json();
}

export async function fetchEISAlerts(includeResolved = true) {
  const res = await fetch(`${API_BASE_URL}/api/eis/alerts?include_resolved=${includeResolved}`);
  if (!res.ok) throw new Error('Gagal mengambil data EIS Exception & Alerts');
  return await res.json();
}

export async function resolveEISAlertApi(alertId) {
  const res = await fetch(`${API_BASE_URL}/api/eis/alerts/${alertId}/resolve`, {
    method: 'PUT'
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Gagal menandai alert selesai');
  }
  return await res.json();
}

export async function createEISAlertApi(alertData) {
  const res = await fetch(`${API_BASE_URL}/api/eis/alerts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(alertData)
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Gagal membuat alert baru');
  }
  return await res.json();
}

export async function fetchEISScorecard(period = null) {
  const url = period 
    ? `${API_BASE_URL}/api/eis/scorecard?period=${encodeURIComponent(period)}` 
    : `${API_BASE_URL}/api/eis/scorecard`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Gagal mengambil data Balanced Scorecard');
  return await res.json();
}

export async function saveEISKPITargetApi(targetData) {
  const res = await fetch(`${API_BASE_URL}/api/eis/kpi-targets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(targetData)
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Gagal menyimpan target KPI');
  }
  return await res.json();
}

export async function fetchEISProfitEstimator(period = null) {
  const url = period 
    ? `${API_BASE_URL}/api/eis/profit-estimator?period=${encodeURIComponent(period)}` 
    : `${API_BASE_URL}/api/eis/profit-estimator`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Gagal mengambil data estimasi laba');
  return await res.json();
}
