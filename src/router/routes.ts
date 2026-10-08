/**
 * ==============================================================================
 * BẢN ĐỒ ĐỊNH TUYẾN TOÀN HỆ THỐNG — CUSTOMCAKEAI (C1SE.81)
 * ==============================================================================
 * Cấu trúc ánh xạ 100% tương đương mảng routes của Vue Router.
 * Định nghĩa đầy đủ 47 màn hình chuẩn theo 5 Canonical Actors:
 * Customer (Khách hàng), Sales Staff (NV-BH), Kitchen Staff (NV-BEP),
 * Decorator (NV-DECOR), Administrator (Admin).
 */

import { UserRole } from "@/types/staff";

export interface AppRouteMeta {
  title: string;
  actor: "CUSTOMER" | "SALES" | "KITCHEN" | "DECORATOR" | "ADMIN" | "PUBLIC";
  requiresAuth?: boolean;
  requiredRole?: UserRole | UserRole[];
  icon?: string;
  gdCode: string;
  description?: string;
}

export interface AppRouteRecord {
  path: string;
  name: string;
  meta: AppRouteMeta;
}

export const routes: AppRouteRecord[] = [
  // ============================================================================
  // 1. ACTOR: CUSTOMER (KHÁCH HÀNG) — GD-00 ĐẾN GD-23
  // ============================================================================
  {
    path: "/",
    name: "ClientSplash",
    meta: {
      title: "Welcome to CustomCakeAI",
      actor: "PUBLIC",
      gdCode: "GD-00",
      description: "Bakery Welcome Splash & Clock Loading",
    },
  },
  {
    path: "/login",
    name: "ClientSignIn",
    meta: {
      title: "Sign In",
      actor: "PUBLIC",
      gdCode: "GD-01",
      description: "User Sign In with Email or Phone",
    },
  },
  {
    path: "/register",
    name: "ClientRegister",
    meta: {
      title: "Create Account",
      actor: "PUBLIC",
      gdCode: "GD-02",
      description: "Customer Registration Form",
    },
  },
  {
    path: "/home",
    name: "ClientHome",
    meta: {
      title: "Sweet Bakery Storefront",
      actor: "CUSTOMER",
      gdCode: "GD-03",
      description: "Storefront Homepage with 3-State Birthday Cake Carousel",
    },
  },
  {
    path: "/verify-email",
    name: "ClientVerifyEmail",
    meta: {
      title: "Email Activation",
      actor: "PUBLIC",
      gdCode: "GD-04",
      description: "Email Activation & Token Notice",
    },
  },
  {
    path: "/forgot-password",
    name: "ClientForgotPassword",
    meta: {
      title: "Password Recovery",
      actor: "PUBLIC",
      gdCode: "GD-05",
      description: "Password Reset Request",
    },
  },
  {
    path: "/reset-password",
    name: "ClientResetPassword",
    meta: {
      title: "Set New Password",
      actor: "PUBLIC",
      gdCode: "GD-06",
      description: "Set New Password via Verification Token",
    },
  },
  {
    path: "/error",
    name: "ClientSystemNotice",
    meta: {
      title: "System Notice",
      actor: "PUBLIC",
      gdCode: "GD-07",
      description: "System Notice & Access Error (404 / 403 / Session Timeout)",
    },
  },
  {
    path: "/menu",
    name: "ClientCakeMenu",
    meta: {
      title: "Artisanal Cake Menu",
      actor: "CUSTOMER",
      gdCode: "GD-08",
      description: "Cake Catalog with Multi-facet Filter Drawer",
    },
  },
  {
    path: "/menu/:id",
    name: "ClientCakeDetail",
    meta: {
      title: "Cake Detail & Direct Order",
      actor: "CUSTOMER",
      gdCode: "GD-09",
      description: "Cake Detail Specification & Direct Add to Cart",
    },
  },
  {
    path: "/studio",
    name: "ClientBespokeStudio",
    meta: {
      title: "2D Cake Studio",
      actor: "CUSTOMER",
      gdCode: "GD-10-14",
      description: "Voice/Text Prompt, 2D AI Concepts & Konva 60 FPS Canvas Studio",
    },
  },
  {
    path: "/studio/recommendations",
    name: "ClientRecommendations",
    meta: {
      title: "Similar Cakes From Menu",
      actor: "CUSTOMER",
      gdCode: "GD-15",
      description: "CLIP AI Multi-Modal Vector Recommendation from Catalog",
    },
  },
  {
    path: "/studio/saved",
    name: "ClientSavedBlueprints",
    meta: {
      title: "Saved Cake Blueprints",
      actor: "CUSTOMER",
      requiresAuth: true,
      requiredRole: "CUSTOMER",
      gdCode: "GD-17",
      description: "Customer Saved Cake Blueprints & Reopen Drafts",
    },
  },
  {
    path: "/cart",
    name: "ClientCart",
    meta: {
      title: "Shopping Cart",
      actor: "CUSTOMER",
      gdCode: "GD-16",
      description: "Check Size & Transparent Price Breakdown with Real-Time VAT Ledger",
    },
  },
  {
    path: "/checkout",
    name: "ClientCheckout",
    meta: {
      title: "Order Checkout & VietQR",
      actor: "CUSTOMER",
      gdCode: "GD-18-19",
      description: "Delivery Details, Km Shipping Fee & Dynamic VietQR Payment",
    },
  },
  {
    path: "/checkout/success",
    name: "ClientPaymentSuccess",
    meta: {
      title: "Order Payment Success",
      actor: "CUSTOMER",
      gdCode: "GD-19-1",
      description: "Electronic Invoice Modal & SePay Webhook Auto-Confirmation",
    },
  },
  {
    path: "/track",
    name: "ClientGuestTracking",
    meta: {
      title: "Order Lookup",
      actor: "CUSTOMER",
      gdCode: "GD-21",
      description: "Guest Order Lookup by Direct Order Code Tracking",
    },
  },
  {
    path: "/track/:code",
    name: "ClientOrderTimeline",
    meta: {
      title: "Live Order Tracking",
      actor: "CUSTOMER",
      gdCode: "GD-20",
      description: "Order Progress Timeline with 9 Real-Time Stages via SSE",
    },
  },
  {
    path: "/orders",
    name: "ClientMyOrders",
    meta: {
      title: "My Orders",
      actor: "CUSTOMER",
      requiresAuth: true,
      requiredRole: "CUSTOMER",
      gdCode: "GD-22",
      description: "Customer Order History & 1-Click Reorder",
    },
  },
  {
    path: "/profile",
    name: "ClientProfile",
    meta: {
      title: "Customer Profile",
      actor: "CUSTOMER",
      requiresAuth: true,
      requiredRole: "CUSTOMER",
      gdCode: "GD-23",
      description: "Personal Account Profile, Contact Information & Fixed Delivery Address",
    },
  },

  // ============================================================================
  // 2. ACTOR: SALES STAFF (NV-BH) — GD-24 ĐẾN GD-32
  // ============================================================================
  {
    path: "/sales/login",
    name: "SalesLogin",
    meta: {
      title: "Sales Portal Sign In",
      actor: "PUBLIC",
      gdCode: "GD-24-AUTH",
      description: "Sales Staff Workstation Authentication",
    },
  },
  {
    path: "/sales/dashboard",
    name: "SalesDashboard",
    meta: {
      title: "Sales Workstation Overview",
      actor: "SALES",
      requiresAuth: true,
      requiredRole: ["SALES_STAFF", "ADMIN"],
      gdCode: "GD-24",
      description: "Sales Portal Operations Dashboard & Order Metrics",
    },
  },
  {
    path: "/sales/approvals",
    name: "SalesApprovals",
    meta: {
      title: "Custom Order Approvals",
      actor: "SALES",
      requiresAuth: true,
      requiredRole: ["SALES_STAFF", "ADMIN"],
      gdCode: "GD-25",
      description: "Custom Bespoke Order Approval Queue & Feasibility Review",
    },
  },
  {
    path: "/sales/feasibility/:id",
    name: "SalesFeasibility",
    meta: {
      title: "Feasibility Review",
      actor: "SALES",
      requiresAuth: true,
      requiredRole: ["SALES_STAFF", "ADMIN"],
      gdCode: "GD-26",
      description: "2D Cake Feasibility Check & Manual Production Handoff",
    },
  },
  {
    path: "/sales/counter-pos",
    name: "SalesCounterCheckout",
    meta: {
      title: "Counter Cashier Checkout",
      actor: "SALES",
      requiresAuth: true,
      requiredRole: ["SALES_STAFF", "ADMIN"],
      gdCode: "GD-27",
      description: "Walk-in Counter Web Checkout (Cash & Dynamic VietQR)",
    },
  },
  {
    path: "/sales/handoff",
    name: "SalesOrderHandoff",
    meta: {
      title: "Handoff & COD Collection",
      actor: "SALES",
      requiresAuth: true,
      requiredRole: ["SALES_STAFF", "ADMIN"],
      gdCode: "GD-28",
      description: "Shipper Handoff Dispatch & Cash Collection Verification",
    },
  },
  {
    path: "/sales/slip/:id",
    name: "SalesDeliverySlip",
    meta: {
      title: "Printable Delivery Slip",
      actor: "SALES",
      requiresAuth: true,
      requiredRole: ["SALES_STAFF", "ADMIN"],
      gdCode: "GD-29",
      description: "Printable A5 Box Delivery Slip with Order & Recipient Details",
    },
  },
  {
    path: "/sales/customers",
    name: "SalesCustomers",
    meta: {
      title: "Customer Directory & CRM",
      actor: "SALES",
      requiresAuth: true,
      requiredRole: ["SALES_STAFF", "ADMIN"],
      gdCode: "GD-30",
      description: "Bakery Customer List & Order History CRM",
    },
  },
  {
    path: "/sales/catalog",
    name: "SalesManageCatalog",
    meta: {
      title: "Manage Catalog Cakes",
      actor: "SALES",
      requiresAuth: true,
      requiredRole: ["SALES_STAFF", "ADMIN"],
      gdCode: "GD-31-32",
      description: "Add/Edit Ready-made Cakes & Image Upload",
    },
  },

  // ============================================================================
  // 3. ACTOR: KITCHEN STAFF (NV-BEP) — GD-33 & GD-34
  // ============================================================================
  {
    path: "/kitchen/login",
    name: "KitchenLogin",
    meta: {
      title: "Kitchen Station Sign In",
      actor: "PUBLIC",
      gdCode: "GD-33-AUTH",
      description: "Kitchen Staff Workstation Authentication",
    },
  },
  {
    path: "/kitchen/board",
    name: "KitchenBoard",
    meta: {
      title: "Kitchen Task Board",
      actor: "KITCHEN",
      requiresAuth: true,
      requiredRole: ["KITCHEN_STAFF", "ADMIN"],
      gdCode: "GD-33",
      description: "3-Column Touch Kanban (Fluid 100%, Strictly Zero Oven Batching)",
    },
  },
  {
    path: "/kitchen/sponge/:id",
    name: "KitchenSpongeDetail",
    meta: {
      title: "Sponge Cake Recipe Specs",
      actor: "KITCHEN",
      requiresAuth: true,
      requiredRole: ["KITCHEN_STAFF", "ADMIN"],
      gdCode: "GD-34",
      description: "Sponge Baking Task Detail, Oven Deck Temp & Timer Controls",
    },
  },

  // ============================================================================
  // 4. ACTOR: DECORATOR (NV-DECOR) — GD-35 ĐẾN GD-37
  // ============================================================================
  {
    path: "/decorator/login",
    name: "DecoratorLogin",
    meta: {
      title: "Decorator Station Sign In",
      actor: "PUBLIC",
      gdCode: "GD-35-AUTH",
      description: "Decorator Station Authentication",
    },
  },
  {
    path: "/decorator/board",
    name: "DecoratorBoard",
    meta: {
      title: "Decor Board",
      actor: "DECORATOR",
      requiresAuth: true,
      requiredRole: ["DECORATOR", "ADMIN"],
      gdCode: "GD-35",
      description: "3-Column Touch Kanban for Cake Decoration & Finishing",
    },
  },
  {
    path: "/decorator/detail/:id",
    name: "DecoratorDetail",
    meta: {
      title: "Decoration Specifications",
      actor: "DECORATOR",
      requiresAuth: true,
      requiredRole: ["DECORATOR", "ADMIN"],
      gdCode: "GD-36",
      description: "Cake Decoration Blueprint, Approved 2D AI Spec & Toppings Checklist",
    },
  },
  {
    path: "/decorator/qa-photo/:id",
    name: "DecoratorQAPhoto",
    meta: {
      title: "Upload QA Evidence Photos",
      actor: "DECORATOR",
      requiresAuth: true,
      requiredRole: ["DECORATOR", "ADMIN"],
      gdCode: "GD-37",
      description: "Upload 2 Mandatory QA Photos (Finished Cake & Gift Box)",
    },
  },

  // ============================================================================
  // 5. ACTOR: ADMINISTRATOR (ADMIN / CHỦ TIỆM) — GD-38 ĐẾN GD-45
  // ============================================================================
  {
    path: "/admin/login",
    name: "AdminLogin",
    meta: {
      title: "Admin Executive Sign In",
      actor: "PUBLIC",
      gdCode: "GD-38-AUTH",
      description: "Bakery Management Portal Authentication",
    },
  },
  {
    path: "/admin/dashboard",
    name: "AdminDashboard",
    meta: {
      title: "Executive Dashboard",
      actor: "ADMIN",
      requiresAuth: true,
      requiredRole: "ADMIN",
      gdCode: "GD-38",
      description: "Bakery Manager Executive KPI Dashboard & Real-Time Pulse",
    },
  },
  {
    path: "/admin/staff",
    name: "AdminStaff",
    meta: {
      title: "Staff Accounts & RBAC",
      actor: "ADMIN",
      requiresAuth: true,
      requiredRole: "ADMIN",
      gdCode: "GD-39",
      description: "Manage Staff Accounts & 3 Internal Station Roles",
    },
  },
  {
    path: "/admin/pricing",
    name: "AdminPricing",
    meta: {
      title: "Dynamic Cake Pricing",
      actor: "ADMIN",
      requiresAuth: true,
      requiredRole: "ADMIN",
      gdCode: "GD-40",
      description: "Tier & Add-on Pricing Matrix with Live Customer Simulator",
    },
  },
  {
    path: "/admin/vouchers",
    name: "AdminVouchers",
    meta: {
      title: "Discounts & Vouchers",
      actor: "ADMIN",
      requiresAuth: true,
      requiredRole: "ADMIN",
      gdCode: "GD-41",
      description: "Promotion Vouchers (% Off Cake Subtotal & Special Campaign Codes)",
    },
  },
  {
    path: "/admin/capacity",
    name: "AdminCapacity",
    meta: {
      title: "Daily Capacity Limits",
      actor: "ADMIN",
      requiresAuth: true,
      requiredRole: "ADMIN",
      gdCode: "GD-42",
      description: "Daily Production Slot Cap & Emergency Storefront Pause",
    },
  },
  {
    path: "/admin/revenue",
    name: "AdminRevenue",
    meta: {
      title: "Financial Revenue Reports",
      actor: "ADMIN",
      requiresAuth: true,
      requiredRole: "ADMIN",
      gdCode: "GD-43",
      description: "Bakery Revenue Reports with Itemized VAT and Delivery Breakdown",
    },
  },
  {
    path: "/admin/settlement",
    name: "AdminSettlement",
    meta: {
      title: "Cash Drawer Balancing",
      actor: "ADMIN",
      requiresAuth: true,
      requiredRole: "ADMIN",
      gdCode: "GD-44",
      description: "Daily Cash Drawer Reconciliation & Bank Remittance",
    },
  },
  {
    path: "/admin/audit",
    name: "AdminAudit",
    meta: {
      title: "Activity & Audit Log",
      actor: "ADMIN",
      requiresAuth: true,
      requiredRole: "ADMIN",
      gdCode: "GD-45",
      description: "Tamper-proof Immutable System Activity Audit Trail",
    },
  },
];

/**
 * Convenient dictionary mapping for string literal route access.
 */
export const ROUTES = {
  CLIENT: {
    SPLASH: "/",
    HOME: "/home",
    LOGIN: "/login",
    REGISTER: "/register",
    FORGOT_PASSWORD: "/forgot-password",
    RESET_PASSWORD: "/reset-password",
    VERIFY_EMAIL: "/verify-email",
    ERROR: "/error",
    MENU: "/menu",
    CAKE_DETAIL: (id: string | number = ":id") => `/menu/${id}`,
    STUDIO: "/studio",
    STUDIO_RECOMMENDATIONS: "/studio/recommendations",
    STUDIO_SAVED: "/studio/saved",
    CART: "/cart",
    CHECKOUT: "/checkout",
    PAYMENT_SUCCESS: "/checkout/success",
    TRACK: "/track",
    TRACK_CODE: (code: string = ":code") => `/track/${code}`,
    ORDERS: "/orders",
    PROFILE: "/profile",
  },
  SALES: {
    LOGIN: "/sales/login",
    DASHBOARD: "/sales/dashboard",
    APPROVALS: "/sales/approvals",
    FEASIBILITY: (id: string | number = ":id") => `/sales/feasibility/${id}`,
    COUNTER_POS: "/sales/counter-pos",
    HANDOFF: "/sales/handoff",
    SLIP: (id: string | number = ":id") => `/sales/slip/${id}`,
    CUSTOMERS: "/sales/customers",
    CATALOG: "/sales/catalog",
  },
  KITCHEN: {
    LOGIN: "/kitchen/login",
    BOARD: "/kitchen/board",
    SPONGE_DETAIL: (id: string | number = ":id") => `/kitchen/sponge/${id}`,
  },
  DECORATOR: {
    LOGIN: "/decorator/login",
    BOARD: "/decorator/board",
    DETAIL: (id: string | number = ":id") => `/decorator/detail/${id}`,
    QA_PHOTO: (id: string | number = ":id") => `/decorator/qa-photo/${id}`,
  },
  ADMIN: {
    LOGIN: "/admin/login",
    DASHBOARD: "/admin/dashboard",
    STAFF: "/admin/staff",
    PRICING: "/admin/pricing",
    VOUCHERS: "/admin/vouchers",
    CAPACITY: "/admin/capacity",
    REVENUE: "/admin/revenue",
    SETTLEMENT: "/admin/settlement",
    AUDIT: "/admin/audit",
  },
} as const;

export default routes;
