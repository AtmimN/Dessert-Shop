import { useState, useEffect } from 'react'
import Login from './components/Login'
import Catalog from './components/Catalog'
import Cart from './components/Cart'
import Receipt from './components/Receipt'
import CashierDashboard from './components/CashierDashboard'
import ManagerDashboard from './components/ManagerDashboard'
import OwnerDashboard from './components/OwnerDashboard'
import EditProfileModal from './components/EditProfileModal'
import {
  fetchDesserts,
  createDessertApi,
  updateDessertApi,
  deleteDessertApi,
  fetchTransactions,
  checkoutOrderApi,
  approveTransactionApi,
  fetchAttendances,
  clockInApi,
  clockOutApi,
  fetchLeaveRequests,
  submitLeaveRequestApi,
  updateLeaveStatusApi,
  fetchArticles,
  createArticleApi,
  updateArticleApi,
  deleteArticleApi,
  fetchFaqs,
  createFaqApi,
  updateFaqApi,
  deleteFaqApi,
  fetchSalesTargets,
  saveSalesTargetApi,
  fetchBestSellersAnalytics,
  fetchCashierPerformanceAnalytics,
  updateProfileApi
} from './services/api'
import {
  mockTransactions,
  mockAttendances,
  mockLeaveRequests,
  mockDesserts,
  mockArticles,
  mockFaqs,
  mockSalesTargets,
  mockBestSellingDesserts,
  mockCashierPerformance
} from './data'

function App() {
  const [currentUser, setCurrentUser] = useState(null)
  // Pages: 'login', 'catalog', 'cart', 'receipt', 'cashier-dashboard', 'manager-dashboard'
  const [currentPage, setCurrentPage] = useState('login')
  const [cart, setCart] = useState([])
  const [orderDetails, setOrderDetails] = useState(null)
  const [showProfileModal, setShowProfileModal] = useState(false)

  // States
  const [transactions, setTransactions] = useState(mockTransactions)
  const [attendances, setAttendances] = useState(mockAttendances)
  const [leaveRequests, setLeaveRequests] = useState(mockLeaveRequests)
  const [desserts, setDesserts] = useState(mockDesserts)
  const [articles, setArticles] = useState(mockArticles)
  const [faqs, setFaqs] = useState(mockFaqs)
  const [salesTargets, setSalesTargets] = useState(mockSalesTargets)
  const [bestSellingDesserts, setBestSellingDesserts] = useState(mockBestSellingDesserts)
  const [cashierPerformance, setCashierPerformance] = useState(mockCashierPerformance)

  // Load all real data from MySQL on initial mount
  useEffect(() => {
    loadDesserts();
    loadTransactions();
    loadAttendances();
    loadLeaveRequests();
    loadArticles();
    loadFaqs();
    loadSalesTargets();
    loadAnalytics();
  }, []);

  const loadDesserts = async () => {
    try {
      const data = await fetchDesserts();
      if (data && data.length > 0) setDesserts(data);
    } catch (err) {
      console.warn("Using fallback mock desserts:", err);
    }
  };

  const loadTransactions = async () => {
    try {
      const data = await fetchTransactions();
      if (data && data.length > 0) setTransactions(data);
    } catch (err) {
      console.warn("Using fallback mock transactions:", err);
    }
  };

  const loadAttendances = async () => {
    try {
      const data = await fetchAttendances();
      if (data && data.length > 0) setAttendances(data);
    } catch (err) {
      console.warn("Using fallback mock attendances:", err);
    }
  };

  const loadLeaveRequests = async () => {
    try {
      const data = await fetchLeaveRequests();
      if (data && data.length > 0) setLeaveRequests(data);
    } catch (err) {
      console.warn("Using fallback mock leave requests:", err);
    }
  };

  const loadArticles = async () => {
    try {
      const data = await fetchArticles();
      if (data && data.length > 0) setArticles(data);
    } catch (err) {
      console.warn("Using fallback mock articles:", err);
    }
  };

  const loadFaqs = async () => {
    try {
      const data = await fetchFaqs();
      if (data && data.length > 0) setFaqs(data);
    } catch (err) {
      console.warn("Using fallback mock faqs:", err);
    }
  };

  const loadSalesTargets = async () => {
    try {
      const data = await fetchSalesTargets();
      if (data && data.length > 0) setSalesTargets(data);
    } catch (err) {
      console.warn("Using fallback mock sales targets:", err);
    }
  };

  const loadAnalytics = async () => {
    try {
      const [bestSellers, cashierPerf] = await Promise.all([
        fetchBestSellersAnalytics(),
        fetchCashierPerformanceAnalytics()
      ]);
      if (bestSellers && bestSellers.length > 0) setBestSellingDesserts(bestSellers);
      if (cashierPerf && cashierPerf.length > 0) setCashierPerformance(cashierPerf);
    } catch (err) {
      console.warn("Using fallback mock analytics:", err);
    }
  };

  const handleLogin = (user) => {
    setCurrentUser(user);
    if (user && user.role === 'cashier') {
      setCurrentPage('cashier-dashboard');
    } else if (user && user.role === 'manager') {
      setCurrentPage('manager-dashboard');
    } else if (user && user.role === 'owner') {
      setCurrentPage('owner-dashboard');
    } else {
      setCurrentPage('catalog');
    }
  }

  const handleAddToCart = (dessert, change) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find(item => item.dessert_id === dessert.dessert_id);

      if (existingItem) {
        const newQuantity = existingItem.quantity + change;
        if (newQuantity <= 0) {
          return prevCart.filter(item => item.dessert_id !== dessert.dessert_id);
        }
        return prevCart.map(item =>
          item.dessert_id === dessert.dessert_id
            ? { ...item, quantity: newQuantity }
            : item
        );
      } else if (change > 0) {
        return [...prevCart, { ...dessert, quantity: change }];
      }
      return prevCart;
    });
  }

  const handleCheckout = async (details) => {
    try {
      const payload = {
        buyer_id: currentUser ? currentUser.user_id : null,
        cashier_id: null,
        guest_name: currentUser ? null : "Guest",
        address: details.address || null,
        payment_method: details.paymentMethod,
        total_amount: details.totalAmount,
        order_type: details.orderType,
        items: cart.map(item => ({
          dessert_id: item.dessert_id,
          name: item.name,
          price: item.price,
          quantity: item.quantity
        }))
      };

      const res = await checkoutOrderApi(payload);
      const newTxId = res.transaction_id || Date.now();

      setOrderDetails({
        ...details,
        transaction_id: newTxId
      });
      setCurrentPage('receipt');
      // Sync real database
      loadDesserts();
      loadTransactions();
    } catch (err) {
      console.error("Checkout failed, fallback to local:", err);
      setOrderDetails(details);
      setCurrentPage('receipt');
    }
  }

  const handleNewOrder = () => {
    setCart([]);
    setOrderDetails(null);
    setCurrentPage('catalog');
  }

  const handleLogout = () => {
    setCurrentUser(null);
    setCart([]);
    setOrderDetails(null);
    setCurrentPage('login');
  }

  // Cashier Handlers
  const handleApproveTransaction = async (transactionId) => {
    try {
      await approveTransactionApi(transactionId, currentUser?.user_id || 2);
      await loadTransactions();
    } catch (err) {
      console.error("Approve failed on server:", err);
      setTransactions((prev) =>
        prev.map((tx) =>
          tx.transaction_id === transactionId
            ? { ...tx, status: 'approved', cashier_id: currentUser?.user_id }
            : tx
        )
      );
    }
  }

  const handleClockIn = async () => {
    try {
      await clockInApi(currentUser?.user_id || 2);
      await loadAttendances();
      alert("Clock in berhasil dicatat ke database!");
    } catch (err) {
      alert("Clock in gagal: " + err.message);
    }
  }

  const handleClockOut = async () => {
    try {
      await clockOutApi(currentUser?.user_id || 2);
      await loadAttendances();
      alert("Clock out berhasil dicatat ke database!");
    } catch (err) {
      alert("Clock out gagal: " + err.message);
    }
  }

  const handleLeaveSubmit = async (requestData) => {
    try {
      await submitLeaveRequestApi({
        ...requestData,
        user_id: currentUser?.user_id || 2
      });
      await loadLeaveRequests();
      alert("Pengajuan cuti berhasil dikirim ke database!");
    } catch (err) {
      alert("Gagal mengajukan cuti: " + err.message);
    }
  }

  // Manager Leave Handlers (Real MySQL API)
  const handleApproveLeave = async (requestId) => {
    try {
      await updateLeaveStatusApi(requestId, 'approved');
      await loadLeaveRequests();
    } catch (err) {
      console.error("Approve leave failed:", err);
    }
  }

  const handleRejectLeave = async (requestId) => {
    try {
      await updateLeaveStatusApi(requestId, 'rejected');
      await loadLeaveRequests();
    } catch (err) {
      console.error("Reject leave failed:", err);
    }
  }

  // Manager Dessert Handlers (Real MySQL API)
  const handleAddDessert = async (newDessert) => {
    try {
      await createDessertApi(newDessert);
      await loadDesserts();
    } catch (err) {
      console.error("Add dessert API failed:", err);
      setDesserts(prev => [...prev, {
        ...newDessert,
        dessert_id: Date.now()
      }]);
    }
  }

  const handleEditDessert = async (updatedDessert) => {
    try {
      await updateDessertApi(updatedDessert.dessert_id, updatedDessert);
      await loadDesserts();
    } catch (err) {
      console.error("Edit dessert API failed:", err);
      setDesserts(prev => prev.map(d =>
        d.dessert_id === updatedDessert.dessert_id ? updatedDessert : d
      ));
    }
  }

  const handleDeleteDessert = async (dessertId) => {
    try {
      await deleteDessertApi(dessertId);
      await loadDesserts();
    } catch (err) {
      console.error("Delete dessert API failed:", err);
      setDesserts(prev => prev.filter(d => d.dessert_id !== dessertId));
    }
  }

  // KMS Handlers (Real MySQL API)
  const handleAddArticle = async (newArticle) => {
    try {
      await createArticleApi({ ...newArticle, author_id: currentUser?.user_id || 1 });
      await loadArticles();
    } catch (err) {
      console.error("Add article failed:", err);
    }
  }

  const handleEditArticle = async (updatedArticle) => {
    try {
      await updateArticleApi(updatedArticle.article_id, updatedArticle);
      await loadArticles();
    } catch (err) {
      console.error("Edit article failed:", err);
    }
  }

  const handleDeleteArticle = async (articleId) => {
    try {
      await deleteArticleApi(articleId);
      await loadArticles();
    } catch (err) {
      console.error("Delete article failed:", err);
    }
  }

  const handleAddFaq = async (newFaq) => {
    try {
      await createFaqApi({ ...newFaq, author_id: currentUser?.user_id || 1 });
      await loadFaqs();
    } catch (err) {
      console.error("Add FAQ failed:", err);
    }
  }

  const handleEditFaq = async (updatedFaq) => {
    try {
      await updateFaqApi(updatedFaq.faq_id, updatedFaq);
      await loadFaqs();
    } catch (err) {
      console.error("Edit FAQ failed:", err);
    }
  }

  const handleDeleteFaq = async (faqId) => {
    try {
      await deleteFaqApi(faqId);
      await loadFaqs();
    } catch (err) {
      console.error("Delete FAQ failed:", err);
    }
  }

  // MIS Handlers (Real MySQL API)
  const handleSaveSalesTarget = async (targetData) => {
    try {
      await saveSalesTargetApi({
        ...targetData,
        manager_id: currentUser?.user_id || 1
      });
      await loadSalesTargets();
    } catch (err) {
      console.error("Save sales target failed:", err);
    }
  }

  const handleUpdateProfile = async (profileData) => {
    if (!currentUser) return;
    const res = await updateProfileApi(currentUser.user_id, profileData);
    if (res && res.user) {
      setCurrentUser(res.user);
      alert(res.message || "Profil berhasil diperbarui!");
    }
  }

  return (
    <div className="font-sans antialiased text-gray-900 bg-brown-50 min-h-screen">

      {/* Global Navigation Header (only for buyers/guests) */}
      {currentPage !== 'login' && currentPage !== 'cashier-dashboard' && currentPage !== 'manager-dashboard' && currentPage !== 'owner-dashboard' && (
        <nav className="bg-brown-800 text-white shadow-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16 items-center">
              <div className="flex items-center">
                <span className="font-bold text-xl tracking-wider">Sweet Delights</span>
              </div>
              <div className="flex items-center space-x-4">
                <span className="text-sm text-brown-200">
                  {currentUser ? `Welcome, ${currentUser.username}` : 'Guest'}
                </span>
                {currentUser && currentUser.role === 'buyer' && (
                  <button
                    onClick={() => setShowProfileModal(true)}
                    className="text-sm bg-amber-600 hover:bg-amber-700 px-3 py-1 rounded transition-colors font-medium"
                  >
                    Edit Profil
                  </button>
                )}
                <button
                  onClick={handleLogout}
                  className="text-sm bg-brown-700 hover:bg-brown-600 px-3 py-1 rounded transition-colors border border-brown-600"
                >
                  {currentUser ? 'Logout' : 'Login'}
                </button>
              </div>
            </div>
          </div>
        </nav>
      )}

      {/* Page Routing */}
      {currentPage === 'login' && <Login onLogin={handleLogin} />}

      {currentPage === 'catalog' && (
        <Catalog
          desserts={desserts}
          faqs={faqs}
          cart={cart}
          user={currentUser}
          onAddToCart={handleAddToCart}
          onNavigateToCart={() => setCurrentPage('cart')}
        />
      )}

      {currentPage === 'cart' && (
        <Cart
          cart={cart}
          user={currentUser}
          onNavigateToCatalog={() => setCurrentPage('catalog')}
          onCheckout={handleCheckout}
        />
      )}

      {currentPage === 'receipt' && (
        <Receipt
          cart={cart}
          user={currentUser}
          orderDetails={orderDetails}
          onNewOrder={handleNewOrder}
        />
      )}

      {currentPage === 'cashier-dashboard' && (
        <CashierDashboard
          transactions={transactions}
          attendances={attendances}
          articles={articles}
          onApprove={handleApproveTransaction}
          onClockIn={handleClockIn}
          onClockOut={handleClockOut}
          onLeaveSubmit={handleLeaveSubmit}
          onLogout={handleLogout}
          user={currentUser}
        />
      )}

      {currentPage === 'manager-dashboard' && (
        <ManagerDashboard
          attendances={attendances}
          leaveRequests={leaveRequests}
          desserts={desserts}
          articles={articles}
          faqs={faqs}
          salesTargets={salesTargets}
          bestSellingDesserts={bestSellingDesserts}
          cashierPerformance={cashierPerformance}
          onSaveSalesTarget={handleSaveSalesTarget}
          onApproveLeave={handleApproveLeave}
          onRejectLeave={handleRejectLeave}
          onAddDessert={handleAddDessert}
          onEditDessert={handleEditDessert}
          onDeleteDessert={handleDeleteDessert}
          onAddArticle={handleAddArticle}
          onEditArticle={handleEditArticle}
          onDeleteArticle={handleDeleteArticle}
          onAddFaq={handleAddFaq}
          onEditFaq={handleEditFaq}
          onDeleteFaq={handleDeleteFaq}
          onLogout={handleLogout}
          user={currentUser}
        />
      )}

      {currentPage === 'owner-dashboard' && (
        <OwnerDashboard
          salesTargets={salesTargets}
          onSaveSalesTarget={handleSaveSalesTarget}
          onLogout={handleLogout}
          user={currentUser}
        />
      )}

      {showProfileModal && currentUser && (
        <EditProfileModal
          user={currentUser}
          onClose={() => setShowProfileModal(false)}
          onSave={handleUpdateProfile}
        />
      )}

    </div>
  )
}

export default App

