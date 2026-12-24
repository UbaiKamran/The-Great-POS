/** Sample catalogue for scripts/seed-demo.ts. All people and suppliers are made up. */

/** [name, cost in rupees, price in rupees, popularity 1-10] */
type DemoProduct = readonly [string, number, number, number];

export const DEMO_CATEGORIES: { name: string; code: string; products: DemoProduct[] }[] = [
  { name: 'Rice, Flour & Pulses', code: 'STP', products: [
    ['Super Basmati Rice 1kg', 310, 360, 8], ['Super Basmati Rice 5kg', 1500, 1720, 3], ['Sella Rice 1kg', 285, 330, 5],
    ['Chakki Atta 10kg', 1180, 1290, 4], ['Fine Flour 1kg', 125, 150, 5], ['Daal Chana 1kg', 290, 340, 6],
    ['Daal Masoor 1kg', 300, 350, 6], ['White Chickpeas 1kg', 340, 400, 4],
  ] },
  { name: 'Oil & Ghee', code: 'OIL', products: [
    ['Cooking Oil 1L Pouch', 495, 550, 8], ['Cooking Oil 5L Can', 2480, 2720, 2], ['Banaspati Ghee 1kg', 500, 555, 6],
    ['Desi Ghee 500g', 1150, 1350, 1], ['Olive Oil 250ml', 720, 860, 1],
  ] },
  { name: 'Tea & Drinks', code: 'DRK', products: [
    ['Black Tea 190g', 430, 490, 7], ['Black Tea 430g', 940, 1060, 4], ['Green Tea 25 Bags', 190, 240, 4],
    ['Mineral Water 500ml', 38, 60, 10], ['Mineral Water 1.5L', 75, 110, 8], ['Cola 1.5L', 165, 200, 8],
    ['Mango Juice 1L', 235, 285, 5], ['Rose Syrup 800ml', 330, 390, 3],
  ] },
  { name: 'Dairy & Eggs', code: 'DRY', products: [
    ['Full Cream Milk 1L', 285, 320, 10], ['Yogurt 500g', 145, 175, 7], ['Butter 200g', 420, 490, 4],
    ['Cheddar Slices 200g', 480, 570, 3], ['Farm Eggs (Dozen)', 290, 335, 9],
  ] },
  { name: 'Snacks & Biscuits', code: 'SNK', products: [
    ['Salted Chips 60g', 72, 100, 9], ['Masala Nimco 200g', 130, 170, 6], ['Chocolate Biscuits', 48, 70, 9],
    ['Cream Crackers', 62, 85, 6], ['Roasted Peanuts 250g', 180, 230, 4], ['Chocolate Bar 50g', 110, 150, 6],
  ] },
  { name: 'Spices & Sauces', code: 'SPC', products: [
    ['Red Chilli Powder 200g', 210, 260, 5], ['Turmeric Powder 100g', 95, 125, 4], ['Biryani Masala 50g', 92, 120, 7],
    ['Iodised Salt 800g', 38, 55, 7], ['Tomato Ketchup 800g', 330, 395, 5], ['Sugar 1kg', 138, 155, 9],
  ] },
  { name: 'Home & Cleaning', code: 'HOM', products: [
    ['Washing Powder 1kg', 420, 495, 6], ['Dishwash Bar', 55, 75, 7], ['Dishwash Liquid 500ml', 260, 315, 4],
    ['Floor Cleaner 1L', 380, 460, 3], ['Tissue Box', 145, 190, 6], ['Garbage Bags (30)', 210, 280, 3],
  ] },
  { name: 'Personal Care', code: 'PCR', products: [
    ['Beauty Soap 130g', 118, 150, 7], ['Shampoo 185ml', 390, 465, 4], ['Toothpaste 100g', 205, 250, 5],
    ['Hand Wash 200ml', 230, 285, 4], ['Baby Diapers (Pack of 24)', 1080, 1250, 2],
  ] },
];

export const DEMO_SUPPLIERS = [
  { name: 'Al-Noor Grain Traders', contact_person: 'Tariq', phone: '0300-5550101', address: 'Grain Market' },
  { name: 'Karachi Oil Depot', contact_person: 'Nadeem', phone: '0300-5550102', address: 'Site Area' },
  { name: 'City Beverages', contact_person: 'Saad', phone: '0300-5550103', address: 'Main Bazaar' },
  { name: 'Fresh Valley Dairy', contact_person: 'Imran', phone: '0300-5550104', address: 'Ring Road' },
  { name: 'Everyday Distributors', contact_person: 'Farah', phone: '0300-5550105', address: 'Commercial Block B' },
];

export const DEMO_CUSTOMERS = [
  'Bilal Hussain', 'Ayesha Siddiqui', 'Kamran Sheikh', 'Sana Malik', 'Usman Tariq', 'Hina Qureshi',
  'Corner Café', 'Zainab Raza', 'Faisal Mehmood', 'Green Street School', 'Adeel Akhtar', 'Mariam Yousaf',
].map((name, i) => ({ name, phone: `0321-555${String(200 + i).padStart(4, '0')}` }));

export const DEMO_EXPENSES = [
  { day: 1, category: 'Rent', note: 'Shop rent', min: 28000, max: 28000 },
  { day: 2, category: 'Salaries', note: 'Staff salaries', min: 30000, max: 34000 },
  { day: 8, category: 'Utilities', note: 'Electricity bill', min: 7000, max: 13000 },
  { day: 10, category: 'Utilities', note: 'Internet', min: 3500, max: 3500 },
  { day: 17, category: 'Supplies', note: 'Shopping bags and receipt rolls', min: 2500, max: 5000 },
  { day: 22, category: 'Transport', note: 'Delivery fuel', min: 4000, max: 9000 },
];
