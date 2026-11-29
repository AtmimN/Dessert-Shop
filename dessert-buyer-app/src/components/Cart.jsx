import { useState } from 'react';

export default function Cart({ cart, onNavigateToCatalog, onCheckout, user }) {
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const isOnline = !!user;
  
  // Dummy delivery fee for online orders
  const deliveryFee = isOnline ? 15000 : 0;
  const totalAmount = subtotal + deliveryFee;

  const handleCheckout = (e) => {
    e.preventDefault();
    if (isOnline && !address.trim()) {
      alert("Please enter a delivery address");
      return;
    }
    if (!paymentMethod) {
      alert("Please select a payment method");
      return;
    }
    
    onCheckout({
      address: isOnline ? address : null,
      paymentMethod,
      subtotal,
      deliveryFee,
      totalAmount,
      orderType: isOnline ? 'online' : 'offline'
    });
  };

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-brown-50 flex flex-col items-center justify-center p-4">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-24 w-24 text-brown-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
        <h2 className="text-2xl font-bold text-brown-800 mb-2">Your cart is empty</h2>
        <p className="text-brown-500 mb-8">Looks like you haven't added any sweet treats yet.</p>
        <button 
          onClick={onNavigateToCatalog}
          className="bg-brown-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-brown-700 transition-colors"
        >
          Browse Desserts
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brown-50 pb-20">
      <header className="bg-white shadow-sm border-b border-brown-200">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center">
          <button 
            onClick={onNavigateToCatalog}
            className="text-brown-500 hover:text-brown-800 mr-4"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <h1 className="text-2xl font-bold text-brown-800">Checkout</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Cart Items */}
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-brown-900 mb-4">Order Summary</h2>
            <div className="bg-white rounded-lg shadow border border-brown-100 divide-y divide-brown-100">
              {cart.map((item) => (
                <div key={item.dessert_id} className="p-4 flex items-center">
                  <img src={item.image} alt={item.name} className="w-16 h-16 object-cover rounded-md" />
                  <div className="ml-4 flex-1">
                    <h3 className="font-medium text-brown-900">{item.name}</h3>
                    <p className="text-brown-500 text-sm">Rp {item.price.toLocaleString('id-ID')} x {item.quantity}</p>
                  </div>
                  <div className="font-semibold text-brown-900">
                    Rp {(item.price * item.quantity).toLocaleString('id-ID')}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Checkout Form */}
          <div className="w-full md:w-1/3">
            <h2 className="text-xl font-semibold text-brown-900 mb-4">Delivery & Payment</h2>
            <form onSubmit={handleCheckout} className="bg-white rounded-lg shadow border border-brown-100 p-6 space-y-6">
              
              {isOnline ? (
                <div>
                  <label className="block text-sm font-medium text-brown-700 mb-1">
                    Delivery Address
                  </label>
                  <textarea
                    required
                    rows={3}
                    className="w-full border border-brown-300 rounded-md shadow-sm p-2 focus:ring-brown-500 focus:border-brown-500 text-sm"
                    placeholder="Enter your full address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
              ) : (
                <div className="bg-brown-50 p-3 rounded text-sm text-brown-700 border border-brown-200">
                  <strong>Walk-in Order:</strong> No delivery address required.
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-brown-700 mb-1">
                  Payment Method
                </label>
                <select
                  required
                  className="w-full border border-brown-300 rounded-md shadow-sm p-2 focus:ring-brown-500 focus:border-brown-500 text-sm"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="" disabled>Select a method</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="ewallet">E-Wallet (OVO/GoPay)</option>
                  <option value="credit_card">Credit Card</option>
                  {!isOnline && <option value="cash">Cash (at cashier)</option>}
                </select>
              </div>

              <div className="border-t border-brown-200 pt-4 space-y-2">
                <div className="flex justify-between text-sm text-brown-600">
                  <span>Subtotal</span>
                  <span>Rp {subtotal.toLocaleString('id-ID')}</span>
                </div>
                {isOnline && (
                  <div className="flex justify-between text-sm text-brown-600">
                    <span>Delivery Fee</span>
                    <span>Rp {deliveryFee.toLocaleString('id-ID')}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-lg text-brown-900 pt-2 border-t border-brown-100">
                  <span>Total</span>
                  <span>Rp {totalAmount.toLocaleString('id-ID')}</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-brown-700 text-white py-3 rounded-lg font-bold hover:bg-brown-800 transition-colors shadow-md"
              >
                Place Order
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
