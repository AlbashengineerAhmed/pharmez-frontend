export type Locale = "en" | "ar";

export type UserRole =
  | "customer"
  | "pharmacy_owner"
  | "pharmacy_staff"
  | "admin"
  | "delivery";

export type AccountStatus = "active" | "suspended" | "pending";

export interface User {
  id: string;
  name: string;
  nameAr?: string;
  email: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  avatarUrl?: string;
  pharmacyId?: string;
  allergies?: string[];
  defaultAddressId?: string;
  createdAt: string;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  governorate: string;
  city: string;
  street: string;
  building: string;
  floor?: string;
  apartment?: string;
  notes?: string;
  phone: string;
  lat?: number;
  lng?: number;
  isDefault: boolean;
}

export interface WorkingHour {
  day:
    | "saturday"
    | "sunday"
    | "monday"
    | "tuesday"
    | "wednesday"
    | "thursday"
    | "friday";
  open: string;
  close: string;
  isClosed: boolean;
}

export interface Pharmacy {
  id: string;
  slug: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  logoUrl?: string;
  licenseNumber: string;
  licenseDocumentUrl?: string;
  phone: string;
  email: string;
  governorate: string;
  city: string;
  address: string;
  addressAr: string;
  distanceKm: number;
  deliveryTimeMinutes: number;
  deliveryFee: number;
  minOrderAmount: number;
  rating: number;
  reviewsCount: number;
  isOpen: boolean;
  isVerified: boolean;
  codEnabled: boolean;
  status: "active" | "pending" | "suspended" | "rejected";
  workingHours: WorkingHour[];
}

export interface PharmacyApplication {
  id: string;
  pharmacyName: string;
  pharmacyNameAr: string;
  ownerName: string;
  email: string;
  phone: string;
  governorate: string;
  city: string;
  address: string;
  licenseNumber: string;
  licenseFileName: string;
  commercialRegisterFileName: string;
  status: "pending" | "approved" | "rejected";
  submittedAt: string;
  reviewNotes?: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  iconName: string;
  accentColor: string;
  medicinesCount: number;
  isActive: boolean;
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  nameAr: string;
  country: string;
  isActive: boolean;
}

export interface PharmacyMedicineOffer {
  pharmacyId: string;
  pharmacySlug: string;
  pharmacyName: string;
  pharmacyNameAr: string;
  price: number;
  originalPrice?: number;
  stockQuantity: number;
  deliveryFee: number;
  deliveryTimeMinutes: number;
  rating: number;
  isOpen: boolean;
}

export interface Medicine {
  id: string;
  slug: string;
  sku: string;
  name: string;
  nameAr: string;
  genericName: string;
  activeIngredient: string;
  dosageForm: "Tablet" | "Capsule" | "Syrup" | "Cream" | "Injection" | "Drops" | "Supplement";
  packSize: string;
  description: string;
  descriptionAr: string;
  usageInstructions: string;
  usageInstructionsAr: string;
  warnings: string;
  warningsAr: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  categoryNameAr: string;
  brandId: string;
  brandName: string;
  requiresPrescription: boolean;
  isFeatured: boolean;
  rating: number;
  reviewsCount: number;
  basePrice: number;
  imageTone: string;
  imageUrl?: string;
  pharmacyOffers: PharmacyMedicineOffer[];
}

export interface InventoryBatch {
  id: string;
  batchNumber: string;
  quantity: number;
  expiryDate: string;
  receivedAt: string;
  costPrice: number;
}

export interface InventoryItem {
  id: string;
  pharmacyId: string;
  medicineId: string;
  medicineSlug: string;
  medicineName: string;
  medicineNameAr: string;
  sku: string;
  categoryName: string;
  requiresPrescription: boolean;
  sellingPrice: number;
  originalPrice?: number;
  availableQuantity: number;
  lowStockThreshold: number;
  nearestExpiryDate: string;
  batches: InventoryBatch[];
  updatedAt: string;
}

export interface InventoryMovement {
  id: string;
  pharmacyId: string;
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  type: "restock" | "sale" | "adjustment" | "expired_writeoff" | "return";
  quantityDelta: number;
  reason: string;
  performedBy: string;
  createdAt: string;
}

export interface PharmacyStaffMember {
  id: string;
  pharmacyId: string;
  name: string;
  email: string;
  phone: string;
  roleTitle: "Pharmacist" | "Senior Pharmacist" | "Inventory Manager" | "Cashier";
  status: "active" | "invited" | "suspended";
  permissions: string[];
  joinedAt: string;
}

export interface CartItem {
  id: string;
  medicineId: string;
  medicineSlug: string;
  medicineName: string;
  medicineNameAr: string;
  packSize: string;
  requiresPrescription: boolean;
  unitPrice: number;
  quantity: number;
  maxStock: number;
  pharmacyId: string;
  pharmacyName: string;
  pharmacyNameAr: string;
  imageTone: string;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  descriptionAr: string;
  discountType: "percentage" | "fixed" | "free_delivery";
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number;
  usageLimit: number;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready_for_pickup"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "rejected"
  | "failed_delivery";

export type PaymentMethod = "card" | "wallet" | "cod";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded" | "partially_refunded";

export interface OrderTimelineEvent {
  status: OrderStatus;
  label: string;
  labelAr: string;
  timestamp: string;
  note?: string;
}

export interface OrderItem {
  medicineId: string;
  medicineName: string;
  medicineNameAr: string;
  packSize: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  pharmacyId: string;
  pharmacyName: string;
  pharmacyNameAr: string;
  pharmacyPhone: string;
  pharmacyAddress: string;
  deliveryAgentId?: string;
  deliveryAgentName?: string;
  deliveryAgentPhone?: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  discountAmount: number;
  couponCode?: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  deliveryAddress: {
    label: string;
    governorate: string;
    city: string;
    street: string;
    building: string;
    notes?: string;
    lat?: number;
    lng?: number;
  };
  prescriptionId?: string;
  cancellationReason?: string;
  failedDeliveryReason?: string;
  timeline: OrderTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface Prescription {
  id: string;
  referenceCode: string;
  customerId: string;
  customerName: string;
  pharmacyId: string;
  pharmacyName: string;
  pharmacyNameAr: string;
  fileName: string;
  fileType: "image" | "pdf";
  fileSizeKb: number;
  previewUrl: string;
  notes?: string;
  status: "pending" | "approved" | "dispensed" | "rejected";
  pharmacistNotes?: string;
  suggestedMedicines?: { medicineId: string; name: string; price: number }[];
  createdAt: string;
  reviewedAt?: string;
}

export interface Offer {
  id: string;
  pharmacyId?: string;
  pharmacyName?: string;
  title: string;
  titleAr: string;
  subtitle: string;
  subtitleAr: string;
  badgeText: string;
  discountPercent: number;
  categorySlug?: string;
  validUntil: string;
  isActive: boolean;
  tone: "emerald" | "lemon" | "teal";
}

export interface HomepageBanner {
  id: string;
  title: string;
  titleAr: string;
  subtitle: string;
  subtitleAr: string;
  ctaLabel: string;
  ctaLabelAr: string;
  ctaHref: string;
  position: "hero" | "promo";
  isActive: boolean;
}

export interface PaymentTransaction {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  pharmacyName: string;
  amount: number;
  refundedAmount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  gatewayRef: string;
  createdAt: string;
}

export interface DeliveryAgent {
  id: string;
  name: string;
  email: string;
  phone: string;
  vehicleType: "Motorcycle" | "Bicycle" | "Van";
  plateNumber: string;
  zone: string;
  isAvailable: boolean;
  status: "active" | "pending" | "suspended";
  completedDeliveries: number;
  onTimeRate: number;
  rating: number;
  cashCollectedToday: number;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  content: string;
  attachmentName?: string;
  createdAt: string;
  isRead: boolean;
}

export interface ChatThread {
  id: string;
  customerId: string;
  customerName: string;
  pharmacyId: string;
  pharmacyName: string;
  pharmacyNameAr: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
  isFlagged?: boolean;
  messages: ChatMessage[];
}

export interface NotificationItem {
  id: string;
  userId?: string;
  targetRole?: UserRole | "all";
  title: string;
  titleAr: string;
  body: string;
  bodyAr: string;
  type: "order" | "prescription" | "chat" | "promo" | "system";
  href?: string;
  isRead: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  targetType: "medicine" | "pharmacy";
  targetId: string;
  targetName: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  pharmacyReply?: string;
  status: "published" | "flagged" | "hidden";
  createdAt: string;
}

export interface Complaint {
  id: string;
  referenceCode: string;
  customerId: string;
  customerName: string;
  pharmacyId: string;
  pharmacyName: string;
  orderNumber?: string;
  subject: string;
  description: string;
  severity: "low" | "medium" | "high";
  status: "open" | "investigating" | "resolved" | "escalated";
  resolutionNote?: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  category: "order" | "payment" | "technical" | "account";
  subject: string;
  description: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: "open" | "in_progress" | "resolved" | "closed";
  replies: { author: string; role: string; message: string; createdAt: string }[];
  createdAt: string;
}

export interface MedicalTest {
  id: string;
  name: string;
  nameAr: string;
  category: string;
  price: number;
  turnaroundHours: number;
  homeSampleAvailable: boolean;
  preparationNotes: string;
  isActive: boolean;
}

export interface RoleDefinition {
  id: string;
  name: string;
  slug: string;
  description: string;
  usersCount: number;
  isSystem: boolean;
}

export interface PrivilegeEntry {
  id: string;
  resource: string;
  action: "view" | "create" | "edit" | "delete" | "approve";
  roles: Record<string, boolean>;
}

export interface ServiceArea {
  id: string;
  governorate: string;
  city: string;
  baseDeliveryFee: number;
  freeDeliveryThreshold: number;
  estimatedMinutes: number;
  isActive: boolean;
}

export interface PlatformSettings {
  platformName: string;
  supportEmail: string;
  supportPhone: string;
  defaultCurrency: "EGP" | "USD" | "SAR";
  defaultDeliveryFee: number;
  freeDeliveryThreshold: number;
  codGlobalEnabled: boolean;
  prescriptionReviewSlaMinutes: number;
  commissionPercentage: number;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  ipAddress: string;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiError {
  statusCode: number;
  message: string;
  errors?: Record<string, string[]>;
}
