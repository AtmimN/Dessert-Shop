import { useState } from 'react';
import MenuConsultantModal from './MenuConsultantModal';

export default function Catalog({ desserts, faqs = [], onAddToCart, cart, onNavigateToCart, user }) {
  const [expandedFaq, setExpandedFaq] = useState(null);
  const [isSommelierOpen, setIsSommelierOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [priceSort, setPriceSort] = useState('default'); // 'default' | 'asc' | 'desc'

  const filteredDesserts = [...desserts]
    .filter((d) =>
      d.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
    )
    .sort((a, b) => {
      if (priceSort === 'asc') return Number(a.price) - Number(b.price);
      if (priceSort === 'desc') return Number(b.price) - Number(a.price);
      return 0;
    });

  const getCartItemCount = (dessertId) => {
    const item = cart.find(c => c.dessert_id === dessertId);
    return item ? item.quantity : 0;
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const toggleFaq = (faqId) => {
    if (expandedFaq === faqId) {
      setExpandedFaq(null);
    } else {
      setExpandedFaq(faqId);
    }
  };

  return (
    <div className="min-h-screen bg-brown-50 pb-20">
      <header className="bg-white shadow-sm border-b border-brown-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-brown-800">Our Desserts</h1>
            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
              Fresh Daily
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSommelierOpen(true)}
              className="px-3.5 py-2 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 active:scale-95"
            >
              <span>🍷</span>
              <span className="hidden sm:inline">Tanya Sommelier</span>
              <span className="sm:hidden">Sommelier</span>
            </button>

            <button 
              onClick={onNavigateToCart}
              className="relative p-2 text-brown-600 hover:text-brown-800 transition-colors bg-brown-100 rounded-full"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              {totalCartItems > 0 && (
                <span className="absolute top-0 right-0 -mt-1 -mr-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white">
                  {totalCartItems}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search Bar & Price Filter */}
        <div className="mb-6 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-brown-200">
          <div className="relative flex-1">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 text-brown-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama dessert (misal: Banana Pudding, Tiramisu, Oreo)..."
              className="w-full pl-10 pr-9 py-2.5 border border-brown-300 rounded-lg text-sm text-brown-900 placeholder-brown-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-brown-400 hover:text-brown-700 text-sm font-bold"
                aria-label="Hapus pencarian"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 sm:w-64">
            <label htmlFor="price-filter" className="text-xs font-bold text-brown-700 whitespace-nowrap">
              Urutkan:
            </label>
            <select
              id="price-filter"
              value={priceSort}
              onChange={(e) => setPriceSort(e.target.value)}
              className="w-full py-2.5 px-3 border border-brown-300 rounded-lg text-sm font-medium text-brown-900 bg-brown-50/40 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
            >
              <option value="default">Default</option>
              <option value="asc">Harga Termurah</option>
              <option value="desc">Harga Termahal</option>
            </select>
          </div>
        </div>

        {filteredDesserts.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center border border-brown-200 shadow-sm">
            <p className="text-brown-800 font-bold text-lg">Dessert tidak ditemukan</p>
            <p className="text-brown-500 text-sm mt-1">
              Tidak ada menu yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => { setSearchQuery(''); setPriceSort('default'); }}
              className="mt-4 px-4 py-2 bg-brown-700 hover:bg-brown-800 text-white text-xs font-bold rounded-lg transition-colors"
            >
              Reset Pencarian
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredDesserts.map((dessert) => {
            const countInCart = getCartItemCount(dessert.dessert_id);
            const isOutOfStock = dessert.stock === 0;

            return (
              <div key={dessert.dessert_id} className="bg-white rounded-lg shadow-md overflow-hidden border border-brown-100 flex flex-col hover:shadow-lg transition-shadow">
                <div className="h-48 w-full overflow-hidden">
                  <img 
                    src={dessert.image} 
                    alt={dessert.name} 
                    className="w-full h-full object-cover transition-transform hover:scale-105"
                  />
                </div>
                <div className="p-4 flex flex-col flex-grow">
                  <h3 className="text-lg font-semibold text-brown-900 mb-1">{dessert.name}</h3>
                  <p className="text-brown-600 font-medium mb-2">Rp {dessert.price.toLocaleString('id-ID')}</p>
                  <p className="text-sm text-brown-400 mb-4">Stock: {dessert.stock}</p>
                  
                  <div className="mt-auto">
                    {countInCart > 0 ? (
                      <div className="flex items-center justify-between bg-brown-50 p-1 rounded-lg border border-brown-200">
                        <button 
                          onClick={() => onAddToCart(dessert, -1)}
                          className="w-8 h-8 flex items-center justify-center rounded-md bg-white text-brown-800 hover:bg-brown-200 shadow-sm"
                        >
                          -
                        </button>
                        <span className="font-semibold text-brown-900">{countInCart}</span>
                        <button 
                          onClick={() => onAddToCart(dessert, 1)}
                          disabled={countInCart >= dessert.stock}
                          className="w-8 h-8 flex items-center justify-center rounded-md bg-white text-brown-800 hover:bg-brown-200 shadow-sm disabled:opacity-50"
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => onAddToCart(dessert, 1)}
                        disabled={isOutOfStock}
                        className="w-full py-2 px-4 bg-brown-600 hover:bg-brown-700 disabled:bg-gray-300 text-white font-medium rounded-lg transition-colors shadow-sm"
                      >
                        {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </main>

      {/* FAQ / Pusat Bantuan Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 mb-20">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-brown-900">FAQ / Help Center</h2>
          <p className="text-brown-600 mt-2">Frequently asked questions by our customers</p>
        </div>
        <div className="space-y-4">
          {faqs.filter(f => f.is_published).map(faq => (
            <div key={faq.faq_id} className="border border-brown-200 rounded-lg overflow-hidden shadow-sm bg-white">
              <button
                onClick={() => toggleFaq(faq.faq_id)}
                className="w-full px-6 py-4 text-left font-medium text-brown-900 bg-brown-50 hover:bg-brown-100 transition-colors flex justify-between items-center focus:outline-none"
              >
                <span>{faq.question}</span>
                <svg 
                  className={`w-5 h-5 transform transition-transform ${expandedFaq === faq.faq_id ? 'rotate-180' : ''} text-brown-600`} 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {expandedFaq === faq.faq_id && (
                <div className="px-6 py-4 text-brown-700 bg-white border-t border-brown-100">
                  <p>{faq.answer}</p>
                </div>
              )}
            </div>
          ))}
          {faqs.filter(f => f.is_published).length === 0 && (
            <p className="text-center text-brown-500">No frequently asked questions available at the moment.</p>
          )}
        </div>
      </section>
      
      {totalCartItems > 0 && (
        <div className="fixed bottom-0 w-full bg-white border-t border-brown-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] p-4 z-20">
          <div className="max-w-7xl mx-auto flex justify-between items-center">
            <div>
              <p className="text-brown-600 text-sm">Total items: {totalCartItems}</p>
              <p className="font-bold text-brown-900 text-lg">
                Rp {cart.reduce((sum, item) => sum + (item.price * item.quantity), 0).toLocaleString('id-ID')}
              </p>
            </div>
            <button
              onClick={onNavigateToCart}
              className="bg-brown-800 text-white px-6 py-3 rounded-lg font-bold hover:bg-brown-900 shadow-md transition-colors"
            >
              Proceed to Cart
            </button>
          </div>
        </div>
      )}
      {/* Modal Sommelier Forward Chaining */}
      <MenuConsultantModal 
        isOpen={isSommelierOpen}
        onClose={() => setIsSommelierOpen(false)}
        onAddToCart={onAddToCart}
        user={user}
      />
    </div>
  );
}
