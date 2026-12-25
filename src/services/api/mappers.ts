import type {
  AccountStatus,
  Address,
  AuditLogEntry,
  Brand,
  CartItem,
  Category,
  ChatMessage,
  ChatThread,
  Complaint,
  Coupon,
  DeliveryAgent,
  HomepageBanner,
  InventoryItem,
  InventoryMovement,
  MedicalTest,
  Medicine,
  NotificationItem,
  Offer,
  Order,
  OrderStatus,
  OrderTimelineEvent,
  PaymentMethod,
  PaymentStatus,
  PaymentTransaction,
  Pharmacy,
  PharmacyApplication,
  PharmacyMedicineOffer,
  PharmacyStaffMember,
  PlatformSettings,
  Prescription,
  PrivilegeEntry,
  Review,
  RoleDefinition,
  ServiceArea,
  SupportTicket,
  User,
  UserRole,
  WorkingHour,
} from "@/types";

type RawRecord = Record<string, unknown>;

export function extractId(val: unknown): string {
  if (!val) return "";
  if (typeof val === "string") return val;
  if (typeof val === "object") {
    const obj = val as RawRecord;
    if (obj._id) return extractId(obj._id);
    if (obj.id) return String(obj.id);
  }
  return String(val);
}

function asObj(val: unknown): RawRecord | null {
  return val && typeof val === "object" && !Array.isArray(val)
    ? (val as RawRecord)
    : null;
}

function asStr(val: unknown, fallback = ""): string {
  if (typeof val === "string") return val;
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  return fallback;
}

function asNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function asArr<T = unknown>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

export function mapBackendRole(role: unknown): UserRole {
  const raw = asStr(role, "customer").toLowerCase();
  if (raw === "super_admin" || raw === "admin" || raw === "support_agent") {
    return "admin";
  }
  if (raw === "pharmacy_owner") return "pharmacy_owner";
  if (raw === "pharmacist" || raw === "pharmacy_staff") return "pharmacy_staff";
  if (raw === "delivery_agent" || raw === "delivery") return "delivery";
  return "customer";
}

export function mapFrontendRoleToBackend(role: string): string {
  if (role === "pharmacy_staff") return "pharmacist";
  if (role === "delivery") return "delivery_agent";
  return role;
}

export function mapOrderStatus(status: unknown): OrderStatus {
  const raw = asStr(status, "pending");
  if (raw === "accepted") return "confirmed";
  if (raw === "awaiting_payment") return "pending";
  return raw as OrderStatus;
}

export function mapOrderStatusToBackend(status: OrderStatus): string {
  if (status === "confirmed") return "accepted";
  return status;
}

export function mapPaymentMethodFromBackend(method: unknown): PaymentMethod {
  const raw = asStr(method, "cash_on_delivery");
  if (raw === "cash_on_delivery" || raw === "cod") return "cod";
  if (raw === "wallet") return "wallet";
  return "card";
}

export function mapPaymentMethodToBackend(method: PaymentMethod): string {
  if (method === "cod") return "cash_on_delivery";
  return method;
}

export function mapUser(raw: unknown): User {
  const obj = asObj(raw) ?? {};
  return {
    id: extractId(obj),
    name: asStr(obj.name, "User"),
    nameAr: asStr(obj.nameAr) || undefined,
    email: asStr(obj.email),
    phone: asStr(obj.phone, "+20 100 000 0000"),
    role: mapBackendRole(obj.role),
    status: (asStr(obj.status, "active") as AccountStatus) || "active",
    avatarUrl: asStr(obj.avatarUrl) || undefined,
    pharmacyId: obj.pharmacyId ? extractId(obj.pharmacyId) : undefined,
    allergies: asArr<string>(obj.allergies),
    createdAt: asStr(obj.createdAt, new Date().toISOString()),
  };
}

export function mapAddress(raw: unknown): Address {
  const obj = asObj(raw) ?? {};
  const loc = asObj(obj.location);
  const coords = asArr<number>(loc?.coordinates);
  return {
    id: extractId(obj),
    userId: extractId(obj.userId),
    label: asStr(obj.label, "Home"),
    governorate: asStr(obj.governorate, "Cairo"),
    city: asStr(obj.city, "Maadi"),
    street: asStr(obj.street),
    building: asStr(obj.building),
    floor: asStr(obj.floor) || undefined,
    apartment: asStr(obj.apartment) || undefined,
    notes: asStr(obj.notes) || undefined,
    phone: asStr(obj.phone),
    lng: coords.length >= 2 ? asNum(coords[0]) : undefined,
    lat: coords.length >= 2 ? asNum(coords[1]) : undefined,
    isDefault: Boolean(obj.isDefault),
  };
}

const DEFAULT_HOURS: WorkingHour[] = [
  { day: "saturday", open: "08:00", close: "23:59", isClosed: false },
  { day: "sunday", open: "08:00", close: "23:59", isClosed: false },
  { day: "monday", open: "08:00", close: "23:59", isClosed: false },
  { day: "tuesday", open: "08:00", close: "23:59", isClosed: false },
  { day: "wednesday", open: "08:00", close: "23:59", isClosed: false },
  { day: "thursday", open: "08:00", close: "23:59", isClosed: false },
  { day: "friday", open: "10:00", close: "23:59", isClosed: false },
];

export function mapPharmacy(raw: unknown): Pharmacy {
  const obj = asObj(raw) ?? {};
  const rawHours = asArr<RawRecord>(obj.workingHours);
  const workingHours: WorkingHour[] =
    rawHours.length > 0
      ? rawHours.map((w) => ({
          day: asStr(w.day, "saturday").toLowerCase() as WorkingHour["day"],
          open: asStr(w.openTime ?? w.open, "09:00"),
          close: asStr(w.closeTime ?? w.close, "23:00"),
          isClosed: Boolean(w.isClosed),
        }))
      : DEFAULT_HOURS;

  const isApproved = obj.isApproved !== false;
  const isActive = obj.isActive !== false;
  const derivedStatus: Pharmacy["status"] = !isApproved
    ? "pending"
    : isActive
      ? "active"
      : "suspended";

  return {
    id: extractId(obj),
    slug: asStr(obj.slug, extractId(obj)),
    name: asStr(obj.name),
    nameAr: asStr(obj.nameAr, asStr(obj.name)),
    description: asStr(
      obj.description,
      "Licensed partner pharmacy providing verified medicines & pharmacist support."
    ),
    descriptionAr: asStr(obj.descriptionAr, asStr(obj.nameAr, asStr(obj.name))),
    logoUrl: asStr(obj.logoUrl) || undefined,
    licenseNumber: asStr(obj.licenseNumber, "EG-MOH-VERIFIED"),
    phone: asStr(obj.phone, "+20200000000"),
    email: asStr(obj.email),
    governorate: asStr(obj.governorate, "Cairo"),
    city: asStr(obj.city, "Cairo"),
    address: asStr(obj.address),
    addressAr: asStr(obj.addressAr, asStr(obj.address)),
    distanceKm: asNum(obj.distanceKm, 2.4),
    deliveryTimeMinutes: asNum(obj.deliveryTimeMinutes, 30),
    deliveryFee: asNum(obj.deliveryFee, 25),
    minOrderAmount: asNum(obj.minOrderAmount, 50),
    rating: asNum(obj.rating, 4.8),
    reviewsCount: asNum(obj.reviewsCount, 0),
    isOpen: obj.isOpen !== false,
    isVerified: Boolean(isApproved),
    codEnabled: obj.codEnabled !== false,
    status: (asStr(obj.status) as Pharmacy["status"]) || derivedStatus,
    workingHours,
  };
}

export function mapPharmacyApplication(raw: unknown): PharmacyApplication {
  const obj = asObj(raw) ?? {};
  const applicant = asObj(obj.applicantId);
  const licenseKey = asStr(obj.licenseDocumentKey, "license-document.pdf");
  const licenseFileName = licenseKey.split("/").pop() ?? licenseKey;
  return {
    id: extractId(obj),
    pharmacyName: asStr(obj.pharmacyName),
    pharmacyNameAr: asStr(obj.pharmacyNameAr, asStr(obj.pharmacyName)),
    ownerName: asStr(applicant?.name, "Pharmacy Applicant"),
    email: asStr(applicant?.email),
    phone: asStr(obj.phone, asStr(applicant?.phone)),
    governorate: asStr(obj.governorate),
    city: asStr(obj.city),
    address: asStr(obj.address),
    licenseNumber: asStr(obj.licenseNumber),
    licenseFileName,
    commercialRegisterFileName: asStr(obj.licenseDownloadUrl)
      ? "Verified Signed License"
      : "commercial-register.pdf",
    status: (asStr(obj.status, "pending") === "under_review"
      ? "pending"
      : asStr(obj.status, "pending")) as PharmacyApplication["status"],
    submittedAt: asStr(obj.createdAt, new Date().toISOString()),
    reviewNotes: asStr(obj.reviewNotes) || undefined,
  };
}

const CAT_ACCENTS: Record<string, string> = {
  "vitamins-supplements": "#fff7df",
  "skin-essentials": "#eaf0fa",
  "cold-flu-care": "#efece4",
  cardiology: "#dfe8f7",
};

export function mapCategory(raw: unknown): Category {
  const obj = asObj(raw) ?? {};
  const slug = asStr(obj.slug);
  return {
    id: extractId(obj),
    slug,
    name: asStr(obj.name),
    nameAr: asStr(obj.nameAr, asStr(obj.name)),
    description: asStr(obj.description),
    descriptionAr: asStr(obj.descriptionAr, asStr(obj.description)),
    iconName: asStr(obj.iconName, "Pill"),
    accentColor: asStr(obj.accentColor, CAT_ACCENTS[slug] ?? "#efece4"),
    medicinesCount: asNum(obj.medicinesCount, 0),
    isActive: obj.isActive !== false,
  };
}

export function mapBrand(raw: unknown): Brand {
  const obj = asObj(raw) ?? {};
  return {
    id: extractId(obj),
    slug: asStr(obj.slug),
    name: asStr(obj.name),
    nameAr: asStr(obj.nameAr, asStr(obj.name)),
    country: asStr(obj.country, "Egypt"),
    isActive: obj.isActive !== false,
  };
}

const TONE_BY_FORM: Record<string, string> = {
  Tablet: "#eaf0fa",
  Capsule: "#fff7df",
  Syrup: "#efece4",
  Cream: "#dfe8f7",
  Drops: "#f5efe0",
  Injection: "#e6ecf5",
  Supplement: "#fdf2d0",
};

export function mapMedicine(raw: unknown): Medicine {
  const obj = asObj(raw) ?? {};
  const catObj = asObj(obj.categoryId);
  const brandObj = asObj(obj.brandId);
  const ingredients = asArr<string>(obj.activeIngredients);
  const dosageForm = (asStr(obj.dosageForm, "Tablet") || "Tablet") as Medicine["dosageForm"];

  const rawOffers = asArr<RawRecord>(obj.pharmacyOffers);
  const pharmacyOffers: PharmacyMedicineOffer[] = rawOffers
    .map<PharmacyMedicineOffer | null>((o) => {
      const ph = asObj(o.pharmacy) ?? asObj(o.pharmacyId);
      const phId = ph ? extractId(ph) : extractId(o.pharmacyId);
      if (!phId) return null;
      return {
        pharmacyId: phId,
        pharmacySlug: asStr(ph?.slug, phId),
        pharmacyName: asStr(ph?.name, "Licensed Pharmacy"),
        pharmacyNameAr: asStr(ph?.nameAr, asStr(ph?.name, "صيدلية معتمدة")),
        price: asNum(o.sellingPrice ?? o.price, asNum(obj.basePrice)),
        ...(o.originalPrice !== undefined ? { originalPrice: asNum(o.originalPrice) } : {}),
        stockQuantity: asNum(o.availableQuantity ?? o.stockQuantity, 0),
        deliveryFee: asNum(ph?.deliveryFee, 25),
        deliveryTimeMinutes: asNum(ph?.deliveryTimeMinutes, 30),
        rating: asNum(ph?.rating, 4.8),
        isOpen: ph?.isOpen !== false,
      };
    })
    .filter((o): o is PharmacyMedicineOffer => o !== null);

  return {
    id: extractId(obj),
    slug: asStr(obj.slug, extractId(obj)),
    sku: asStr(obj.sku, `PHZ-${extractId(obj).slice(-6).toUpperCase()}`),
    name: asStr(obj.name),
    nameAr: asStr(obj.nameAr, asStr(obj.name)),
    genericName: asStr(obj.genericName, asStr(obj.name)),
    activeIngredient:
      ingredients.length > 0
        ? ingredients.join(", ")
        : asStr(obj.activeIngredient, asStr(obj.genericName)),
    dosageForm,
    packSize: asStr(obj.packSize, "Standard Pack"),
    description: asStr(obj.description),
    descriptionAr: asStr(obj.descriptionAr, asStr(obj.description)),
    usageInstructions: asStr(
      obj.usageInstructions,
      "Follow dosage guidance provided by your physician or pharmacist."
    ),
    usageInstructionsAr: asStr(
      obj.usageInstructionsAr,
      "يُستخدم وفقاً لإرشادات الطبيب أو الصيدلي."
    ),
    warnings: asStr(obj.warnings, "Store below 25°C away from children."),
    warningsAr: asStr(obj.warningsAr, "يُحفظ في درجة حرارة الغرفة بعيداً عن الأطفال."),
    categoryId: catObj ? extractId(catObj) : extractId(obj.categoryId),
    categorySlug: asStr(catObj?.slug, "all"),
    categoryName: asStr(catObj?.name, "General Care"),
    categoryNameAr: asStr(catObj?.nameAr, asStr(catObj?.name, "العناية العامة")),
    brandId: brandObj ? extractId(brandObj) : extractId(obj.brandId),
    brandName: asStr(brandObj?.name, "Pharmez Partner"),
    requiresPrescription: Boolean(obj.requiresPrescription),
    isFeatured: obj.isFeatured !== false,
    rating: asNum(obj.rating, 4.8),
    reviewsCount: asNum(obj.reviewsCount, 0),
    basePrice: asNum(obj.basePrice, pharmacyOffers[0]?.price ?? 0),
    imageTone: asStr(obj.imageTone, TONE_BY_FORM[dosageForm] ?? "#efece4"),
    imageUrl: asStr(obj.imageUrl) || undefined,
    pharmacyOffers,
  };
}

export function mapInventoryItem(raw: unknown): InventoryItem {
  const obj = asObj(raw) ?? {};
  const med = asObj(obj.medicineId);
  const qty = asNum(obj.quantity, 0);
  const reserved = asNum(obj.reservedQuantity, 0);
  const availableQuantity = Math.max(0, qty - reserved);
  const batches = asArr<RawRecord>(obj.batches).map((b, i) => ({
    id: extractId(b) || `bat-${i}`,
    batchNumber: asStr(b.batchNumber, "BATCH-01"),
    quantity: asNum(b.quantity, 0),
    expiryDate: asStr(b.expiryDate, new Date().toISOString()),
    receivedAt: asStr(b.receivedAt, new Date().toISOString()),
    costPrice: asNum(b.costPrice, Math.round(asNum(obj.sellingPrice, 0) * 0.75)),
  }));

  return {
    id: extractId(obj),
    pharmacyId: extractId(obj.pharmacyId),
    medicineId: med ? extractId(med) : extractId(obj.medicineId),
    medicineSlug: asStr(med?.slug),
    medicineName: asStr(med?.name, "Medicine"),
    medicineNameAr: asStr(med?.nameAr, asStr(med?.name)),
    sku: `PHZ-${(med ? extractId(med) : extractId(obj.medicineId)).slice(-6).toUpperCase()}`,
    categoryName: asStr(med?.dosageForm, "Pharmacy Stock"),
    requiresPrescription: Boolean(med?.requiresPrescription),
    sellingPrice: asNum(obj.sellingPrice, 0),
    originalPrice: obj.originalPrice !== undefined ? asNum(obj.originalPrice) : undefined,
    availableQuantity,
    lowStockThreshold: asNum(obj.lowStockThreshold, 10),
    nearestExpiryDate: asStr(
      obj.nearestExpiryDate,
      batches[0]?.expiryDate ?? new Date(Date.now() + 180 * 86400000).toISOString()
    ),
    batches,
    updatedAt: asStr(obj.updatedAt, new Date().toISOString()),
  };
}

export function mapInventoryMovement(raw: unknown): InventoryMovement {
  const obj = asObj(raw) ?? {};
  const med = asObj(obj.medicineId);
  const actor = asObj(obj.performedBy);
  return {
    id: extractId(obj),
    pharmacyId: extractId(obj.pharmacyId),
    medicineId: med ? extractId(med) : extractId(obj.medicineId),
    medicineName: asStr(med?.name, "Medicine SKU"),
    batchNumber: asStr(obj.batchNumber, "BATCH"),
    type: (asStr(obj.type, "adjustment") as InventoryMovement["type"]) || "adjustment",
    quantityDelta: asNum(obj.quantityDelta, 0),
    reason: asStr(obj.reason),
    performedBy: asStr(actor?.name, "Pharmacist"),
    createdAt: asStr(obj.createdAt, new Date().toISOString()),
  };
}

const STAFF_TITLE_BY_ROLE: Record<string, PharmacyStaffMember["roleTitle"]> = {
  owner: "Senior Pharmacist",
  pharmacist: "Pharmacist",
  assistant: "Inventory Manager",
};

export function mapPharmacyStaff(raw: unknown): PharmacyStaffMember {
  const obj = asObj(raw) ?? {};
  const user = asObj(obj.userId);
  const staffRole = asStr(obj.staffRole, "pharmacist");
  return {
    id: extractId(obj),
    pharmacyId: extractId(obj.pharmacyId),
    name: asStr(user?.name, "Pharmacy Staff"),
    email: asStr(user?.email),
    phone: asStr(user?.phone, "+201000000000"),
    roleTitle: STAFF_TITLE_BY_ROLE[staffRole] ?? "Pharmacist",
    status: (asStr(obj.status, "active") as PharmacyStaffMember["status"]) || "active",
    permissions: asArr<string>(obj.permissions),
    joinedAt: asStr(obj.createdAt, new Date().toISOString()),
  };
}

export function mapCartResponse(raw: unknown): CartItem[] {
  const obj = asObj(raw);
  if (!obj) return [];
  const pharmacy = asObj(obj.pharmacy);
  const pharmacyId = extractId(obj.pharmacyId);
  if (!pharmacyId) return [];

  const pharmacyName = asStr(pharmacy?.name, "Selected Pharmacy");
  const pharmacyNameAr = asStr(pharmacy?.nameAr, pharmacyName);

  return asArr<RawRecord>(obj.items).map((item) => {
    const medicineId = extractId(item.medicineId);
    return {
      id: `ci-${medicineId}-${pharmacyId}`,
      medicineId,
      medicineSlug: asStr(item.slug, medicineId),
      medicineName: asStr(item.name, "Medicine"),
      medicineNameAr: asStr(item.nameAr, asStr(item.name)),
      packSize: asStr(item.packSize, "Pack"),
      requiresPrescription: Boolean(item.requiresPrescription),
      unitPrice: asNum(item.unitPrice, 0),
      quantity: asNum(item.quantity, 1),
      maxStock: Math.max(1, asNum(item.availableStock, 10)),
      pharmacyId,
      pharmacyName,
      pharmacyNameAr,
      imageTone: "#efece4",
    };
  });
}

const TIMELINE_LABELS: Record<OrderStatus, { en: string; ar: string }> = {
  pending: { en: "Order Placed", ar: "تم استلام الطلب" },
  confirmed: { en: "Confirmed by Pharmacy", ar: "تم التأكيد من الصيدلية" },
  preparing: { en: "Pharmacist Preparing", ar: "جاري التجهيز" },
  ready_for_pickup: { en: "Ready for Pickup", ar: "جاهز للاستلام" },
  out_for_delivery: { en: "Out for Delivery", ar: "جاري التوصيل" },
  delivered: { en: "Delivered", ar: "تم التوصيل" },
  cancelled: { en: "Cancelled", ar: "ملغي" },
  rejected: { en: "Rejected by Pharmacy", ar: "مرفوض من الصيدلية" },
  failed_delivery: { en: "Delivery Failed", ar: "فشل التوصيل" },
};

export function mapOrder(raw: unknown): Order {
  const obj = asObj(raw) ?? {};
  const customer = asObj(obj.customerId);
  const pharmacy = asObj(obj.pharmacyId);
  const courier = asObj(obj.deliveryAgentId);
  const addr = asObj(obj.deliveryAddress) ?? {};

  const status = mapOrderStatus(obj.status);
  const rawPaymentStatus = asStr(obj.paymentStatus, "unpaid");
  const paymentStatus: PaymentStatus =
    rawPaymentStatus === "unpaid"
      ? "pending"
      : (rawPaymentStatus as PaymentStatus);

  const rawTimeline = asArr<RawRecord>(obj.timeline);
  const timeline: OrderTimelineEvent[] =
    rawTimeline.length > 0
      ? rawTimeline.map((evt) => {
          const st = mapOrderStatus(evt.toStatus ?? evt.status ?? status);
          const lbl = TIMELINE_LABELS[st] ?? TIMELINE_LABELS.pending;
          return {
            status: st,
            label: lbl.en,
            labelAr: lbl.ar,
            timestamp: asStr(evt.createdAt ?? evt.timestamp, new Date().toISOString()),
            note: asStr(evt.note) || undefined,
          };
        })
      : [
          {
            status,
            label: TIMELINE_LABELS[status]?.en ?? status,
            labelAr: TIMELINE_LABELS[status]?.ar ?? status,
            timestamp: asStr(obj.updatedAt ?? obj.createdAt, new Date().toISOString()),
          },
        ];

  return {
    id: extractId(obj),
    orderNumber: asStr(obj.orderNumber),
    customerId: customer ? extractId(customer) : extractId(obj.customerId),
    customerName: asStr(customer?.name, "Customer"),
    customerPhone: asStr(customer?.phone, asStr(addr.phone, "+201000000000")),
    pharmacyId: pharmacy ? extractId(pharmacy) : extractId(obj.pharmacyId),
    pharmacyName: asStr(
      obj.pharmacyNameSnapshot,
      asStr(pharmacy?.name, "Partner Pharmacy")
    ),
    pharmacyNameAr: asStr(
      obj.pharmacyNameArSnapshot,
      asStr(pharmacy?.nameAr, "صيدلية شريكة")
    ),
    pharmacyPhone: asStr(pharmacy?.phone, "+20223581010"),
    pharmacyAddress: asStr(pharmacy?.address, "Cairo, Egypt"),
    deliveryAgentId: obj.deliveryAgentId ? extractId(obj.deliveryAgentId) : undefined,
    deliveryAgentName: courier ? asStr(courier.name) : undefined,
    deliveryAgentPhone: courier ? asStr(courier.phone) : undefined,
    items: asArr<RawRecord>(obj.items).map((item) => ({
      medicineId: extractId(item.medicineId),
      medicineName: asStr(item.name ?? item.medicineName, "Medicine"),
      medicineNameAr: asStr(item.nameAr ?? item.medicineNameAr),
      packSize: asStr(item.packSize, "Pack"),
      quantity: asNum(item.quantity, 1),
      unitPrice: asNum(item.unitPrice, 0),
      totalPrice: asNum(item.totalPrice, 0),
    })),
    subtotal: asNum(obj.subtotal, 0),
    deliveryFee: asNum(obj.deliveryFee, 0),
    discountAmount: asNum(obj.discountAmount, 0),
    couponCode: asStr(obj.couponCode) || undefined,
    totalAmount: asNum(obj.totalAmount, 0),
    paymentMethod: mapPaymentMethodFromBackend(obj.paymentMethod),
    paymentStatus,
    status,
    deliveryAddress: {
      label: asStr(addr.label, "Delivery"),
      governorate: asStr(addr.governorate, "Cairo"),
      city: asStr(addr.city, "Cairo"),
      street: asStr(addr.street),
      building: asStr(addr.building),
      notes: asStr(addr.notes) || undefined,
    },
    prescriptionId: obj.prescriptionId ? extractId(obj.prescriptionId) : undefined,
    cancellationReason: asStr(obj.cancellationReason) || undefined,
    failedDeliveryReason: asStr(obj.failedDeliveryReason) || undefined,
    timeline,
    createdAt: asStr(obj.createdAt, new Date().toISOString()),
    updatedAt: asStr(obj.updatedAt, new Date().toISOString()),
  };
}

export function mapCoupon(raw: unknown): Coupon {
  const obj = asObj(raw) ?? {};
  return {
    id: extractId(obj),
    code: asStr(obj.code),
    description: asStr(obj.description, `Promo code ${asStr(obj.code)}`),
    descriptionAr: asStr(obj.descriptionAr, asStr(obj.description)),
    discountType: (asStr(obj.discountType, "percentage") as Coupon["discountType"]) || "percentage",
    discountValue: asNum(obj.discountValue, 0),
    minOrderAmount: asNum(obj.minOrderAmount, 0),
    maxDiscountAmount:
      obj.maxDiscountAmount !== undefined ? asNum(obj.maxDiscountAmount) : undefined,
    usageLimit: asNum(obj.usageLimit, 1000),
    usedCount: asNum(obj.usedCount, 0),
    expiresAt: asStr(obj.expiresAt, new Date(Date.now() + 60 * 86400000).toISOString()),
    isActive: obj.isActive !== false,
  };
}

export function mapOffer(raw: unknown): Offer {
  const obj = asObj(raw) ?? {};
  const ph = asObj(obj.pharmacyId);
  const pct = asNum(obj.discountPercentage ?? obj.discountPercent, 10);
  return {
    id: extractId(obj),
    pharmacyId: ph ? extractId(ph) : obj.pharmacyId ? extractId(obj.pharmacyId) : undefined,
    pharmacyName: asStr(ph?.name) || undefined,
    title: asStr(obj.title),
    titleAr: asStr(obj.titleAr, asStr(obj.title)),
    subtitle: asStr(obj.description ?? obj.subtitle),
    subtitleAr: asStr(obj.subtitleAr, asStr(obj.description)),
    badgeText: asStr(obj.badgeText, `${pct}% OFF`),
    discountPercent: pct,
    validUntil: asStr(obj.expiresAt ?? obj.validUntil, new Date().toISOString()),
    isActive: obj.isActive !== false,
    tone: "emerald",
  };
}

export function mapPrescription(raw: unknown): Prescription {
  const obj = asObj(raw) ?? {};
  const customer = asObj(obj.customerId);
  const pharmacy = asObj(obj.pharmacyId);
  const mime = asStr(obj.fileMimeType, "image/png");
  const isPdf = mime.includes("pdf");
  const fileKey = asStr(obj.fileKey, "prescription-upload");
  const fileName = fileKey.split("/").pop() ?? "prescription";
  const rawStatus = asStr(obj.status, "uploaded");
  const mappedStatus: Prescription["status"] =
    rawStatus === "uploaded" || rawStatus === "under_review"
      ? "pending"
      : (rawStatus as Prescription["status"]);

  return {
    id: extractId(obj),
    referenceCode: `RX-${extractId(obj).slice(-6).toUpperCase()}`,
    customerId: customer ? extractId(customer) : extractId(obj.customerId),
    customerName: asStr(customer?.name, "Patient"),
    pharmacyId: pharmacy ? extractId(pharmacy) : extractId(obj.pharmacyId),
    pharmacyName: asStr(pharmacy?.name, "Pharmacy"),
    pharmacyNameAr: asStr(pharmacy?.nameAr, asStr(pharmacy?.name, "صيدلية")),
    fileName,
    fileType: isPdf ? "pdf" : "image",
    fileSizeKb: Math.max(1, Math.round(asNum(obj.fileSize, 1024) / 1024)),
    previewUrl: asStr(obj.signedUrl ?? obj.previewUrl),
    notes: asStr(obj.patientNotes ?? obj.notes) || undefined,
    status: mappedStatus,
    pharmacistNotes: asStr(obj.reviewNotes ?? obj.pharmacistNotes) || undefined,
    createdAt: asStr(obj.createdAt, new Date().toISOString()),
    reviewedAt: asStr(obj.reviewedAt) || undefined,
  };
}

export function mapPaymentTransaction(raw: unknown): PaymentTransaction {
  const obj = asObj(raw) ?? {};
  const order = asObj(obj.orderId);
  const meta = asObj(obj.metadata);
  const rawStatus = asStr(obj.status, "pending");
  const mappedStatus: PaymentStatus =
    rawStatus === "succeeded"
      ? "paid"
      : rawStatus === "requires_action" || rawStatus === "created"
        ? "pending"
        : (rawStatus as PaymentStatus);

  return {
    id: extractId(obj),
    orderId: order ? extractId(order) : extractId(obj.orderId),
    orderNumber: asStr(order?.orderNumber, asStr(meta?.orderNumber, "PHZ-ORDER")),
    customerName: asStr(meta?.customerName, "Customer"),
    pharmacyName: asStr(meta?.pharmacyName, "Pharmacy"),
    amount: asNum(obj.amount, 0),
    refundedAmount: asNum(obj.refundAmount, 0),
    method: mapPaymentMethodFromBackend(obj.method),
    status: mappedStatus,
    gatewayRef: asStr(obj.providerIntentId, extractId(obj)),
    createdAt: asStr(obj.createdAt, new Date().toISOString()),
  };
}

export function mapDeliveryAgent(raw: unknown): DeliveryAgent {
  const obj = asObj(raw) ?? {};
  const user = asObj(obj.userId);
  const vehicleRaw = asStr(obj.vehicleType, "motorcycle").toLowerCase();
  const vehicleType: DeliveryAgent["vehicleType"] =
    vehicleRaw === "bicycle" ? "Bicycle" : vehicleRaw === "van" || vehicleRaw === "car" ? "Van" : "Motorcycle";
  const st = asStr(obj.status, "active");

  return {
    id: extractId(obj),
    name: asStr(user?.name, "Delivery Courier"),
    email: asStr(user?.email),
    phone: asStr(user?.phone, "+201000000000"),
    vehicleType,
    plateNumber: asStr(obj.licensePlate, "CAI-0000"),
    zone: "Greater Cairo",
    isAvailable: obj.isAvailable !== false,
    status: st === "offline" ? "active" : (st as DeliveryAgent["status"]),
    completedDeliveries: asNum(obj.completedTasksCount, 0),
    onTimeRate: 98,
    rating: 4.9,
    cashCollectedToday: 0,
  };
}

export function mapChatMessage(raw: unknown): ChatMessage {
  const obj = asObj(raw) ?? {};
  const sender = asObj(obj.senderId);
  const atts = asArr<string>(obj.attachments);
  return {
    id: extractId(obj),
    threadId: extractId(obj.chatId),
    senderId: sender ? extractId(sender) : extractId(obj.senderId),
    senderName: asStr(sender?.name, asStr(obj.senderName, "Participant")),
    senderRole: mapBackendRole(obj.senderRole ?? sender?.role),
    content: asStr(obj.content),
    attachmentName: atts[0] ? atts[0].split("/").pop() : undefined,
    createdAt: asStr(obj.createdAt, new Date().toISOString()),
    isRead: asArr(obj.readBy).length > 0,
  };
}

export function mapChatThread(raw: unknown, messages: ChatMessage[] = []): ChatThread {
  const obj = asObj(raw) ?? {};
  const customer = asObj(obj.customerId);
  const pharmacy = asObj(obj.pharmacyId);
  return {
    id: extractId(obj),
    customerId: customer ? extractId(customer) : extractId(obj.customerId),
    customerName: asStr(customer?.name, "Patient"),
    pharmacyId: pharmacy ? extractId(pharmacy) : extractId(obj.pharmacyId),
    pharmacyName: asStr(pharmacy?.name, "Pharmacy"),
    pharmacyNameAr: asStr(pharmacy?.nameAr, asStr(pharmacy?.name, "صيدلية")),
    lastMessage: asStr(obj.lastMessage, "Conversation started"),
    lastMessageAt: asStr(obj.lastMessageAt ?? obj.updatedAt, new Date().toISOString()),
    unreadCount: asNum(obj.unreadByCustomer, 0) + asNum(obj.unreadByPharmacy, 0),
    isFlagged: Boolean(obj.isFlagged),
    messages,
  };
}

export function mapNotification(raw: unknown): NotificationItem {
  const obj = asObj(raw) ?? {};
  const t = asStr(obj.type, "system");
  const mappedType: NotificationItem["type"] =
    t === "inventory" ? "system" : (t as NotificationItem["type"]);
  return {
    id: extractId(obj),
    userId: obj.recipientId ? extractId(obj.recipientId) : undefined,
    targetRole: obj.targetRole ? mapBackendRole(obj.targetRole) : undefined,
    title: asStr(obj.title),
    titleAr: asStr(obj.titleAr, asStr(obj.title)),
    body: asStr(obj.body),
    bodyAr: asStr(obj.bodyAr, asStr(obj.body)),
    type: mappedType,
    href: asStr(obj.href) || undefined,
    isRead: Boolean(obj.isRead),
    createdAt: asStr(obj.createdAt, new Date().toISOString()),
  };
}

export function mapReview(raw: unknown): Review {
  const obj = asObj(raw) ?? {};
  const customer = asObj(obj.customerId);
  const pharmacy = asObj(obj.pharmacyId);
  const medicine = asObj(obj.medicineId);
  const modStatus = asStr(obj.moderationStatus, "approved");
  const status: Review["status"] =
    modStatus === "approved"
      ? "published"
      : (modStatus as Review["status"]);

  return {
    id: extractId(obj),
    targetType: medicine ? "medicine" : "pharmacy",
    targetId: medicine
      ? extractId(medicine)
      : pharmacy
        ? extractId(pharmacy)
        : extractId(obj.pharmacyId),
    targetName: asStr(medicine?.name ?? pharmacy?.name, "Pharmez Order"),
    customerId: customer ? extractId(customer) : extractId(obj.customerId),
    customerName: asStr(customer?.name, "Verified Patient"),
    rating: asNum(obj.rating, 5),
    comment: asStr(obj.comment),
    pharmacyReply: asStr(obj.pharmacyReply) || undefined,
    status,
    createdAt: asStr(obj.createdAt, new Date().toISOString()),
  };
}

export function mapComplaint(raw: unknown): Complaint {
  const obj = asObj(raw) ?? {};
  const customer = asObj(obj.customerId);
  const pharmacy = asObj(obj.pharmacyId);
  const st = asStr(obj.status, "open");
  const status: Complaint["status"] =
    st === "assigned" ? "investigating" : st === "closed" ? "resolved" : (st as Complaint["status"]);
  return {
    id: extractId(obj),
    referenceCode: asStr(obj.referenceCode, `CMP-${extractId(obj).slice(-5).toUpperCase()}`),
    customerId: customer ? extractId(customer) : extractId(obj.customerId),
    customerName: asStr(customer?.name, "Patient"),
    pharmacyId: pharmacy ? extractId(pharmacy) : extractId(obj.pharmacyId),
    pharmacyName: asStr(pharmacy?.name, "Pharmacy"),
    orderNumber: obj.orderId ? extractId(obj.orderId) : undefined,
    subject: asStr(obj.subject),
    description: asStr(obj.description),
    severity: (asStr(obj.severity, "medium") as Complaint["severity"]) || "medium",
    status,
    resolutionNote: asStr(obj.resolutionNote) || undefined,
    createdAt: asStr(obj.createdAt, new Date().toISOString()),
  };
}

export function mapTicket(raw: unknown): SupportTicket {
  const obj = asObj(raw) ?? {};
  const user = asObj(obj.userId);
  const st = asStr(obj.status, "open");
  const mappedStatus: SupportTicket["status"] =
    st === "waiting_customer" ? "in_progress" : (st as SupportTicket["status"]);

  return {
    id: extractId(obj),
    ticketNumber: asStr(obj.ticketNumber),
    userId: user ? extractId(user) : extractId(obj.userId),
    userName: asStr(user?.name, "Pharmez User"),
    userRole: mapBackendRole(obj.userRole ?? user?.role),
    category: (asStr(obj.category, "order") as SupportTicket["category"]) || "order",
    subject: asStr(obj.subject),
    description: asStr(obj.description),
    priority: (asStr(obj.priority, "medium") as SupportTicket["priority"]) || "medium",
    status: mappedStatus,
    replies: asArr<RawRecord>(obj.replies).map((r) => ({
      author: asStr(r.authorName ?? r.author, "Support"),
      role: asStr(r.authorRole ?? r.role, "support"),
      message: asStr(r.message),
      createdAt: asStr(r.createdAt, new Date().toISOString()),
    })),
    createdAt: asStr(obj.createdAt, new Date().toISOString()),
  };
}

export function mapMedicalTest(raw: unknown): MedicalTest {
  const obj = asObj(raw) ?? {};
  return {
    id: extractId(obj),
    name: asStr(obj.name),
    nameAr: asStr(obj.nameAr, asStr(obj.name)),
    category: asStr(obj.category, "Diagnostics"),
    price: asNum(obj.price, 0),
    turnaroundHours: asNum(obj.turnaroundHours, 24),
    homeSampleAvailable: obj.homeSampleAvailable !== false,
    preparationNotes: asStr(obj.preparationNotes),
    isActive: obj.isActive !== false,
  };
}

export function mapRole(raw: unknown): RoleDefinition {
  const obj = asObj(raw) ?? {};
  return {
    id: extractId(obj),
    name: asStr(obj.name),
    slug: asStr(obj.slug),
    description: asStr(obj.description),
    usersCount: asNum(obj.usersCount, 0),
    isSystem: Boolean(obj.isSystem),
  };
}

export function mapPrivilegesToMatrix(
  rolesRaw: unknown[],
  privilegesRaw: unknown[]
): PrivilegeEntry[] {
  const rolePrivMap = new Map<string, Set<string>>();
  for (const r of rolesRaw) {
    const obj = asObj(r) ?? {};
    const roleSlug = mapBackendRole(obj.slug);
    const privs = asArr<unknown>(obj.privilegeIds).map((p) => extractId(p));
    rolePrivMap.set(roleSlug, new Set(privs));
  }

  return privilegesRaw.map((p) => {
    const obj = asObj(p) ?? {};
    const pid = extractId(obj);
    const key = asStr(obj.key, "resource:view");
    const [resource, actionRaw] = key.split(":");
    const action: PrivilegeEntry["action"] =
      actionRaw === "manage" || actionRaw === "write"
        ? "edit"
        : actionRaw === "approve"
          ? "approve"
          : actionRaw === "delete"
            ? "delete"
            : actionRaw === "create"
              ? "create"
              : "view";

    const roles: Record<string, boolean> = {};
    for (const [slug, set] of rolePrivMap.entries()) {
      roles[slug] = set.has(pid);
    }

    return {
      id: pid,
      resource: `${asStr(obj.module, resource)} (${key})`,
      action,
      roles,
    };
  });
}

export function mapBanner(raw: unknown, idx = 0): HomepageBanner {
  const obj = asObj(raw) ?? {};
  return {
    id: asStr(obj.id, `ban-${idx}`),
    title: asStr(obj.title),
    titleAr: asStr(obj.titleAr, asStr(obj.title)),
    subtitle: asStr(obj.subtitle),
    subtitleAr: asStr(obj.subtitleAr, asStr(obj.subtitle)),
    ctaLabel: "Explore Now",
    ctaLabelAr: "تصفح الآن",
    ctaHref: asStr(obj.href, "/medicines"),
    position: idx === 0 ? "hero" : "promo",
    isActive: obj.isActive !== false,
  };
}

export function mapServiceArea(raw: unknown, idx = 0): ServiceArea {
  const obj = asObj(raw) ?? {};
  return {
    id: asStr(obj._id ?? obj.id, `${asStr(obj.governorate)}:${asStr(obj.city)}:${idx}`),
    governorate: asStr(obj.governorate),
    city: asStr(obj.city),
    baseDeliveryFee: asNum(obj.deliveryFee ?? obj.baseDeliveryFee, 25),
    freeDeliveryThreshold: 500,
    estimatedMinutes: 35,
    isActive: obj.isActive !== false,
  };
}

export function mapPlatformSettings(raw: unknown): PlatformSettings {
  const obj = asObj(raw) ?? {};
  return {
    platformName: asStr(obj.platformName, "Pharmez"),
    supportEmail: "support@pharmez.eg",
    supportPhone: "+20 19885",
    defaultCurrency: (asStr(obj.defaultCurrency, "EGP") as PlatformSettings["defaultCurrency"]) || "EGP",
    defaultDeliveryFee: asNum(obj.defaultDeliveryFee, 25),
    freeDeliveryThreshold: 500,
    codGlobalEnabled: obj.codGlobalEnabled !== false,
    prescriptionReviewSlaMinutes: asNum(obj.reservationTimeoutMinutes, 30),
    commissionPercentage: 8.5,
  };
}

export function mapAuditLog(raw: unknown): AuditLogEntry {
  const obj = asObj(raw) ?? {};
  return {
    id: extractId(obj),
    actorName: asStr(obj.actorRole, "System"),
    actorRole: mapBackendRole(obj.actorRole),
    action: asStr(obj.action),
    entityType: asStr(obj.resource),
    entityId: asStr(obj.resourceId, "-"),
    summary: JSON.stringify(obj.metadata ?? {}),
    ipAddress: asStr(obj.ipAddress, "127.0.0.1"),
    createdAt: asStr(obj.createdAt, new Date().toISOString()),
  };
}
