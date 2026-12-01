import type {
  Category,
  FinancialSettings,
  Product,
  PublicBusinessSettings,
  SubscriptionPlan,
} from '../types';

export const IMAGE_ASSETS = {
  heroVegBox: '/src/assets/images/hero_veg_box_1796111132982.jpg',
  weeklyBox: '/src/assets/images/product_weekly_box_1796111132624.jpg',
  leafyGreens: '/src/assets/images/product_leafy_greens_1796111134078.jpg',
  dailyEssentials: '/src/assets/images/product_daily_essentials_1796111134155.jpg',
  seasonalHarvest: '/src/assets/images/product_seasonal_harvest_1796111134683.jpg',
  farmSourcing: '/src/assets/images/about_farm_sourcing_1796111134850.jpg',
};

export const DEFAULT_PUBLIC_SETTINGS: PublicBusinessSettings = {
  businessName: 'Organic Veg Box',
  location: 'Dehradun, Uttarakhand, India',
  contactEmail: '',
  contactPhone: '',
  contactAddress: 'Dehradun, Uttarakhand (Exact dispatch hub configurable by Admin)',
  deliveryAreas: 'Dehradun serviceable localities (Configure specific zones in Admin Settings)',
  deliveryFee: 30,
  minOrderAmount: 199,
  freeDeliveryThreshold: 499,
  weeklyBoxPrice: 499,
  monthlyPlanPrice: 0,
  monthlyPlanConfigured: false,
  monthlyPlanTerms:
    'Monthly subscription pricing and exact terms are configurable from the Admin Dashboard.',
  heroHeadline: 'Fresh Vegetables. Delivered to Your Doorstep.',
  heroSubheadline:
    'Discover fresh, seasonal vegetables with convenient home delivery in Dehradun from Organic Veg Box. Make everyday vegetable shopping simpler.',
  sourcingStatement:
    'Organic Veg Box focuses on fresh, seasonal, and transparently sourced vegetables intended to support local farmers around Dehradun. Verified sourcing records and any future organic certifications can be added directly by the store administrator.',
  certificationsNote:
    'No third-party organic certification or laboratory residue claim is asserted unless explicitly documented by the administrator below.',
  operatingHours: 'Configurable in Admin Dashboard',
  socialLinks: {
    instagram: '',
    facebook: '',
    whatsapp: '',
  },
  testimonials: [
    {
      id: 'sample-1',
      author: 'Sample Customer A',
      locality: 'Dehradun (Sample Placeholder)',
      quote:
        'Sample placeholder testimonial — replace with genuine customer feedback once live deliveries begin.',
      isSample: true,
    },
    {
      id: 'sample-2',
      author: 'Sample Customer B',
      locality: 'Dehradun (Sample Placeholder)',
      quote:
        'Sample placeholder testimonial — editable from the Business Settings tab inside the Admin Dashboard.',
      isSample: true,
    },
  ],
  faqs: [
    {
      id: 'faq-1',
      question: 'How does Organic Veg Box source its vegetables?',
      answer:
        'We focus on fresh, seasonal produce sourced with transparent origin notes whenever available. We do not claim third-party organic certification unless verified documentation is published in our sourcing section.',
    },
    {
      id: 'faq-2',
      question: 'What is included in the Weekly Vegetable Box?',
      answer:
        'The weekly box is offered at an initial proposed estimate of ₹499 and its exact seasonal contents and weight are configured by the administrator before each dispatch cycle.',
    },
    {
      id: 'faq-3',
      question: 'How do payments and subscriptions work?',
      answer:
        'Orders currently support Cash on Delivery (COD) or manual UPI confirmation on delivery. Online recurring payment gateway integration is pending, so subscriptions do not auto-charge cards.',
    },
    {
      id: 'faq-4',
      question: 'Can I pause or cancel a subscription?',
      answer:
        'Yes. Signed-in customers can submit a pause or cancellation request directly from their Customer Dashboard.',
    },
  ],
};

export const DEFAULT_FINANCIAL_SETTINGS: FinancialSettings = {
  weeklyBoxSellingPrice: 499,
  variableCostPerBox: 350,
  monthlyFixedOperatingCost: 10000,
  expectedMonthlyCustomers: 50,
  purchasesPerCustomerPerMonth: 4,
};

export const DEFAULT_CATEGORIES: Array<Omit<Category, 'createdAt' | 'updatedAt'>> = [
  {
    id: 'cat-vegetable-boxes',
    name: 'Vegetable Boxes',
    slug: 'vegetable-boxes',
    description: 'Curated weekly seasonal vegetable boxes (admin-configurable contents).',
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'cat-leafy-vegetables',
    name: 'Leafy Vegetables',
    slug: 'leafy-vegetables',
    description: 'Fresh seasonal greens such as spinach, fenugreek, and coriander.',
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'cat-daily-essentials',
    name: 'Daily Essentials',
    slug: 'daily-essentials',
    description: 'Everyday kitchen staples such as tomatoes, onions, potatoes, and ginger.',
    sortOrder: 3,
    isActive: true,
  },
  {
    id: 'cat-seasonal-vegetables',
    name: 'Seasonal Vegetables',
    slug: 'seasonal-vegetables',
    description: 'Regionally harvested seasonal vegetables available during peak harvest.',
    sortOrder: 4,
    isActive: true,
  },
];

export const DEFAULT_PRODUCTS: Array<Omit<Product, 'createdAt' | 'updatedAt'>> = [
  {
    id: 'weekly-veg-box',
    name: 'Weekly Vegetable Box (Proposed)',
    description:
      'Our signature seasonal vegetable box designed for Dehradun households. Proposed introductory estimate of ₹499; exact contents and weight are configured by the administrator prior to each dispatch.',
    categoryId: 'cat-vegetable-boxes',
    categoryName: 'Vegetable Boxes',
    price: 499,
    unit: '1 Box (Admin-configured seasonal assortment)',
    imageUrl: IMAGE_ASSETS.weeklyBox,
    isAvailable: false,
    isSeasonal: true,
    seasonalNote: 'Contents vary weekly by seasonal harvest',
    sourcingInfo: 'Transparently sourced seasonal produce — editable in Admin Dashboard.',
    isWeeklyBox: true,
    boxContents:
      'Administrator-configured weekly assortment (to be finalized per harvest cycle before confirming stock).',
    isDemoSample: true,
  },
  {
    id: 'sample-leafy-bundle',
    name: 'Fresh Leafy Greens Trio (Sample)',
    description:
      'Editable demo sample featuring seasonal leafy greens such as palak (spinach), methi, and fresh coriander.',
    categoryId: 'cat-leafy-vegetables',
    categoryName: 'Leafy Vegetables',
    price: 90,
    unit: '3 bunches (Sample)',
    imageUrl: IMAGE_ASSETS.leafyGreens,
    isAvailable: false,
    isSeasonal: true,
    seasonalNote: 'Best harvested in cool mornings',
    sourcingInfo: 'Sample sourcing placeholder — update with actual farm/mandi details in Admin.',
    isWeeklyBox: false,
    boxContents: '',
    isDemoSample: true,
  },
  {
    id: 'sample-daily-staples',
    name: 'Daily Kitchen Essentials Pack (Sample)',
    description:
      'Editable demo sample for everyday staples including tomatoes, red onions, potatoes, and fresh ginger.',
    categoryId: 'cat-daily-essentials',
    categoryName: 'Daily Essentials',
    price: 180,
    unit: '1 Pack (Sample)',
    imageUrl: IMAGE_ASSETS.dailyEssentials,
    isAvailable: false,
    isSeasonal: false,
    seasonalNote: 'Available year-round subject to admin stock confirmation',
    sourcingInfo: 'Sample sourcing placeholder — editable in Admin Dashboard.',
    isWeeklyBox: false,
    boxContents: '',
    isDemoSample: true,
  },
  {
    id: 'sample-seasonal-harvest',
    name: 'Seasonal Harvest Selection (Sample)',
    description:
      'Editable demo sample of seasonal regional produce such as bottle gourd, ridge gourd, green beans, and carrots.',
    categoryId: 'cat-seasonal-vegetables',
    categoryName: 'Seasonal Vegetables',
    price: 160,
    unit: '1 Assortment (Sample)',
    imageUrl: IMAGE_ASSETS.seasonalHarvest,
    isAvailable: false,
    isSeasonal: true,
    seasonalNote: 'Seasonal crop rotation',
    sourcingInfo: 'Sample sourcing placeholder — editable in Admin Dashboard.',
    isWeeklyBox: false,
    boxContents: '',
    isDemoSample: true,
  },
];

export const DEFAULT_SUBSCRIPTION_PLANS: Array<Omit<SubscriptionPlan, 'createdAt' | 'updatedAt'>> = [
  {
    id: 'plan-weekly-box',
    name: 'Weekly Vegetable Box Plan',
    cadence: 'weekly',
    price: 499,
    priceConfigured: true,
    description:
      'Receive a fresh seasonal vegetable box every week at our proposed introductory estimate of ₹499 per box (editable by admin). No automatic online card billing — pay via Cash on Delivery or manual confirmation.',
    deliveryFrequency: 'Once every week',
    terms:
      'Proposed ₹499/box estimate. Pause or request cancellation anytime from your Customer Dashboard.',
    isActive: true,
  },
  {
    id: 'plan-monthly-box',
    name: 'Monthly Vegetable Box Plan',
    cadence: 'monthly',
    price: 0,
    priceConfigured: false,
    description:
      'Monthly subscription pricing and exact delivery terms are configurable through the Admin Dashboard and will open for enrollment once finalized by the owner.',
    deliveryFrequency: 'Configurable (Weekly deliveries across a monthly cycle)',
    terms: 'Monthly pricing and terms pending administrator configuration.',
    isActive: true,
  },
];
