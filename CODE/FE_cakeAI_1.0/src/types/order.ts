import { CakeCustomizationSpec, CakeDesignBlueprint, CakeItem } from "./cake";

export type OrderStatus =
  | "DRAFT"
  | "PENDING_PAYMENT"
  | "PAID_PENDING_APPROVAL"
  | "APPROVED_IN_PRODUCTION"
  | "APPROVED"
  | "BAKING_SPONGE"
  | "BAKING"
  | "SPONGE_READY_FOR_DECOR"
  | "SPONGE_READY"
  | "DECORATING"
  | "QA_PHOTOS_SUBMITTED"
  | "QA_VERIFIED"
  | "PACKAGED_READY_FOR_HANDOFF"
  | "OUT_FOR_DELIVERY"
  | "READY_FOR_PICKUP"
  | "COMPLETED"
  | "CANCELLED"
  | "REJECTED_FEASIBILITY";

export type PaymentMethod = "VIETQR" | "VIETQR_SEPAY" | "CASH_COUNTER" | "COD" | "COD_DELIVERY";
export type PaymentStatus = "UNPAID" | "PAID" | "PAID_FULL" | "DEPOSIT_50" | "REFUNDED";
export type FulfillmentType = "HOME_DELIVERY" | "SELF_PICKUP";

export interface QAPhotoRecord {
  topViewImageUrl: string;
  sideViewImageUrl: string;
  capturedByStaffId: string;
  capturedAt: string;
  isApproved: boolean;
}

export interface CustomCakeOrder {
  id: string;
  orderCode: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  blueprint: CakeDesignBlueprint;
  cakeBasePrice: number;
  accessoriesTotalPrice: number;
  customDesignFee: number;
  deliveryFee: number;
  voucherDiscount: number;
  cakeTotalAmount: number;
  grandTotalToPay: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  sepayTransactionId?: string;
  paidAt?: string;
  status: OrderStatus;
  salesStaffApprovedBy?: string;
  salesApprovedAt?: string;
  kitchenStaffAssigned?: string;
  bakingCompletedAt?: string;
  decoratorStaffAssigned?: string;
  qaPhotos?: QAPhotoRecord;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  cakeId?: string;
  category?: string;
  cakeName: string;
  cakeImage: string;
  price: number;
  quantity: number;
  customization?: CakeCustomizationSpec;
  fulfillmentType?: string;
  isCustomCake?: boolean;
}

export interface Order {
  id: string;
  orderCode: string; // e.g. #CC-2609-881
  createdAt: string;
  dueTime: string; // e.g. Today • 14:30
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: "PAID" | "UNPAID" | "REFUNDED";
  status: OrderStatus;
  
  // Financial Accounting Invariants
  cakeRevenue: number;       // Bakery operating revenue
  shippingFee: number;       // Inner-city chilled delivery fee
  discountAmount: number;    // Promotional voucher discount on cake
  totalAmount: number;       // Gross amount received = cakeRevenue + shippingFee - discountAmount
  
  // Production Station Notes & Artifacts
  feasibilityScore?: number;
  assignedBakerId?: string;
  assignedDecoratorId?: string;
  qaPhotos?: [string, string]; // Mandatory 2 QA verification photos
}
