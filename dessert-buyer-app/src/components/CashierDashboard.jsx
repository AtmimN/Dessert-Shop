import { useState } from 'react';

export default function CashierDashboard({ transactions, onApprove, onLogout, user, onClockIn, onClockOut, onLeaveSubmit, attendances, articles }) {
  const pendingOrders = transactions.filter(
    (tx) => tx.status === 'pending' && tx.order_type === 'online'
  );

  const [leaveStart, setLeaveStart] = useState('');
  const [leaveEnd, setLeaveEnd] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  
  const [articleFilter, setArticleFilter] = useState('all');
  const [activePage, setActivePage] = useState('attendance'); // 'attendance' | 'orders' | 'sop'
  
  // Confirmation modals
  const [showClockOutConfirm, setShowClockOutConfirm] = useState(false);
  const [showApproveConfirm, setShowApproveConfirm] = useState(null); // holds order object or null

  const today = new Date().toISOString().split('T')[0];
  const todayAttendance = attendances.find(a => a.user_id === user?.user_id && a.work_date === today);

  const handleLeaveSubmit = (e) => {
    e.preventDefault();
    if (!leaveStart || !leaveEnd || !leaveReason) return;
    onLeaveSubmit({ start_date: leaveStart, end_date: leaveEnd, reason: leaveReason });
    setLeaveStart('');
    setLeaveEnd('');
    setLeaveReason('');
    alert('Leave request submitted!');
  };
  
  const filteredArticles = articleFilter === 'all' 
    ? articles 
    : articles.filter(a => a.category === articleFilter);

  const handleClockOutClick = () => {
    setShowClockOutConfirm(true);
  };

  const confirmClockOut = () => {
    onClockOut();
    setShowClockOutConfirm(false);
  };

  const handleApproveClick = (order) => {
    setShowApproveConfirm(order);
  };

  const confirmApprove = () => {
    if (showApproveConfirm) {
      onApprove(showApproveConfirm.transaction_id);
      setShowApproveConfirm(null);
    }
  };

  const sidebarItems = [
    { id: 'attendance', label: "Today's Attendance", icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    )},
    { id: 'orders', label: 'Pending Orders', icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
    ), badge: pendingOrders.length },
    { id: 'sop', label: 'SOP & Recipes', icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    )}
  ];

  return (
    <div className="min-h-screen flex bg-brown-50">
      {/* Left Sidebar - Static Panel */}
      <aside className="w-64 bg-brown-900 text-white flex flex-col h-screen sticky top-0">
        <div className="p-5 border-b border-brown-700">
          <h1 className="text-lg font-bold">Cashier Panel</h1>
          <p className="text-xs text-brown-400 mt-1">{user?.username}</p>
        </div>
        
        <nav className="flex-1 py-4 overflow-y-auto">
          {sidebarItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors ${
                activePage === item.id
                  ? 'bg-brown-700 text-white border-r-4 border-brown-300'
                  : 'text-brown-300 hover:bg-brown-800 hover:text-white'
              }`}
            >
              {item.icon}
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge > 0 && (
                <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">{item.badge}</span>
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
        
        {/* Page: Attendance & Leave */}
        {activePage === 'attendance' && (
          <div className="space-y-8">
            <h2 className="text-2xl font-bold text-brown-900">Today's Attendance & Leave Request</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Attendance Panel */}
              <section className="bg-white rounded-lg shadow-sm border border-brown-200 overflow-hidden">
                <div className="bg-brown-100 px-4 py-3 border-b border-brown-200">
                  <h3 className="text-lg font-bold text-brown-900">Today's Attendance</h3>
                </div>
                <div className="p-4 flex flex-col justify-center items-center h-48 space-y-4">
                  {todayAttendance?.clock_out_time ? (
                    <p className="text-brown-700 text-center font-medium">You have completed your shift for today.</p>
                  ) : (
                    <>
                      <p className="text-brown-600 text-sm">Status: {todayAttendance?.clock_in_time ? 'Clocked In' : 'Not Clocked In'}</p>
                      <div className="flex gap-4 w-full">
                        <button 
                          onClick={onClockIn}
                          disabled={!!todayAttendance?.clock_in_time}
                          className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-2 rounded font-medium transition-colors"
                        >
                          Clock In
                        </button>
                        <button 
                          onClick={handleClockOutClick}
                          disabled={!todayAttendance?.clock_in_time}
                          className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-2 rounded font-medium transition-colors"
                        >
                          Clock Out
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </section>

              {/* Leave Request Panel */}
              <section className="bg-white rounded-lg shadow-sm border border-brown-200 overflow-hidden">
                <div className="bg-brown-100 px-4 py-3 border-b border-brown-200">
                  <h3 className="text-lg font-bold text-brown-900">Leave Request</h3>
                </div>
                <div className="p-4">
                  <form onSubmit={handleLeaveSubmit} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-brown-700 mb-1">Start Date</label>
                        <input type="date" required value={leaveStart} onChange={e => setLeaveStart(e.target.value)} className="w-full border border-brown-300 rounded p-2 text-sm focus:ring-brown-500 focus:border-brown-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-brown-700 mb-1">End Date</label>
                        <input type="date" required value={leaveEnd} onChange={e => setLeaveEnd(e.target.value)} className="w-full border border-brown-300 rounded p-2 text-sm focus:ring-brown-500 focus:border-brown-500" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-brown-700 mb-1">Reason</label>
                      <textarea required rows={2} value={leaveReason} onChange={e => setLeaveReason(e.target.value)} className="w-full border border-brown-300 rounded p-2 text-sm focus:ring-brown-500 focus:border-brown-500" placeholder="Reason for leave..."></textarea>
                    </div>
                    <button type="submit" className="w-full bg-brown-600 hover:bg-brown-700 text-white font-medium py-2 rounded transition-colors text-sm">Submit Request</button>
                  </form>
                </div>
              </section>
            </div>
          </div>
        )}

        {/* Page: Pending Orders */}
        {activePage === 'orders' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-brown-900">Pending Online Orders</h2>
              <p className="text-sm text-brown-600">You have {pendingOrders.length} orders waiting to be processed.</p>
            </div>

            {pendingOrders.length === 0 ? (
              <div className="bg-white rounded-lg shadow-sm border border-brown-100 p-12 text-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-green-500 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <h3 className="text-lg font-medium text-brown-900">All caught up!</h3>
                <p className="text-brown-500">There are no pending online orders at the moment.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {pendingOrders.map((order) => (
                  <div key={order.transaction_id} className="bg-white rounded-lg shadow-md border border-brown-200 overflow-hidden flex flex-col">
                    <div className="bg-brown-100 px-4 py-3 border-b border-brown-200 flex justify-between items-center">
                      <span className="font-bold text-brown-900">#{order.transaction_id}</span>
                      <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full font-medium uppercase tracking-wider">
                        {order.status}
                      </span>
                    </div>
                    
                    <div className="p-4 flex-grow flex flex-col">
                      <div className="mb-4 text-sm">
                        <p className="text-brown-600"><span className="font-medium text-brown-800">Date:</span> {new Date(order.transaction_date).toLocaleString('id-ID')}</p>
                        <p className="text-brown-600"><span className="font-medium text-brown-800">Buyer ID:</span> {order.buyer_id}</p>
                        <p className="text-brown-600"><span className="font-medium text-brown-800">Method:</span> <span className="capitalize">{order.payment_method.replace('_', ' ')}</span></p>
                        <p className="text-brown-600 mt-2"><span className="font-medium text-brown-800">Address:</span><br/>{order.address}</p>
                      </div>
                      
                      <div className="border-t border-dashed border-brown-200 pt-3 mb-4 flex-grow">
                        <p className="font-medium text-brown-800 text-sm mb-2">Items:</p>
                        <ul className="text-sm space-y-1">
                          {order.details.map((item, idx) => (
                            <li key={idx} className="flex justify-between text-brown-700">
                              <span>{item.quantity}x {item.name}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      
                      <div className="border-t border-brown-200 pt-3 mb-4 flex justify-between items-center">
                        <span className="font-bold text-brown-900">Total:</span>
                        <span className="font-bold text-lg text-brown-900">Rp {order.total_amount.toLocaleString('id-ID')}</span>
                      </div>

                      <button 
                        onClick={() => handleApproveClick(order)}
                        className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded transition-colors shadow-sm mt-auto"
                      >
                        Approve Order
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Page: SOP & Recipes Library */}
        {activePage === 'sop' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-2xl font-bold text-brown-900">SOP & Recipes Library</h2>
                <p className="text-sm text-brown-600">Access store procedures and dessert recipes</p>
              </div>
              <div>
                <select 
                  value={articleFilter}
                  onChange={(e) => setArticleFilter(e.target.value)}
                  className="border border-brown-300 rounded-md p-2 text-sm focus:ring-brown-500 focus:border-brown-500"
                >
                  <option value="all">All Categories</option>
                  <option value="recipe">Recipes</option>
                  <option value="sop">SOP</option>
                  <option value="troubleshooting">Troubleshooting</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredArticles.map(article => (
                <div key={article.article_id} className="bg-white border border-brown-200 rounded-lg p-5 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-bold text-brown-900 text-lg">{article.title}</h3>
                    <span className="bg-brown-200 text-brown-800 text-xs px-2 py-1 rounded-full capitalize">{article.category}</span>
                  </div>
                  <div className="text-sm text-brown-700 whitespace-pre-wrap bg-brown-50 p-3 rounded border border-brown-100">
                    {article.content}
                  </div>
                </div>
              ))}
              {filteredArticles.length === 0 && (
                <p className="text-brown-500 text-sm col-span-full text-center py-4">No articles found in this category.</p>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Clock Out Confirmation Modal */}
      {showClockOutConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
            <h3 className="text-lg font-bold text-brown-900 mb-2">Konfirmasi Clock Out</h3>
            <p className="text-brown-700 mb-6">Apakah jadwal shift Anda sudah selesai?</p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowClockOutConfirm(false)}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-brown-800 rounded font-medium transition-colors"
              >
                Batalkan
              </button>
              <button
                onClick={confirmClockOut}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded font-medium transition-colors"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approve Order Confirmation Modal */}
      {showApproveConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full mx-4 p-6">
            <h3 className="text-lg font-bold text-brown-900 mb-4">Konfirmasi Approve Order</h3>
            <div className="bg-brown-50 rounded p-4 mb-4 space-y-2 text-sm">
              <p className="text-brown-700"><span className="font-semibold">Order ID:</span> #{showApproveConfirm.transaction_id}</p>
              <p className="text-brown-700"><span className="font-semibold">Buyer ID:</span> {showApproveConfirm.buyer_id}</p>
              <p className="text-brown-700"><span className="font-semibold">Address:</span> {showApproveConfirm.address}</p>
              <p className="text-brown-700"><span className="font-semibold">Payment:</span> <span className="capitalize">{showApproveConfirm.payment_method.replace('_', ' ')}</span></p>
              <div className="border-t border-brown-200 pt-2 mt-2">
                <p className="font-semibold text-brown-800 mb-1">Items:</p>
                <ul className="space-y-1">
                  {showApproveConfirm.details.map((item, idx) => (
                    <li key={idx} className="flex justify-between text-brown-700">
                      <span>{item.quantity}x {item.name}</span>
                      <span>Rp {item.subtotal.toLocaleString('id-ID')}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-brown-200 pt-2 mt-2 flex justify-between font-bold text-brown-900">
                <span>Total:</span>
                <span>Rp {showApproveConfirm.total_amount.toLocaleString('id-ID')}</span>
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowApproveConfirm(null)}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-brown-800 rounded font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmApprove}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-medium transition-colors"
              >
                Approve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
