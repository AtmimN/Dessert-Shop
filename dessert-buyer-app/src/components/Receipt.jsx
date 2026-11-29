export default function Receipt({ orderDetails, cart, onNewOrder, user }) {
  // Generate a random mock transaction ID
  const transactionId = Math.floor(Math.random() * 1000000);
  const date = new Date().toLocaleString('en-US');

  return (
    <div className="min-h-screen bg-brown-50 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-lg shadow-xl border border-brown-200 max-w-lg w-full relative overflow-hidden">
        
        {/* Receipt decorative top */}
        <div className="absolute top-0 left-0 w-full h-4 flex space-x-2 px-2 -mt-2">
           {[...Array(20)].map((_, i) => (
             <div key={i} className="w-4 h-4 bg-brown-50 rounded-full"></div>
           ))}
        </div>

        <div className="text-center mb-8 pt-4">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-brown-900">Payment Successful!</h2>
          <p className="text-brown-500">Thank you for your order</p>
        </div>

        <div className="border-t border-dashed border-brown-300 py-4 mb-4">
          <div className="flex justify-between text-sm text-brown-600 mb-2">
            <span>Transaction ID:</span>
            <span className="font-mono">#{transactionId}</span>
          </div>
          <div className="flex justify-between text-sm text-brown-600 mb-2">
            <span>Date:</span>
            <span>{date}</span>
          </div>
          <div className="flex justify-between text-sm text-brown-600 mb-2">
            <span>Customer:</span>
            <span>{user ? user.username : 'Guest'}</span>
          </div>
          <div className="flex justify-between text-sm text-brown-600 mb-2">
            <span>Order Type:</span>
            <span className="capitalize">{orderDetails.orderType}</span>
          </div>
          <div className="flex justify-between text-sm text-brown-600 mb-2">
            <span>Payment Method:</span>
            <span className="capitalize">{orderDetails.paymentMethod.replace('_', ' ')}</span>
          </div>
          {orderDetails.orderType === 'online' && (
            <div className="flex justify-between text-sm text-brown-600 mb-2">
              <span>Delivery Address:</span>
              <span className="text-right max-w-xs">{orderDetails.address}</span>
            </div>
          )}
        </div>

        <div className="border-t border-dashed border-brown-300 py-4 mb-4">
          <h4 className="font-semibold text-brown-800 mb-3">Order Details:</h4>
          {cart.map((item) => (
            <div key={item.dessert_id} className="flex justify-between text-sm mb-2">
              <span className="text-brown-700">
                {item.quantity}x {item.name}
              </span>
              <span className="text-brown-900 font-medium">
                Rp {(item.price * item.quantity).toLocaleString('id-ID')}
              </span>
            </div>
          ))}
        </div>

        <div className="border-t border-brown-800 py-4 mb-6">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-brown-600">Subtotal</span>
            <span className="text-brown-900">Rp {orderDetails.subtotal.toLocaleString('id-ID')}</span>
          </div>
          {orderDetails.orderType === 'online' && (
            <div className="flex justify-between text-sm mb-2">
              <span className="text-brown-600">Delivery Fee</span>
              <span className="text-brown-900">Rp {orderDetails.deliveryFee.toLocaleString('id-ID')}</span>
            </div>
          )}
          <div className="flex justify-between text-lg font-bold mt-2">
            <span className="text-brown-900">Total Amount</span>
            <span className="text-brown-900">Rp {orderDetails.totalAmount.toLocaleString('id-ID')}</span>
          </div>
        </div>

        <button
          onClick={onNewOrder}
          className="w-full bg-brown-600 text-white py-3 rounded-lg font-medium hover:bg-brown-700 transition-colors"
        >
          Make Another Order
        </button>
      </div>
    </div>
  );
}
