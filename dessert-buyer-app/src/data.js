// Mock users (buyers and workers)
export const mockUsers = [
  {
    user_id: 1,
    username: 'buyer1',
    password: 'password123',
    phone_number: '081234567890',
    role: 'buyer',
    transaction_count: 5
  },
  {
    user_id: 2,
    username: 'buyer2',
    password: 'password123',
    phone_number: '081298765432',
    role: 'buyer',
    transaction_count: 1
  },
  {
    user_id: 3,
    username: 'cashier1',
    password: 'password123',
    phone_number: null,
    role: 'cashier',
    transaction_count: 0
  },
  {
    user_id: 4,
    username: 'manager1',
    password: 'password123',
    phone_number: null,
    role: 'manager',
    transaction_count: 0
  }
];

// Mock OAS Data
export const mockAttendances = [
  {
    attendance_id: 1,
    user_id: 3,
    work_date: new Date(Date.now() - 86400000).toISOString().split('T')[0], // Yesterday
    clock_in_time: new Date(Date.now() - 86400000 - 3600000).toISOString(),
    clock_out_time: new Date(Date.now() - 86400000 + 28800000).toISOString(),
    status: 'on_time'
  }
];

export const mockLeaveRequests = [
  {
    request_id: 1,
    user_id: 3,
    start_date: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    end_date: new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0],
    reason: 'Family event',
    status: 'pending',
    request_date: new Date().toISOString()
  }
];


// Mock desserts
export const mockDesserts = [
  {
    dessert_id: 1,
    name: 'Chocolate Lava Cake',
    price: 35000,
    stock: 20,
    image: '/images/chocolate_lava.jpg'
  },
  {
    dessert_id: 2,
    name: 'Strawberry Cheesecake',
    price: 45000,
    stock: 15,
    image: '/images/cheesecake.jpg'
  },
  {
    dessert_id: 3,
    name: 'Tiramisu Dessert Box',
    price: 55000,
    stock: 8,
    image: '/images/tiramisu.jpg'
  },
  {
    dessert_id: 4,
    name: 'Vanilla Macarons',
    price: 40000,
    stock: 12,
    image: '/images/macarons.jpg'
  },
  {
    dessert_id: 5,
    name: 'Matcha Mille Crepe',
    price: 42000,
    stock: 4,
    image: '/images/matcha_crepe.jpg'
  },
  {
    dessert_id: 6,
    name: 'Red Velvet Cupcake',
    price: 28000,
    stock: 3,
    image: '/images/red_velvet.jpg'
  }
];

// Mock transactions
export const mockTransactions = [
  {
    transaction_id: 101,
    buyer_id: 1,
    cashier_id: null,
    guest_name: null,
    address: 'Jl. Sudirman No. 123, Jakarta',
    transaction_date: new Date(Date.now() - 3600000).toISOString(),
    payment_method: 'bank_transfer',
    total_amount: 120000,
    order_type: 'online',
    status: 'pending',
    details: [
      { dessert_id: 1, name: 'Chocolate Lava Cake', quantity: 2, subtotal: 70000 },
      { dessert_id: 2, name: 'Strawberry Cheesecake', quantity: 1, subtotal: 45000 }
    ]
  },
  {
    transaction_id: 102,
    buyer_id: 2,
    cashier_id: null,
    guest_name: null,
    address: 'Jl. Thamrin No. 45, Jakarta',
    transaction_date: new Date(Date.now() - 1800000).toISOString(),
    payment_method: 'ewallet',
    total_amount: 55000,
    order_type: 'online',
    status: 'pending',
    details: [
      { dessert_id: 3, name: 'Tiramisu Dessert Box', quantity: 1, subtotal: 55000 }
    ]
  }
];

// Mock KMS Data
export const mockArticles = [
  {
    article_id: 1,
    author_id: 4, // Manager
    title: 'How to make Chocolate Cake',
    content: '1. Preheat oven to 350°F (175°C).\n2. Mix flour, sugar, cocoa, baking powder, baking soda, and salt.\n3. Add eggs, milk, oil, and vanilla.\n4. Bake for 30-35 minutes.',
    category: 'recipe',
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    article_id: 2,
    author_id: 4,
    title: 'Store Opening Procedures',
    content: '1. Unlock main door.\n2. Turn on lights and AC.\n3. Check cash register float.\n4. Ensure all display cases are clean.',
    category: 'sop',
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    article_id: 3,
    author_id: 4,
    title: 'POS System Offline',
    content: 'If the POS system goes offline, please switch to manual receipt books and inform the manager immediately. Do not attempt to reboot the main server.',
    category: 'troubleshooting',
    created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 1).toISOString(),
  }
];

export const mockFaqs = [
  {
    faq_id: 1,
    author_id: 4,
    question: 'What are your delivery hours?',
    answer: 'We deliver every day from 09:00 AM to 08:00 PM.',
    is_published: true,
    created_at: new Date(Date.now() - 86400000 * 7).toISOString(),
  },
  {
    faq_id: 2,
    author_id: 4,
    question: 'Do you offer vegan options?',
    answer: 'Yes, we have a selection of vegan and gluten-free desserts. Please check our catalog labels.',
    is_published: true,
    created_at: new Date(Date.now() - 86400000 * 14).toISOString(),
  },
  {
    faq_id: 3,
    author_id: 4,
    question: 'Can I cancel my online order?',
    answer: 'Orders can only be cancelled within 15 minutes of placement. Please call our hotline.',
    is_published: false, // Not published yet
    created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
  }
];

// Mock MIS & Analytics Data
// 1. Mock Data Tabel sales_targets
export const mockSalesTargets = [
  {
    target_id: 1,
    target_month: 10, // Oktober
    target_year: 2026,
    target_amount: 20000000, // Rp 20.000.000
    manager_id: 4
  }
];

// 2. Mock Data SQL VIEW: view_best_selling_desserts
export const mockBestSellingDesserts = [
  { dessert_id: 1, name: 'Chocolate Lava Cake', total_sold: 142, total_revenue: 4970000 },
  { dessert_id: 3, name: 'Tiramisu Dessert Box', total_sold: 98, total_revenue: 5390000 },
  { dessert_id: 2, name: 'Strawberry Cheesecake', total_sold: 85, total_revenue: 3825000 },
  { dessert_id: 4, name: 'Vanilla Macarons', total_sold: 64, total_revenue: 2560000 },
  { dessert_id: 5, name: 'Matcha Mille Crepe', total_sold: 38, total_revenue: 1596000 }
];

// 3. Mock Data SQL VIEW: view_cashier_performance
export const mockCashierPerformance = [
  { 
    cashier_id: 3, 
    cashier_name: 'cashier1 (Siti Rahma)', 
    total_transactions_handled: 84, 
    total_revenue_generated: 9850000 
  },
  { 
    cashier_id: 5, 
    cashier_name: 'cashier2 (Budi Santoso)', 
    total_transactions_handled: 58, 
    total_revenue_generated: 6895000 
  },
  { 
    cashier_id: 6, 
    cashier_name: 'cashier3 (Dewi Lestari)', 
    total_transactions_handled: 42, 
    total_revenue_generated: 4850000 
  }
];
