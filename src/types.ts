export const OWNER_EMAIL = 'nisha.0251mba343@dgu.ac.in';

export type UserRole = 'customer' | 'admin';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  price: number;
  unit: string;
  imageUrl?: string;
  isAvailable: boolean;
  isSeasonal: boolean;
  seasonalNote?: string;
  sourcingInfo?: string;
  isWeeklyBox: boolean;
  boxContents?: string;
  isDemoSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AddressMap {
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
}

export interface DeliveryAddress extends AddressMap {
  id: string;
  userId: string;
  label: string;
  instructions?: string;
  isDefault: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderItem {
  productId: string;
  name: string;
  unit: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  imageUrl?: string;
}

export type PaymentMethod = 'COD' | 'MANUAL_UPI';
export type PaymentStatus = 'Pending' | 'Paid' | 'Refunded';
export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Preparing'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface Order {
  id: string;
  orderCode: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: AddressMap;
  deliveryInstructions?: string;
  preferredDeliveryDate?: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  idempotencyKey: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type SubscriptionCadence = 'weekly' | 'monthly';

export interface SubscriptionPlan {
  id: string;
  name: string;
  cadence: SubscriptionCadence;
  price: number;
  priceConfigured: boolean;
  description: string;
  deliveryFrequency: string;
  terms?: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type SubscriptionStatus =
  | 'Active'
  | 'Paused'
  | 'Pause Requested'
  | 'Cancellation Requested'
  | 'Cancelled';

export interface Subscription {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  planId: string;
  planName: string;
  cadence: SubscriptionCadence;
  price: number;
  deliveryFrequency: string;
  deliveryAddress: AddressMap;
  status: SubscriptionStatus;
  startDate: string;
  nextDeliveryDate: string;
  requestNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DeliveryRecord {
  id: string;
  userId: string;
  orderId?: string;
  subscriptionId?: string;
  status: 'Scheduled' | 'Out for Delivery' | 'Delivered' | 'Skipped';
  scheduledDate: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  message: string;
  status: 'Open' | 'Resolved';
  adminNotes?: string;
  userId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TestimonialItem {
  id: string;
  author: string;
  locality: string;
  quote: string;
  isSample: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface SocialLinks {
  instagram?: string;
  facebook?: string;
  whatsapp?: string;
}

export interface PublicBusinessSettings {
  businessName: string;
  location: string;
  contactEmail?: string;
  contactPhone?: string;
  contactAddress?: string;
  deliveryAreas?: string;
  deliveryFee: number;
  minOrderAmount: number;
  freeDeliveryThreshold?: number;
  weeklyBoxPrice: number;
  monthlyPlanPrice?: number;
  monthlyPlanConfigured: boolean;
  monthlyPlanTerms?: string;
  heroHeadline?: string;
  heroSubheadline?: string;
  sourcingStatement?: string;
  certificationsNote?: string;
  operatingHours?: string;
  socialLinks?: SocialLinks;
  testimonials?: TestimonialItem[];
  faqs?: FaqItem[];
  updatedAt?: unknown;
}

export interface FinancialSettings {
  weeklyBoxSellingPrice: number;
  variableCostPerBox: number;
  monthlyFixedOperatingCost: number;
  expectedMonthlyCustomers: number;
  purchasesPerCustomerPerMonth: number;
  updatedAt?: unknown;
}

export interface Expense {
  id: string;
  title: string;
  category: string;
  amount: number;
  expenseDate: string;
  notes?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetCollection: string;
  targetId: string;
  details?: string;
  createdAt?: unknown;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
