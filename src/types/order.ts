import { CakeCustomizationSpec, CakeItem } from "./cake";

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PAID_PENDING_APPROVAL"
  | "APPROVED"
  | "BAKING"
  | "SPONGE_READY"
  | "DECORATING"
  | "QA_VERIFIED"
  | "OUT_FOR_DELIVERY"
  | "READY_FOR_PICKUP"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentMethod = "VIETQR" | "CASH_COUNTER" | "COD";
export type FulfillmentType = "HOME_DELIVERY" | "SELF_PICKUP";

export interface OrderItem {
  id: string;
  cakeId?: string;
  category?: string; // e.g. "Snacks & Beverages", "Birthday Cakes", "Wedding Cakes", "Anniversary Cakes"
  cakeName: string;
  cakeImage: string;
  price: number;
  quantity: number;
  customization?: CakeCustomizationSpec;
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
  
  // Financial Invariants
  cakeRevenue: number;       // Taxable bakery operating revenue
  shippingFee: number;       // Inner-city chilled delivery fee
  discountAmount: number;    // Applied discount amount
  totalAmount: number;       // Gross order amount = cakeRevenue + shippingFee - discountAmount
  
  // Production Station Notes & Artifacts
  feasibilityScore?: number;
  assignedBakerId?: string;
  assignedDecoratorId?: string;
  qaPhotos?: [string, string]; // Mandatory 2 QA verification photos
}
