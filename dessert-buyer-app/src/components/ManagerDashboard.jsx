import { useState } from 'react';
import EmployeeDSS from './EmployeeDSS';
import ProductionDSS from './ProductionDSS';
import MenuRulesES from './MenuRulesES';

export default function ManagerDashboard({
  leaveRequests,
  attendances,
  desserts,
  articles,
  faqs,
  salesTargets = [],
  bestSellingDesserts = [],
  cashierPerformance = [],
  onSaveSalesTarget,
  onApproveLeave,
  onRejectLeave,
  onAddDessert,
  onEditDessert,
  onDeleteDessert,
  onAddArticle,
  onEditArticle,
  onDeleteArticle,
  onAddFaq,
  onEditFaq,
  onDeleteFaq,
  onLogout,
  user
}) {
  const pendingLeaves = leaveRequests.filter(req => req.status === 'pending');

  const [activePage, setActivePage] = useState('staff'); // 'staff' | 'catalog' | 'kms' | 'mis'

  // Confirm Modals for Leave
  const [confirmLeaveAction, setConfirmLeaveAction] = useState(null); // { action: 'approve' | 'reject', requestId: string }

  // Dessert State
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newStock, setNewStock] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('');

  // Article State
  const [newArticleTitle, setNewArticleTitle] = useState('');
  const [newArticleContent, setNewArticleContent] = useState('');
  const [newArticleCategory, setNewArticleCategory] = useState('sop');
  const [editingArticleId, setEditingArticleId] = useState(null);
  const [editArticleTitle, setEditArticleTitle] = useState('');
  const [editArticleContent, setEditArticleContent] = useState('');
  const [editArticleCategory, setEditArticleCategory] = useState('sop');

  // FAQ State
  const [newFaqQuestion, setNewFaqQuestion] = useState('');
  const [newFaqAnswer, setNewFaqAnswer] = useState('');
  const [newFaqPublished, setNewFaqPublished] = useState(true);
  const [editingFaqId, setEditingFaqId] = useState(null);
  const [editFaqQuestion, setEditFaqQuestion] = useState('');
  const [editFaqAnswer, setEditFaqAnswer] = useState('');
  const [editFaqPublished, setEditFaqPublished] = useState(true);

  // --- MIS State & Computations ---
  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const [inputTargetMonth, setInputTargetMonth] = useState(10);
  const [inputTargetYear, setInputTargetYear] = useState(2026);
  const [inputTargetAmount, setInputTargetAmount] = useState('20000000');
  const [targetSuccessMsg, setTargetSuccessMsg] = useState(false);

  // Filter low stock desserts (< 10)
  const lowStockDesserts = desserts.filter(d => d.stock < 10);

  // Active sales target for selected month & year (or fallback to first target or default)
  const activeTarget = salesTargets.find(
    t => Number(t.target_month) === Number(inputTargetMonth) && Number(t.target_year) === Number(inputTargetYear)
  ) || salesTargets[0] || { target_amount: 20000000, target_month: 10, target_year: 2026 };

  // Calculate Revenue from bestSellingDesserts (view_best_selling_desserts)
  const totalRevenueAchieved = bestSellingDesserts.reduce((acc, curr) => acc + (curr.total_revenue || 0), 0);
  const currentTargetAmount = activeTarget?.target_amount ? Number(activeTarget.target_amount) : 20000000;
  const progressPercentage = currentTargetAmount > 0
    ? (totalRevenueAchieved / currentTargetAmount) * 100
    : 0;

  // Best selling desserts metrics
  const maxUnitsSold = Math.max(...bestSellingDesserts.map(d => d.total_sold), 1);
  const totalUnitsSold = bestSellingDesserts.reduce((acc, d) => acc + (d.total_sold || 0), 0);

  // Cashier performance metrics
  const sortedCashiers = [...cashierPerformance].sort((a, b) => (b.total_revenue_generated || 0) - (a.total_revenue_generated || 0));
  const totalCashierRevenue = cashierPerformance.reduce((acc, c) => acc + (c.total_revenue_generated || 0), 0);
  const totalCashierTransactions = cashierPerformance.reduce((acc, c) => acc + (c.total_transactions_handled || 0), 0);

  // OAS Summary Metrics per Cashier (Attendance & Leave Requests)
  const cashierNameMap = cashierPerformance.reduce((acc, c) => {
    acc[c.cashier_id] = c.cashier_name;
    return acc;
  }, {});
  const oasUserIds = Array.from(new Set([
    ...cashierPerformance.map(c => c.cashier_id),
    ...attendances.map(a => a.user_id),
    ...leaveRequests.map(l => l.user_id)
  ])).filter(Boolean).sort((a, b) => a - b);

  const oasSummaryPerStaff = oasUserIds.map(uid => {
    const userAtt = attendances.filter(a => Number(a.user_id) === Number(uid));
    const onTimeCount = userAtt.filter(a => a.status === 'on_time').length;
    const lateCount = userAtt.filter(a => a.status === 'late').length;
    const totalAtt = userAtt.length;
    const onTimePct = totalAtt > 0 ? Math.round((onTimeCount / totalAtt) * 100) : 0;

    const userLeaves = leaveRequests.filter(l => Number(l.user_id) === Number(uid));
    const approvedLeaves = userLeaves.filter(l => l.status === 'approved').length;
    const pendingLeavesCount = userLeaves.filter(l => l.status === 'pending').length;
    const rejectedLeaves = userLeaves.filter(l => l.status === 'rejected').length;

    return {
      user_id: uid,
      name: cashierNameMap[uid] || `Staf #${uid}`,
      totalAtt,
      onTimeCount,
      lateCount,
      onTimePct,
      totalLeaves: userLeaves.length,
      approvedLeaves,
      pendingLeavesCount,
      rejectedLeaves
    };
  });

  const handleTargetSubmit = (e) => {
    e.preventDefault();
    if (!inputTargetAmount || Number(inputTargetAmount) <= 0) return;
    if (onSaveSalesTarget) {
      onSaveSalesTarget({
        target_month: Number(inputTargetMonth),
        target_year: Number(inputTargetYear),
        target_amount: Number(inputTargetAmount),
        manager_id: user?.user_id || 4
      });
    }
    setTargetSuccessMsg(true);
    setTimeout(() => setTargetSuccessMsg(false), 3000);
  };

  const handleMonthChange = (e) => {
    const selectedMonth = Number(e.target.value);
    setInputTargetMonth(selectedMonth);
    const existing = salesTargets.find(t => Number(t.target_month) === selectedMonth && Number(t.target_year) === Number(inputTargetYear));
    if (existing) {
      setInputTargetAmount(String(existing.target_amount));
    }
  };

  // --- Handlers for Leave Approvals ---
  const handleLeaveActionClick = (action, requestId) => {
    setConfirmLeaveAction({ action, requestId });
  };

  const confirmLeave = () => {
    if (!confirmLeaveAction) return;
    if (confirmLeaveAction.action === 'approve') {
      onApproveLeave(confirmLeaveAction.requestId);
    } else {
      onRejectLeave(confirmLeaveAction.requestId);
    }
    setConfirmLeaveAction(null);
  };

  // --- Handlers for Desserts ---
  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!newName || !newPrice || !newStock) return;
    onAddDessert({
      name: newName,
      price: Number(newPrice),
      stock: Number(newStock),
      image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' // default placeholder
    });
    setNewName('');
    setNewPrice('');
    setNewStock('');
  };

  const startEdit = (dessert) => {
    setEditingId(dessert.dessert_id);
    setEditName(dessert.name);
    setEditPrice(dessert.price);
    setEditStock(dessert.stock);
  };
  const cancelEdit = () => setEditingId(null);
  const saveEdit = (dessertId) => {
    onEditDessert({
      dessert_id: dessertId,
      name: editName,
      price: Number(editPrice),
      stock: Number(editStock),
      image: desserts.find(d => d.dessert_id === dessertId).image
    });
    setEditingId(null);
  };

  // --- Handlers for Articles ---
  const handleAddArticleSubmit = (e) => {
    e.preventDefault();
    if (!newArticleTitle || !newArticleContent) return;
    onAddArticle({
      title: newArticleTitle,
      content: newArticleContent,
      category: newArticleCategory,
      author_id: user.user_id
    });
    setNewArticleTitle('');
    setNewArticleContent('');
    setNewArticleCategory('sop');
  };

  const startEditArticle = (article) => {
    setEditingArticleId(article.article_id);
    setEditArticleTitle(article.title);
    setEditArticleContent(article.content);
    setEditArticleCategory(article.category);
  };
  const cancelEditArticle = () => setEditingArticleId(null);
  const saveEditArticle = (articleId) => {
    onEditArticle({
      article_id: articleId,
      title: editArticleTitle,
      content: editArticleContent,
      category: editArticleCategory,
      author_id: articles.find(a => a.article_id === articleId).author_id,
      created_at: articles.find(a => a.article_id === articleId).created_at
    });
    setEditingArticleId(null);
  };

  // --- Handlers for FAQs ---
  const handleAddFaqSubmit = (e) => {
    e.preventDefault();
    if (!newFaqQuestion || !newFaqAnswer) return;
    onAddFaq({
      question: newFaqQuestion,
      answer: newFaqAnswer,
      is_published: newFaqPublished,
      author_id: user.user_id
    });
    setNewFaqQuestion('');
    setNewFaqAnswer('');
    setNewFaqPublished(true);
  };

  const startEditFaq = (faq) => {
    setEditingFaqId(faq.faq_id);
    setEditFaqQuestion(faq.question);
    setEditFaqAnswer(faq.answer);
    setEditFaqPublished(faq.is_published);
  };
  const cancelEditFaq = () => setEditingFaqId(null);
  const saveEditFaq = (faqId) => {
    onEditFaq({
      faq_id: faqId,
      question: editFaqQuestion,
      answer: editFaqAnswer,
      is_published: editFaqPublished,
      author_id: faqs.find(f => f.faq_id === faqId).author_id,
      created_at: faqs.find(f => f.faq_id === faqId).created_at
    });
    setEditingFaqId(null);
  };

  const sidebarItems = [
    {
      id: 'staff', label: 'Staff & Attendance', icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ), badge: pendingLeaves.length
    },
    {
      id: 'catalog', label: 'Product Catalog', icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      )
    },
    {
      id: 'kms', label: 'FAQs & SOPs', icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      )
    },
    {
      id: 'mis', label: 'MIS & Analytics', icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ), badge: lowStockDesserts.length, badgeColor: 'bg-amber-600'
    },
    {
      id: 'employee-dss', label: 'Employee DSS', icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-3 0-5 2-5 5v3h10v-3c0-3-2-5-5-5zM12 2a2 2 0 012 2v1h-4V4a2 2 0 012-2z" />
        </svg>
      ), badge: null
    },
    {
      id: 'production-dss', label: 'Produksi & Restok DSS', icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
      ), badge: null
    },
    {
      id: 'menu-rules-es', label: 'Kelola Rules ES', icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
      ), badge: null
    },
  ];

  return (
    <div className="min-h-screen flex bg-brown-50">
      {/* Left Sidebar */}
      <aside className="w-64 bg-brown-900 text-white flex flex-col h-screen sticky top-0">
        <div className="p-5 border-b border-brown-700">
          <h1 className="text-lg font-bold">Manager Panel</h1>
          <p className="text-xs text-brown-400 mt-1">{user?.username}</p>
        </div>

        <nav className="flex-1 py-4 overflow-y-auto">
          {sidebarItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors ${activePage === item.id
                ? 'bg-brown-700 text-white border-r-4 border-brown-300'
                : 'text-brown-300 hover:bg-brown-800 hover:text-white'
                }`}
            >
              {item.icon}
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge > 0 && (
                <span className={`${item.badgeColor || 'bg-red-500'} text-white text-xs px-2 py-0.5 rounded-full`}>
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-brown-700">
          <button
            onClick={onLogout}
            className="w-full bg-brown-700 hover:bg-brown-600 px-4 py-2 rounded-md text-sm font-medium transition-colors border border-brown-600"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto">

        {/* Page: Staff & Attendance (Leave Approvals & Attendance Monitor) */}
        {activePage === 'staff' && (
          <div className="space-y-8">
            <h2 className="text-2xl font-bold text-brown-900">Staff Management</h2>

            {/* Leave Approvals Section */}
            <section className="bg-white rounded-lg shadow-sm border border-brown-200 overflow-hidden">
              <div className="bg-brown-100 px-6 py-4 border-b border-brown-200">
                <h3 className="text-xl font-bold text-brown-900">Leave Approvals</h3>
                <p className="text-sm text-brown-600">Review leave requests from staff</p>
              </div>

              <div className="p-6">
                {pendingLeaves.length === 0 ? (
                  <div className="text-center py-8 text-brown-500">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto mb-3 text-brown-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <p>No pending leave requests.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pendingLeaves.map(req => (
                      <div key={req.request_id} className="border border-brown-200 rounded-md p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div>
                          <p className="text-sm text-brown-500 mb-1">Requested on {new Date(req.request_date).toLocaleDateString()}</p>
                          <p className="font-medium text-brown-900">User ID: {req.user_id}</p>
                          <p className="text-brown-700 mt-1">
                            <span className="font-semibold">Duration:</span> {req.start_date} to {req.end_date}
                          </p>
                          <p className="text-brown-700 mt-1 bg-brown-50 p-2 rounded text-sm italic">
                            "{req.reason}"
                          </p>
                        </div>
                        <div className="flex gap-2 w-full md:w-auto">
                          <button
                            onClick={() => handleLeaveActionClick('approve', req.request_id)}
                            className="flex-1 md:flex-none bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-medium transition-colors"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleLeaveActionClick('reject', req.request_id)}
                            className="flex-1 md:flex-none bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded font-medium transition-colors"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Attendance Monitor Section */}
            <section className="bg-white rounded-lg shadow-sm border border-brown-200 overflow-hidden">
              <div className="bg-brown-100 px-6 py-4 border-b border-brown-200">
                <h3 className="text-xl font-bold text-brown-900">Attendance Monitor</h3>
                <p className="text-sm text-brown-600">Daily staff attendance records</p>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-brown-200">
                  <thead className="bg-brown-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-brown-700 uppercase tracking-wider">User ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-brown-700 uppercase tracking-wider">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-brown-700 uppercase tracking-wider">Clock In</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-brown-700 uppercase tracking-wider">Clock Out</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-brown-700 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-brown-100">
                    {attendances.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="px-6 py-8 text-center text-brown-500">
                          No attendance records found.
                        </td>
                      </tr>
                    ) : (
                      attendances.map((att) => (
                        <tr key={att.attendance_id} className="hover:bg-brown-50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-brown-900">
                            {att.user_id}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-brown-700">
                            {att.work_date}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-brown-700">
                            {att.clock_in_time ? new Date(att.clock_in_time).toLocaleTimeString('id-ID') : '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-brown-700">
                            {att.clock_out_time ? new Date(att.clock_out_time).toLocaleTimeString('id-ID') : '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${att.status === 'on_time' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                              }`}>
                              {att.status.replace('_', ' ')}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* Page: Product Catalog Management */}
        {activePage === 'catalog' && (
          <div className="space-y-8">
            <section className="bg-white rounded-lg shadow-sm border border-brown-200 overflow-hidden">
              <div className="bg-brown-100 px-6 py-4 border-b border-brown-200">
                <h2 className="text-xl font-bold text-brown-900">Product Catalog Management</h2>
                <p className="text-sm text-brown-600">Manage desserts, prices, and stock</p>
              </div>

              <div className="p-6">
                {/* Add New Dessert Form */}
                <form onSubmit={handleAddSubmit} className="mb-6 bg-brown-50 p-4 rounded border border-brown-200">
                  <h3 className="font-semibold text-brown-800 mb-3">Add New Dessert</h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                    <div>
                      <label className="block text-xs font-medium text-brown-700 mb-1">Name</label>
                      <input type="text" required value={newName} onChange={e => setNewName(e.target.value)} className="w-full border border-brown-300 rounded p-2 text-sm focus:ring-brown-500" placeholder="e.g. Chocolate Cake" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-brown-700 mb-1">Price (Rp)</label>
                      <input type="number" min="0" required value={newPrice} onChange={e => setNewPrice(e.target.value)} className="w-full border border-brown-300 rounded p-2 text-sm focus:ring-brown-500" placeholder="0" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-brown-700 mb-1">Initial Stock</label>
                      <input type="number" min="0" required value={newStock} onChange={e => setNewStock(e.target.value)} className="w-full border border-brown-300 rounded p-2 text-sm focus:ring-brown-500" placeholder="0" />
                    </div>
                    <div>
                      <button type="submit" className="w-full bg-brown-700 hover:bg-brown-800 text-white py-2 rounded text-sm font-medium transition-colors">
                        + Add Product
                      </button>
                    </div>
                  </div>
                </form>

                {/* Catalog Table */}
                <div className="overflow-x-auto border border-brown-200 rounded">
                  <table className="min-w-full divide-y divide-brown-200">
                    <thead className="bg-brown-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-brown-700 uppercase">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-brown-700 uppercase">Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-brown-700 uppercase">Price (Rp)</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-brown-700 uppercase">Stock</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-brown-700 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-brown-100">
                      {desserts.map((d) => (
                        <tr key={d.dessert_id} className="hover:bg-brown-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-brown-500">{d.dessert_id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-brown-900">
                            {editingId === d.dessert_id ? (
                              <input type="text" value={editName} onChange={e => setEditName(e.target.value)} className="border border-brown-300 rounded px-2 py-1 w-full" />
                            ) : d.name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-brown-700">
                            {editingId === d.dessert_id ? (
                              <input type="number" value={editPrice} onChange={e => setEditPrice(e.target.value)} className="border border-brown-300 rounded px-2 py-1 w-full" />
                            ) : d.price.toLocaleString('id-ID')}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-brown-700">
                            {editingId === d.dessert_id ? (
                              <input type="number" value={editStock} onChange={e => setEditStock(e.target.value)} className="border border-brown-300 rounded px-2 py-1 w-20" />
                            ) : d.stock}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-center">
                            {editingId === d.dessert_id ? (
                              <div className="flex justify-center space-x-2">
                                <button onClick={() => saveEdit(d.dessert_id)} className="text-green-600 hover:text-green-900">Save</button>
                                <button onClick={cancelEdit} className="text-gray-500 hover:text-gray-700">Cancel</button>
                              </div>
                            ) : (
                              <div className="flex justify-center space-x-4">
                                <button onClick={() => startEdit(d)} className="text-brown-600 hover:text-brown-900">Edit</button>
                                <button onClick={() => onDeleteDessert(d.dessert_id)} className="text-red-600 hover:text-red-900">Delete</button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                      {desserts.length === 0 && (
                        <tr>
                          <td colSpan="5" className="px-6 py-4 text-center text-brown-500">No desserts found.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* Page: KMS (FAQs & SOPs) */}
        {activePage === 'kms' && (
          <div className="space-y-8">
            <h2 className="text-2xl font-bold text-brown-900">Knowledge Management</h2>

            {/* Customer FAQs Management */}
            <section className="bg-white rounded-lg shadow-sm border border-brown-200 overflow-hidden">
              <div className="bg-brown-100 px-6 py-4 border-b border-brown-200">
                <h3 className="text-xl font-bold text-brown-900">Customer FAQs Management</h3>
                <p className="text-sm text-brown-600">Manage FAQ shown to buyers</p>
              </div>
              <div className="p-6">
                <form onSubmit={handleAddFaqSubmit} className="mb-6 bg-brown-50 p-4 rounded border border-brown-200">
                  <h4 className="font-semibold text-brown-800 mb-3">Add New FAQ</h4>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
                    <div className="col-span-1 md:col-span-3">
                      <label className="block text-xs font-medium text-brown-700 mb-1">Question</label>
                      <input type="text" required value={newFaqQuestion} onChange={e => setNewFaqQuestion(e.target.value)} className="w-full border border-brown-300 rounded p-2 text-sm focus:ring-brown-500" placeholder="e.g. Do you deliver?" />
                    </div>
                    <div className="col-span-1 flex items-center mt-6">
                      <label className="flex items-center space-x-2 text-sm text-brown-700 cursor-pointer">
                        <input type="checkbox" checked={newFaqPublished} onChange={e => setNewFaqPublished(e.target.checked)} className="rounded text-brown-600 focus:ring-brown-500" />
                        <span>Publish Immediately</span>
                      </label>
                    </div>
                    <div className="col-span-1 md:col-span-3">
                      <label className="block text-xs font-medium text-brown-700 mb-1">Answer</label>
                      <textarea required rows={2} value={newFaqAnswer} onChange={e => setNewFaqAnswer(e.target.value)} className="w-full border border-brown-300 rounded p-2 text-sm focus:ring-brown-500" placeholder="Answer here..."></textarea>
                    </div>
                    <div className="col-span-1 md:col-span-1 flex items-end justify-end h-full">
                      <button type="submit" className="w-full bg-brown-700 hover:bg-brown-800 text-white py-2 rounded text-sm font-medium transition-colors">
                        + Add FAQ
                      </button>
                    </div>
                  </div>
                </form>

                <div className="space-y-4">
                  {faqs.map(faq => (
                    <div key={faq.faq_id} className="border border-brown-200 rounded p-4">
                      {editingFaqId === faq.faq_id ? (
                        <div className="space-y-3">
                          <input type="text" value={editFaqQuestion} onChange={e => setEditFaqQuestion(e.target.value)} className="w-full border border-brown-300 rounded p-2 text-sm" />
                          <textarea rows={2} value={editFaqAnswer} onChange={e => setEditFaqAnswer(e.target.value)} className="w-full border border-brown-300 rounded p-2 text-sm"></textarea>
                          <label className="flex items-center space-x-2 text-sm text-brown-700">
                            <input type="checkbox" checked={editFaqPublished} onChange={e => setEditFaqPublished(e.target.checked)} className="rounded text-brown-600" />
                            <span>Published</span>
                          </label>
                          <div className="flex space-x-2">
                            <button onClick={() => saveEditFaq(faq.faq_id)} className="bg-green-600 text-white px-3 py-1 rounded text-sm">Save</button>
                            <button onClick={cancelEditFaq} className="bg-gray-400 text-white px-3 py-1 rounded text-sm">Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-bold text-brown-900">Q: {faq.question}</h4>
                            <div className="flex items-center space-x-3">
                              <span className={`text-xs px-2 py-1 rounded-full ${faq.is_published ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                                {faq.is_published ? 'Published' : 'Draft'}
                              </span>
                              <button onClick={() => startEditFaq(faq)} className="text-blue-600 text-sm hover:underline">Edit</button>
                              <button onClick={() => onDeleteFaq(faq.faq_id)} className="text-red-600 text-sm hover:underline">Delete</button>
                            </div>
                          </div>
                          <p className="text-sm text-brown-700"><span className="font-semibold">A:</span> {faq.answer}</p>
                        </div>
                      )}
                    </div>
                  ))}
                  {faqs.length === 0 && <p className="text-brown-500 text-sm text-center">No FAQs available.</p>}
                </div>
              </div>
            </section>

            {/* SOP & Recipes Management */}
            <section className="bg-white rounded-lg shadow-sm border border-brown-200 overflow-hidden">
              <div className="bg-brown-100 px-6 py-4 border-b border-brown-200">
                <h3 className="text-xl font-bold text-brown-900">SOP & Recipes Management</h3>
                <p className="text-sm text-brown-600">Manage internal knowledge articles for cashiers</p>
              </div>
              <div className="p-6">
                <form onSubmit={handleAddArticleSubmit} className="mb-6 bg-brown-50 p-4 rounded border border-brown-200">
                  <h4 className="font-semibold text-brown-800 mb-3">Add New Article</h4>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
                    <div className="col-span-1 md:col-span-2">
                      <label className="block text-xs font-medium text-brown-700 mb-1">Title</label>
                      <input type="text" required value={newArticleTitle} onChange={e => setNewArticleTitle(e.target.value)} className="w-full border border-brown-300 rounded p-2 text-sm focus:ring-brown-500" placeholder="e.g. Closing Procedures" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-brown-700 mb-1">Category</label>
                      <select value={newArticleCategory} onChange={e => setNewArticleCategory(e.target.value)} className="w-full border border-brown-300 rounded p-2 text-sm focus:ring-brown-500">
                        <option value="sop">SOP</option>
                        <option value="recipe">Recipe</option>
                        <option value="troubleshooting">Troubleshooting</option>
                      </select>
                    </div>
                    <div className="col-span-1 md:col-span-3">
                      <label className="block text-xs font-medium text-brown-700 mb-1">Content</label>
                      <textarea required rows={3} value={newArticleContent} onChange={e => setNewArticleContent(e.target.value)} className="w-full border border-brown-300 rounded p-2 text-sm focus:ring-brown-500" placeholder="Article content..."></textarea>
                    </div>
                    <div className="col-span-1 md:col-span-1 flex items-end justify-end h-full">
                      <button type="submit" className="w-full bg-brown-700 hover:bg-brown-800 text-white py-2 rounded text-sm font-medium transition-colors">
                        + Add Article
                      </button>
                    </div>
                  </div>
                </form>

                <div className="space-y-4">
                  {articles.map(article => (
                    <div key={article.article_id} className="border border-brown-200 rounded p-4">
                      {editingArticleId === article.article_id ? (
                        <div className="space-y-3">
                          <input type="text" value={editArticleTitle} onChange={e => setEditArticleTitle(e.target.value)} className="w-full border border-brown-300 rounded p-2 text-sm" />
                          <select value={editArticleCategory} onChange={e => setEditArticleCategory(e.target.value)} className="w-full border border-brown-300 rounded p-2 text-sm">
                            <option value="sop">SOP</option>
                            <option value="recipe">Recipe</option>
                            <option value="troubleshooting">Troubleshooting</option>
                          </select>
                          <textarea rows={3} value={editArticleContent} onChange={e => setEditArticleContent(e.target.value)} className="w-full border border-brown-300 rounded p-2 text-sm"></textarea>
                          <div className="flex space-x-2">
                            <button onClick={() => saveEditArticle(article.article_id)} className="bg-green-600 text-white px-3 py-1 rounded text-sm">Save</button>
                            <button onClick={cancelEditArticle} className="bg-gray-400 text-white px-3 py-1 rounded text-sm">Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <h5 className="font-bold text-brown-900">{article.title}</h5>
                            <div className="flex items-center space-x-2">
                              <span className="bg-brown-100 text-brown-800 text-xs px-2 py-1 rounded-full capitalize">{article.category}</span>
                              <button onClick={() => startEditArticle(article)} className="text-blue-600 text-sm hover:underline">Edit</button>
                              <button onClick={() => onDeleteArticle(article.article_id)} className="text-red-600 text-sm hover:underline">Delete</button>
                            </div>
                          </div>
                          <p className="text-sm text-brown-700 whitespace-pre-wrap">{article.content}</p>
                        </div>
                      )}
                    </div>
                  ))}
                  {articles.length === 0 && <p className="text-brown-500 text-sm text-center">No articles available.</p>}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* Page: MIS & Analytics */}
        {activePage === 'mis' && (
          <div className="space-y-8">
            {/* Header Banner */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-brown-900 via-brown-800 to-brown-900 p-6 rounded-xl text-white shadow-md border border-brown-700">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="bg-brown-700/80 text-amber-300 text-xs px-2.5 py-0.5 rounded-full font-semibold border border-brown-600">
                    Executive MIS Module
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-brown-300">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    Live Analytics
                  </span>
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-white">MIS & Business Analytics</h2>
                <p className="text-sm text-brown-200 mt-1">
                  Dashboard terpadu eksekutif: Target Penjualan, Analisis Produk Terlaris, Leaderboard Kasir, dan Manajemen Peringatan Stok.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-brown-800/80 px-4 py-2 rounded-lg border border-brown-700 text-right">
                  <p className="text-xs text-brown-300">Periode Aktif</p>
                  <p className="text-sm font-bold text-amber-200">
                    {monthNames[inputTargetMonth - 1]} {inputTargetYear}
                  </p>
                </div>
              </div>
            </div>

            {/* Quick KPI Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-brown-200 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-brown-500 uppercase tracking-wider">Total Pendapatan</p>
                  <p className="text-2xl font-extrabold text-brown-900 mt-1">
                    Rp {totalRevenueAchieved.toLocaleString('id-ID')}
                  </p>
                  <p className="text-xs text-emerald-600 font-semibold mt-1 flex items-center gap-1">
                    <span>↑</span> Dari Transaksi Selesai
                  </p>
                </div>
                <div className="w-12 h-12 bg-brown-100 rounded-lg flex items-center justify-center text-brown-700">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-brown-200 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-brown-500 uppercase tracking-wider">Target Bulanan</p>
                  <p className="text-2xl font-extrabold text-brown-900 mt-1">
                    Rp {currentTargetAmount.toLocaleString('id-ID')}
                  </p>
                  <p className="text-xs text-brown-600 mt-1">
                    {monthNames[inputTargetMonth - 1]} {inputTargetYear}
                  </p>
                </div>
                <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center text-amber-800">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-brown-200 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-brown-500 uppercase tracking-wider">Pencapaian Target</p>
                  <p className="text-2xl font-extrabold text-brown-900 mt-1">
                    {progressPercentage.toFixed(1)}%
                  </p>
                  <p className={`text-xs font-semibold mt-1 ${progressPercentage >= 100 ? 'text-emerald-600' : 'text-amber-700'}`}>
                    {progressPercentage >= 100 ? '🎉 Target Tercapai!' : `Sisa Rp ${(Math.max(0, currentTargetAmount - totalRevenueAchieved)).toLocaleString('id-ID')}`}
                  </p>
                </div>
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${progressPercentage >= 100 ? 'bg-emerald-100 text-emerald-700' : 'bg-brown-100 text-brown-700'}`}>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-brown-200 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-brown-500 uppercase tracking-wider">Peringatan Stok</p>
                  <p className="text-2xl font-extrabold text-brown-900 mt-1">
                    {lowStockDesserts.length} <span className="text-sm font-normal text-brown-600">Menu</span>
                  </p>
                  <p className={`text-xs font-semibold mt-1 ${lowStockDesserts.length > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {lowStockDesserts.length > 0 ? '⚠️ Memerlukan Restock Segera' : '✓ Stok Terkendali'}
                  </p>
                </div>
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${lowStockDesserts.length > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
              </div>
            </div>

            {/* 4 Main Visual Reporting Widgets (2x2 Grid) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

              {/* Widget 1: Sales Target Progress */}
              <section className="bg-white rounded-xl shadow-sm border border-brown-200 overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="bg-brown-100 px-6 py-4 border-b border-brown-200 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-brown-900 flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-brown-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                        Widget 1: Sales Target Progress
                      </h3>
                      <p className="text-xs text-brown-600 mt-0.5">Tabel: sales_targets • Evaluasi Capaian Pendapatan</p>
                    </div>
                    <span className="bg-brown-200 text-brown-800 text-xs px-2.5 py-1 rounded font-medium">
                      Bulan {inputTargetMonth}/{inputTargetYear}
                    </span>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* Visual Progress Bar Section */}
                    <div className="bg-brown-50 p-5 rounded-lg border border-brown-200">
                      <div className="flex justify-between items-baseline mb-2">
                        <span className="text-xs font-semibold text-brown-700 uppercase tracking-wider">
                          Realisasi vs Target Penjualan
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={`text-sm font-extrabold px-2.5 py-0.5 rounded-full ${progressPercentage >= 100 ? 'bg-emerald-100 text-emerald-800' : 'bg-brown-200 text-brown-800'}`}>
                            {progressPercentage.toFixed(1)}% Tercapai
                          </span>
                        </div>
                      </div>

                      {/* Main Progress Bar */}
                      <div className="w-full bg-brown-200 rounded-full h-6 p-1 relative shadow-inner overflow-hidden mb-2">
                        <div
                          className="bg-gradient-to-r from-amber-600 via-brown-600 to-emerald-600 h-full rounded-full transition-all duration-700 shadow flex items-center justify-end pr-2 text-[10px] font-bold text-white tracking-wider"
                          style={{ width: `${Math.min(Math.max(progressPercentage, 5), 100)}%` }}
                        >
                          {progressPercentage >= 15 ? `${progressPercentage.toFixed(1)}%` : ''}
                        </div>
                      </div>

                      {/* Scale Indicators */}
                      <div className="flex justify-between text-[11px] text-brown-500 font-medium px-1">
                        <span>0%</span>
                        <span>25%</span>
                        <span>50%</span>
                        <span>75%</span>
                        <span>100% (Target)</span>
                      </div>

                      {/* Financial Metrics Split */}
                      <div className="mt-4 pt-4 border-t border-brown-200 grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-brown-500">Total Pendapatan Saat Ini:</p>
                          <p className="text-base font-bold text-brown-900">
                            Rp {totalRevenueAchieved.toLocaleString('id-ID')}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-brown-500">Target Nominal Ditetapkan:</p>
                          <p className="text-base font-bold text-brown-900">
                            Rp {currentTargetAmount.toLocaleString('id-ID')}
                          </p>
                        </div>
                      </div>

                      <div className="mt-2 text-xs text-brown-700 italic text-center">
                        {progressPercentage >= 100 ? (
                          <span className="text-emerald-700 font-semibold">
                            ✓ Target penjualan bulan ini telah terlampaui sebesar Rp {(totalRevenueAchieved - currentTargetAmount).toLocaleString('id-ID')}!
                          </span>
                        ) : (
                          <span>
                            Diperlukan <strong className="text-brown-900">Rp {(currentTargetAmount - totalRevenueAchieved).toLocaleString('id-ID')}</strong> lagi untuk mencapai target 100%.
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Target View (Read-only for Manager; Set by Owner) */}
                    <div className="border border-brown-200 p-4 rounded-lg bg-brown-50/40">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-bold text-brown-800">
                          Filter Periode Target Penjualan
                        </h4>
                        <span className="text-[11px] font-semibold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300">
                          Ditetapkan oleh Owner
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-brown-700 mb-1">Bulan</label>
                          <select
                            value={inputTargetMonth}
                            onChange={handleMonthChange}
                            className="w-full border border-brown-300 rounded-md p-2 text-sm focus:ring-brown-500 focus:border-brown-500 bg-white"
                          >
                            {monthNames.map((m, idx) => (
                              <option key={idx + 1} value={idx + 1}>{m}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-brown-700 mb-1">Tahun</label>
                          <input
                            type="number"
                            min="2020"
                            max="2030"
                            value={inputTargetYear}
                            onChange={e => setInputTargetYear(e.target.value)}
                            className="w-full border border-brown-300 rounded-md p-2 text-sm focus:ring-brown-500 focus:border-brown-500 bg-white"
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-brown-500 mt-2">
                        * Perubahan nominal target penjualan bulanan hanya dapat dilakukan melalui akun <strong>Owner</strong>.
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Widget 4: Inventory Warning (Peringatan Stok) */}
              <section className="bg-white rounded-xl shadow-sm border border-brown-200 overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="bg-brown-100 px-6 py-4 border-b border-brown-200 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-brown-900 flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        Widget 4: Inventory Warning (Peringatan Stok)
                      </h3>
                      <p className="text-xs text-brown-600 mt-0.5">Filter tabel desserts: Produk dengan persediaan &lt; 10 unit</p>
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded font-bold ${lowStockDesserts.length > 0 ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {lowStockDesserts.length} Perlu Restock
                    </span>
                  </div>

                  <div className="p-6">
                    {lowStockDesserts.length > 0 ? (
                      <div className="space-y-4">
                        {/* Alert Summary Box */}
                        <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-lg">
                          <div className="flex items-start">
                            <div className="flex-shrink-0">
                              <svg className="h-5 w-5 text-amber-600" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                              </svg>
                            </div>
                            <div className="ml-3">
                              <h4 className="text-xs font-bold text-amber-900 uppercase">
                                Peringatan Stok Minimum (&lt; 10 Unit)
                              </h4>
                              <p className="text-xs text-amber-800 mt-0.5">
                                Ditemukan <strong>{lowStockDesserts.length} menu dessert</strong> yang hampir habis. Warna <span className="text-red-700 font-bold">Merah</span> menandakan stok kritis (&lt; 5 unit) dan <span className="text-amber-700 font-bold">Kuning</span> menandakan stok menipis (&lt; 10 unit).
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* List of Warning Items */}
                        <div className="space-y-3">
                          {lowStockDesserts.map((d) => {
                            const isCritical = d.stock < 5;
                            return (
                              <div
                                key={d.dessert_id}
                                className={`p-4 rounded-lg border transition-all ${isCritical
                                  ? 'bg-red-50/70 border-red-300 text-red-950'
                                  : 'bg-amber-50/70 border-amber-300 text-amber-950'
                                  }`}
                              >
                                <div className="flex items-center justify-between gap-2 mb-2">
                                  <div className="flex items-center gap-2">
                                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${isCritical
                                      ? 'bg-red-200 text-red-800 border border-red-300'
                                      : 'bg-amber-200 text-amber-800 border border-amber-300'
                                      }`}>
                                      {isCritical ? '🚨 Stok Kritis' : '⚠️ Stok Menipis'}
                                    </span>
                                    <h4 className="font-bold text-sm text-brown-900">
                                      {d.name}
                                    </h4>
                                  </div>
                                  <span className="text-xs font-semibold text-brown-600">
                                    ID #{d.dessert_id}
                                  </span>
                                </div>

                                <div className="flex items-center justify-between text-xs text-brown-700 mb-2">
                                  <span>Harga: Rp {Number(d.price).toLocaleString('id-ID')}</span>
                                  <span className="font-extrabold text-sm">
                                    Tersisa: <span className={isCritical ? 'text-red-700' : 'text-amber-800'}>{d.stock} unit</span>
                                  </span>
                                </div>

                                {/* Mini Stock Meter */}
                                <div className="w-full bg-white/80 rounded-full h-2 overflow-hidden border border-brown-200">
                                  <div
                                    className={`h-full rounded-full transition-all duration-500 ${isCritical ? 'bg-red-500' : 'bg-amber-500'}`}
                                    style={{ width: `${Math.max((d.stock / 10) * 100, 10)}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="py-12 text-center bg-brown-50 rounded-lg border border-dashed border-brown-300">
                        <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-3">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <h4 className="font-bold text-brown-900 text-sm">Semua Persediaan Aman</h4>
                        <p className="text-xs text-brown-600 mt-1 max-w-xs mx-auto">
                          Tidak ada produk dengan stok di bawah 10 unit saat ini. Semua dessert memiliki persediaan mencukupi.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 bg-brown-50 border-t border-brown-200 flex justify-between items-center text-xs">
                  <span className="text-brown-600">
                    Ingin mengubah atau menambah stok produk?
                  </span>
                  <button
                    onClick={() => setActivePage('catalog')}
                    className="text-brown-800 font-bold hover:text-brown-950 hover:underline flex items-center gap-1"
                  >
                    Buka Tab Product Catalog →
                  </button>
                </div>
              </section>

              {/* Widget 2: Best Selling Desserts (view_best_selling_desserts) */}
              <section className="bg-white rounded-xl shadow-sm border border-brown-200 overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="bg-brown-100 px-6 py-4 border-b border-brown-200 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-brown-900 flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-brown-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                        </svg>
                        Widget 2: Best Selling Desserts
                      </h3>
                      <p className="text-xs text-brown-600 mt-0.5">SQL View: view_best_selling_desserts • Peringkat Penjualan</p>
                    </div>
                    <span className="bg-brown-200 text-brown-800 text-xs px-2.5 py-1 rounded font-medium">
                      Total: {totalUnitsSold} Porsi Terjual
                    </span>
                  </div>

                  <div className="p-6">
                    <div className="overflow-x-auto border border-brown-200 rounded-lg">
                      <table className="min-w-full divide-y divide-brown-200 text-sm">
                        <thead className="bg-brown-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-bold text-brown-700 uppercase">Rank & Menu</th>
                            <th className="px-4 py-3 text-center text-xs font-bold text-brown-700 uppercase">Terjual</th>
                            <th className="px-4 py-3 text-right text-xs font-bold text-brown-700 uppercase">Total Pendapatan</th>
                            <th className="px-4 py-3 text-left text-xs font-bold text-brown-700 uppercase">Visual Proporsi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-brown-100 bg-white">
                          {bestSellingDesserts.map((item, index) => {
                            const percentOfMax = Math.round((item.total_sold / maxUnitsSold) * 100);
                            const percentOfTotal = totalUnitsSold > 0 ? Math.round((item.total_sold / totalUnitsSold) * 100) : 0;
                            return (
                              <tr key={item.dessert_id} className="hover:bg-brown-50/50 transition-colors">
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex items-center gap-2">
                                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${index === 0
                                      ? 'bg-amber-400 text-amber-950 ring-2 ring-amber-200'
                                      : index === 1
                                        ? 'bg-gray-300 text-gray-800'
                                        : index === 2
                                          ? 'bg-amber-700 text-amber-100'
                                          : 'bg-brown-100 text-brown-700'
                                      }`}>
                                      {index + 1}
                                    </span>
                                    <div>
                                      <p className="font-semibold text-brown-900">{item.name}</p>
                                      <p className="text-[11px] text-brown-500">ID #{item.dessert_id}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-center">
                                  <span className="font-bold text-brown-900 bg-brown-100 px-2 py-0.5 rounded text-xs">
                                    {item.total_sold} porsi
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-right font-bold text-brown-800">
                                  Rp {Number(item.total_revenue).toLocaleString('id-ID')}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap min-w-[140px]">
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 bg-brown-100 rounded-full h-2.5 overflow-hidden">
                                      <div
                                        className="bg-gradient-to-r from-brown-500 to-amber-600 h-full rounded-full transition-all duration-500"
                                        style={{ width: `${percentOfMax}%` }}
                                      />
                                    </div>
                                    <span className="text-[11px] text-brown-600 font-semibold w-9 text-right">
                                      {percentOfTotal}%
                                    </span>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-brown-50 border-t border-brown-200 flex justify-between items-center text-xs text-brown-600">
                  <span>Menu terlaris utama: <strong className="text-brown-900">{bestSellingDesserts[0]?.name || '-'}</strong></span>
                  <span>Akumulasi: <strong className="text-brown-900">Rp {totalRevenueAchieved.toLocaleString('id-ID')}</strong></span>
                </div>
              </section>

              {/* Widget 3: Cashier Performance Leaderboard (view_cashier_performance) */}
              <section className="bg-white rounded-xl shadow-sm border border-brown-200 overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="bg-brown-100 px-6 py-4 border-b border-brown-200 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-brown-900 flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                        </svg>
                        Widget 3: Cashier Performance Leaderboard
                      </h3>
                      <p className="text-xs text-brown-600 mt-0.5">SQL View: view_cashier_performance • Peringkat Efektivitas Kasir</p>
                    </div>
                    <span className="bg-brown-200 text-brown-800 text-xs px-2.5 py-1 rounded font-medium">
                      {totalCashierTransactions} Transaksi Kasir
                    </span>
                  </div>

                  <div className="p-6">
                    <div className="overflow-x-auto border border-brown-200 rounded-lg">
                      <table className="min-w-full divide-y divide-brown-200 text-sm">
                        <thead className="bg-brown-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-bold text-brown-700 uppercase">Peringkat & Kasir</th>
                            <th className="px-4 py-3 text-center text-xs font-bold text-brown-700 uppercase">Transaksi</th>
                            <th className="px-4 py-3 text-right text-xs font-bold text-brown-700 uppercase">Total Revenue</th>
                            <th className="px-4 py-3 text-right text-xs font-bold text-brown-700 uppercase">Rata-rata/Struk</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-brown-100 bg-white">
                          {sortedCashiers.map((c, index) => {
                            const avgPerTx = c.total_transactions_handled > 0
                              ? Math.round(c.total_revenue_generated / c.total_transactions_handled)
                              : 0;
                            const shareOfRevenue = totalCashierRevenue > 0
                              ? Math.round((c.total_revenue_generated / totalCashierRevenue) * 100)
                              : 0;
                            return (
                              <tr key={c.cashier_id} className={`hover:bg-brown-50/50 transition-colors ${index === 0 ? 'bg-amber-50/30' : ''}`}>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex items-center gap-2">
                                    <div className="flex items-center justify-center">
                                      {index === 0 && <span className="text-base" title="Peringkat 1">🥇</span>}
                                      {index === 1 && <span className="text-base" title="Peringkat 2">🥈</span>}
                                      {index === 2 && <span className="text-base" title="Peringkat 3">🥉</span>}
                                      {index > 2 && <span className="w-5 text-center text-xs text-brown-500 font-bold">#{index + 1}</span>}
                                    </div>
                                    <div>
                                      <p className="font-semibold text-brown-900">{c.cashier_name}</p>
                                      <p className="text-[11px] text-brown-500">ID Kasir: {c.cashier_id}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-center">
                                  <span className="font-bold text-brown-900 bg-brown-100 px-2 py-0.5 rounded text-xs">
                                    {c.total_transactions_handled} tx
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-right">
                                  <p className="font-bold text-brown-900">
                                    Rp {Number(c.total_revenue_generated).toLocaleString('id-ID')}
                                  </p>
                                  <p className="text-[10px] text-brown-500">
                                    {shareOfRevenue}% dari total
                                  </p>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-right text-xs font-semibold text-brown-700">
                                  Rp {avgPerTx.toLocaleString('id-ID')}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-brown-50 border-t border-brown-200 flex justify-between items-center text-xs text-brown-600">
                  <span>Top Performer: <strong className="text-brown-900">{sortedCashiers[0]?.cashier_name || '-'}</strong></span>
                  <span>Total Dikelola: <strong className="text-brown-900">Rp {totalCashierRevenue.toLocaleString('id-ID')}</strong></span>
                </div>
              </section>

              {/* Widget 5: Rekap OAS Staf & Kasir (Kehadiran & Cuti) */}
              <section className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-brown-200 overflow-hidden">
                <div className="bg-brown-100 px-6 py-4 border-b border-brown-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-brown-900 flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-brown-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      Rekap OAS Staf & Kasir (Presensi & Cuti)
                    </h3>
                    <p className="text-xs text-brown-600 mt-0.5">
                      Integrasi modul OAS (Attendances & Leave Requests) — ringkasan kedisiplinan dan frekuensi cuti per kasir
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="bg-brown-200 text-brown-800 px-2.5 py-1 rounded font-medium">
                      {attendances.length} Log Presensi
                    </span>
                    <span className="bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-1 rounded font-medium">
                      {leaveRequests.length} Pengajuan Cuti
                    </span>
                  </div>
                </div>

                <div className="p-6">
                  {oasSummaryPerStaff.length === 0 ? (
                    <div className="text-center py-8 text-brown-500 text-sm">
                      Belum ada data presensi atau cuti staf dari modul OAS.
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-brown-200 rounded-lg">
                      <table className="min-w-full divide-y divide-brown-200 text-sm">
                        <thead className="bg-brown-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-bold text-brown-700 uppercase">Nama Kasir / Staf</th>
                            <th className="px-4 py-3 text-center text-xs font-bold text-brown-700 uppercase">Total Hadir</th>
                            <th className="px-4 py-3 text-center text-xs font-bold text-brown-700 uppercase">Tepat Waktu</th>
                            <th className="px-4 py-3 text-center text-xs font-bold text-brown-700 uppercase">Terlambat</th>
                            <th className="px-4 py-3 text-center text-xs font-bold text-brown-700 uppercase">Cuti Disetujui</th>
                            <th className="px-4 py-3 text-center text-xs font-bold text-brown-700 uppercase">Cuti Pending</th>
                            <th className="px-4 py-3 text-center text-xs font-bold text-brown-700 uppercase">Cuti Ditolak</th>
                            <th className="px-4 py-3 text-center text-xs font-bold text-brown-700 uppercase">Total Cuti/Izin</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-brown-100 bg-white">
                          {oasSummaryPerStaff.map(staff => (
                            <tr key={staff.user_id} className="hover:bg-brown-50/50 transition-colors">
                              <td className="px-4 py-3 whitespace-nowrap">
                                <p className="font-semibold text-brown-900">{staff.name}</p>
                                <p className="text-[11px] text-brown-500">ID Staf: {staff.user_id}</p>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-center font-bold text-brown-900">
                                {staff.totalAtt} hari
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-center">
                                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  {staff.onTimeCount}x ({staff.onTimePct}%)
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-center">
                                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${staff.lateCount > 0 ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-gray-50 text-gray-500'}`}>
                                  {staff.lateCount}x
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-center">
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                  {staff.approvedLeaves} kali
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-center">
                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${staff.pendingLeavesCount > 0 ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-gray-50 text-gray-500'}`}>
                                  {staff.pendingLeavesCount}
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-center">
                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${staff.rejectedLeaves > 0 ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-gray-50 text-gray-500'}`}>
                                  {staff.rejectedLeaves} kali
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-center font-extrabold text-brown-900">
                                {staff.totalLeaves} kali
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="p-4 bg-brown-50 border-t border-brown-200 flex flex-wrap justify-between items-center gap-2 text-xs text-brown-600">
                  <span>
                    Total Cuti Disetujui: <strong className="text-brown-900">{leaveRequests.filter(l => l.status === 'approved').length} kali</strong>
                  </span>
                  <span>
                    Menunggu Persetujuan: <strong className="text-amber-800">{pendingLeaves.length} pengajuan</strong>
                  </span>
                  <span>
                    Total Cuti Ditolak: <strong className="text-rose-700">{leaveRequests.filter(l => l.status === 'rejected').length} kali</strong>
                  </span>
                </div>
              </section>

            </div>
          </div>
        )}

        {/* Page: Employee DSS */}
        {activePage === 'employee-dss' && (
          <EmployeeDSS />
        )}

        {/* Page: Production DSS */}
        {activePage === 'production-dss' && (
          <ProductionDSS desserts={desserts} />
        )}

        {/* Page: Kelola Rules ES (Forward Chaining) */}
        {activePage === 'menu-rules-es' && (
          <MenuRulesES desserts={desserts} />
        )}
      </main>

      {/* Confirmation Modal for Leave Approval */}
      {confirmLeaveAction && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-sm w-full mx-4 p-6">
            <h3 className="text-lg font-bold text-brown-900 mb-2">
              Konfirmasi {confirmLeaveAction.action === 'approve' ? 'Approve' : 'Reject'}
            </h3>
            <p className="text-brown-700 mb-6">
              Apakah Anda yakin ingin <span className="font-bold">{confirmLeaveAction.action}</span> request ini?
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setConfirmLeaveAction(null)}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-brown-800 rounded font-medium transition-colors"
              >
                Batal
              </button>
              <button
                onClick={confirmLeave}
                className={`px-4 py-2 text-white rounded font-medium transition-colors ${confirmLeaveAction.action === 'approve'
                  ? 'bg-green-600 hover:bg-green-700'
                  : 'bg-red-600 hover:bg-red-700'
                  }`}
              >
                Ya, Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
