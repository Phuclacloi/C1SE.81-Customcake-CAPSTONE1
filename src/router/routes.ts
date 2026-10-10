/**
 * ==============================================================================
 * CUSTOMCAKEAI - CENTRALIZED ROUTE REGISTRY & MAP (100% SIMPLE ENGLISH)
 * ==============================================================================
 * Bản đồ định tuyến tập trung toàn bộ dự án cho 5 Actors (tương tự router/index.js trong Vue).
 * Các thành viên trong nhóm nhìn vào file này là biết chính xác URL, màn hình và quyền truy cập!
 */

export interface AppRoute {
  path: string;
  name: string;
  screenId: string;
  actor: "CUSTOMER" | "SALES" | "KITCHEN" | "DECORATOR" | "ADMIN";
  component: () => Promise<any>;
  componentPath: string;
  layout: "ClientLayout" | "SalesLayout" | "KitchenLayout" | "DecoratorLayout" | "AdminLayout" | "None";
  requiresAuth?: boolean;
  requiredRole?: "CUSTOMER" | "SALES_STAFF" | "KITCHEN_STAFF" | "DECORATOR" | "ADMIN";
  description: string;
}

export const APP_ROUTES: AppRoute[] = [
  // ============================================================================
  // 1. ACTOR: CUSTOMER / CLIENT (Thạch Hoài Trang phụ trách)
  // ============================================================================
  {
    path: "/",
    name: "Intro Splash",
    screenId: "GD-00",
    actor: "CUSTOMER",
    component: () => import("../components/Client/Intro/index"),
    componentPath: "../components/Client/Intro/index.tsx",
    layout: "None",
    description: "Welcome splash screen with clock loading animation",
  },
  {
    path: "/home",
    name: "Bakery Homepage",
    screenId: "GD-03",
    actor: "CUSTOMER",
    component: () => import("../components/Client/Home/index"),
    componentPath: "../components/Client/Home/index.tsx",
    layout: "ClientLayout",
    description: "Sweet bakery showcase, hero banners, 3-step bespoke guide",
  },
  {
    path: "/menu",
    name: "Cake Catalog Menu",
    screenId: "GD-08",
    actor: "CUSTOMER",
    component: () => import("../components/Client/Menu/index"),
    componentPath: "../components/Client/Menu/index.tsx",
    layout: "ClientLayout",
    description: "Ready-made cake catalog with category filters",
  },
  {
    path: "/menu/:id",
    name: "Cake Detail",
    screenId: "GD-09",
    actor: "CUSTOMER",
    component: () => import("../components/Client/Menu/Detail/index"),
    componentPath: "../components/Client/Menu/Detail/index.tsx",
    layout: "ClientLayout",
    description: "Detailed view of signature cake, flavor selection and direct order",
  },
  {
    path: "/studio",
    name: "2D AI Cake Studio",
    screenId: "GD-14",
    actor: "CUSTOMER",
    component: () => import("../components/Client/Studio/index"),
    componentPath: "../components/Client/Studio/index.tsx",
    layout: "ClientLayout",
    description: "Voice/text prompt input, 2D concept generation and Konva.js canvas",
  },
  {
    path: "/studio/recommendations",
    name: "CLIP Similar Cakes",
    screenId: "GD-15",
    actor: "CUSTOMER",
    component: () => import("../components/Client/Studio/Recommendations/index"),
    componentPath: "../components/Client/Studio/Recommendations/index.tsx",
    layout: "ClientLayout",
    description: "Top-5 semantically similar cakes from bakery catalog",
  },
  {
    path: "/cart",
    name: "Shopping Cart",
    screenId: "GD-16",
    actor: "CUSTOMER",
    component: () => import("../components/Client/Cart/index"),
    componentPath: "../components/Client/Cart/index.tsx",
    layout: "ClientLayout",
    description: "Cart review with transparent price breakdown",
  },
  {
    path: "/checkout",
    name: "Order Checkout & Payment",
    screenId: "GD-17",
    actor: "CUSTOMER",
    component: () => import("../components/Client/Checkout/index"),
    componentPath: "../components/Client/Checkout/index.tsx",
    layout: "ClientLayout",
    description: "Delivery details, VietQR SePay payment & electronic invoice",
  },
  {
    path: "/track",
    name: "Order Tracking",
    screenId: "GD-20",
    actor: "CUSTOMER",
    component: () => import("../components/Client/Track/index"),
    componentPath: "../components/Client/Track/index.tsx",
    layout: "ClientLayout",
    description: "Real-time 9-stage production timeline and courier tracking",
  },
  {
    path: "/track/:code",
    name: "Order Tracking Detail",
    screenId: "GD-20",
    actor: "CUSTOMER",
    component: () => import("../components/Client/Track/index"),
    componentPath: "../components/Client/Track/index.tsx",
    layout: "ClientLayout",
    description: "Direct lookup order by order reference code",
  },
  {
    path: "/orders",
    name: "My Order History",
    screenId: "GD-22",
    actor: "CUSTOMER",
    component: () => import("../components/Client/Orders/index"),
    componentPath: "../components/Client/Orders/index.tsx",
    layout: "ClientLayout",
    requiresAuth: true,
    requiredRole: "CUSTOMER",
    description: "Customer personal order history & 1-click reorder",
  },
  {
    path: "/profile",
    name: "Customer Profile",
    screenId: "GD-23",
    actor: "CUSTOMER",
    component: () => import("../components/Client/Profile/index"),
    componentPath: "../components/Client/Profile/index.tsx",
    layout: "ClientLayout",
    requiresAuth: true,
    requiredRole: "CUSTOMER",
    description: "Personal saved addresses and account security",
  },
  {
    path: "/login",
    name: "Customer Sign In",
    screenId: "GD-01",
    actor: "CUSTOMER",
    component: () => import("../components/Client/Auth/Login/index"),
    componentPath: "../components/Client/Auth/Login/index.tsx",
    layout: "None",
    description: "Email/password and Google OAuth customer login",
  },
  {
    path: "/register",
    name: "Customer Registration",
    screenId: "GD-02",
    actor: "CUSTOMER",
    component: () => import("../components/Client/Auth/Register/index"),
    componentPath: "../components/Client/Auth/Register/index.tsx",
    layout: "None",
    description: "Customer account creation with password confirmation",
  },

  // ============================================================================
  // 2. ACTOR: SALES STAFF / NV-BH (Tạ Quốc Thông phụ trách)
  // ============================================================================
  {
    path: "/sales/dashboard",
    name: "Sales Station Overview",
    screenId: "GD-24",
    actor: "SALES",
    component: () => import("../components/Sales/Dashboard/index"),
    componentPath: "../components/Sales/Dashboard/index.tsx",
    layout: "SalesLayout",
    requiresAuth: true,
    requiredRole: "SALES_STAFF",
    description: "Sales portal overview, real-time metrics, active orders feed",
  },
  {
    path: "/sales/approvals",
    name: "Custom Order Approval Queue",
    screenId: "GD-25",
    actor: "SALES",
    component: () => import("../components/Sales/Approvals/index"),
    componentPath: "../components/Sales/Approvals/index.tsx",
    layout: "SalesLayout",
    requiresAuth: true,
    requiredRole: "SALES_STAFF",
    description: "Queue of paid custom cake orders awaiting manual feasibility check",
  },
  {
    path: "/sales/feasibility/:id",
    name: "Feasibility Review & Dispatch",
    screenId: "GD-26",
    actor: "SALES",
    component: () => import("../components/Sales/Feasibility/index"),
    componentPath: "../components/Sales/Feasibility/index.tsx",
    layout: "SalesLayout",
    requiresAuth: true,
    requiredRole: "SALES_STAFF",
    description: "Inspect customer 2D blueprint, verify structure, approve into kitchen",
  },
  {
    path: "/sales/counter-pos",
    name: "Counter Web Checkout",
    screenId: "GD-27",
    actor: "SALES",
    component: () => import("../components/Sales/CounterCheckout/index"),
    componentPath: "../components/Sales/CounterCheckout/index.tsx",
    layout: "SalesLayout",
    requiresAuth: true,
    requiredRole: "SALES_STAFF",
    description: "Walk-in cashier web checkout (VietQR & Cash, no hardware POS)",
  },
  {
    path: "/sales/remittance",
    name: "Carrier Remittance & COD",
    screenId: "GD-28",
    actor: "SALES",
    component: () => import("../components/Sales/Remittance/index"),
    componentPath: "../components/Sales/Remittance/index.tsx",
    layout: "SalesLayout",
    requiresAuth: true,
    requiredRole: "SALES_STAFF",
    description: "Delivery handoff and driver COD remittance collection",
  },
  {
    path: "/sales/customers",
    name: "Bakery CRM Customers",
    screenId: "GD-30",
    actor: "SALES",
    component: () => import("../components/Sales/Customers/index"),
    componentPath: "../components/Sales/Customers/index.tsx",
    layout: "SalesLayout",
    requiresAuth: true,
    requiredRole: "SALES_STAFF",
    description: "Customer search and past celebration cake history",
  },
  {
    path: "/sales/catalog",
    name: "Manage Cake Catalog",
    screenId: "GD-31",
    actor: "SALES",
    component: () => import("../components/Sales/Catalog/index"),
    componentPath: "../components/Sales/Catalog/index.tsx",
    layout: "SalesLayout",
    requiresAuth: true,
    requiredRole: "SALES_STAFF",
    description: "In-stock catalog management & inventory status toggle",
  },

  // ============================================================================
  // 3. ACTOR: KITCHEN STAFF / NV-BEP (Trần Văn Phúc Duy phụ trách)
  // ============================================================================
  {
    path: "/kitchen/board",
    name: "Kitchen Task Board",
    screenId: "GD-33",
    actor: "KITCHEN",
    component: () => import("../components/Kitchen/Board/index"),
    componentPath: "../components/Kitchen/Board/index.tsx",
    layout: "KitchenLayout",
    requiresAuth: true,
    requiredRole: "KITCHEN_STAFF",
    description: "3-column touch Kanban for sponge baking (Fluid 100%, zero shifts)",
  },
  {
    path: "/kitchen/sponge/:id",
    name: "Sponge Recipe & Specs",
    screenId: "GD-34",
    actor: "KITCHEN",
    component: () => import("../components/Kitchen/SpongeDetail/index"),
    componentPath: "../components/Kitchen/SpongeDetail/index.tsx",
    layout: "KitchenLayout",
    requiresAuth: true,
    requiredRole: "KITCHEN_STAFF",
    description: "Cake sponge sizing, flavor recipe formula, customer notes & photo",
  },

  // ============================================================================
  // 4. ACTOR: DECORATOR / NV-DECOR (Từ Hoàng Phi Long phụ trách)
  // ============================================================================
  {
    path: "/decorator/board",
    name: "Decor Board",
    screenId: "GD-35",
    actor: "DECORATOR",
    component: () => import("../components/Decorator/Board/index"),
    componentPath: "../components/Decorator/Board/index.tsx",
    layout: "DecoratorLayout",
    requiresAuth: true,
    requiredRole: "DECORATOR",
    description: "3-column practical decor Kanban workbench (Fluid 100%, high contrast)",
  },
  {
    path: "/decorator/detail/:id",
    name: "Decor Detail & Toppings",
    screenId: "GD-36",
    actor: "DECORATOR",
    component: () => import("../components/Decorator/Detail/index"),
    componentPath: "../components/Decorator/Detail/index.tsx",
    layout: "DecoratorLayout",
    requiresAuth: true,
    requiredRole: "DECORATOR",
    description: "Examine customer 2D blueprint, exact lettering & accessories checklist",
  },
  {
    path: "/decorator/qa-photo/:id",
    name: "Upload 2 QA Photos",
    screenId: "GD-37",
    actor: "DECORATOR",
    component: () => import("../components/Decorator/QAPhoto/index"),
    componentPath: "../components/Decorator/QAPhoto/index.tsx",
    layout: "DecoratorLayout",
    requiresAuth: true,
    requiredRole: "DECORATOR",
    description: "Mandatory 2 QA verification photos of finished cake and luxury box",
  },

  // ============================================================================
  // 5. ACTOR: ADMINISTRATOR / CH (Nguyễn Hữu Phúc phụ trách)
  // ============================================================================
  {
    path: "/admin/dashboard",
    name: "Executive Atelier Dashboard",
    screenId: "GD-38",
    actor: "ADMIN",
    component: () => import("../components/Admin/Dashboard/index"),
    componentPath: "../components/Admin/Dashboard/index.tsx",
    layout: "AdminLayout",
    requiresAuth: true,
    requiredRole: "ADMIN",
    description: "Executive bakery management console and real-time revenue stats",
  },
  {
    path: "/admin/staff",
    name: "Staff Accounts Management",
    screenId: "GD-39",
    actor: "ADMIN",
    component: () => import("../components/Admin/Staff/index"),
    componentPath: "../components/Admin/Staff/index.tsx",
    layout: "AdminLayout",
    requiresAuth: true,
    requiredRole: "ADMIN",
    description: "RBAC account manager for 4 internal roles (Sales, Baker, Decor, Admin)",
  },
  {
    path: "/admin/pricing",
    name: "Dynamic Pricing Matrix",
    screenId: "GD-40",
    actor: "ADMIN",
    component: () => import("../components/Admin/Pricing/index"),
    componentPath: "../components/Admin/Pricing/index.tsx",
    layout: "AdminLayout",
    requiresAuth: true,
    requiredRole: "ADMIN",
    description: "CRUD cake diameters, tier structuring fees, accessories & Live Simulator",
  },
  {
    path: "/admin/vouchers",
    name: "Promotion Vouchers",
    screenId: "GD-41",
    actor: "ADMIN",
    component: () => import("../components/Admin/Vouchers/index"),
    componentPath: "../components/Admin/Vouchers/index.tsx",
    layout: "AdminLayout",
    requiresAuth: true,
    requiredRole: "ADMIN",
    description: "Flexible percentage discount coupons with Max Redemptions limits",
  },
  {
    path: "/admin/capacity",
    name: "Baking Capacity Capping",
    screenId: "GD-42",
    actor: "ADMIN",
    component: () => import("../components/Admin/Capacity/index"),
    componentPath: "../components/Admin/Capacity/index.tsx",
    layout: "AdminLayout",
    requiresAuth: true,
    requiredRole: "ADMIN",
    description: "Daily production slot capacity & emergency store order pause",
  },
  {
    path: "/admin/revenue",
    name: "Bakery Revenue Reports",
    screenId: "GD-43",
    actor: "ADMIN",
    component: () => import("../components/Admin/Revenue/index"),
    componentPath: "../components/Admin/Revenue/index.tsx",
    layout: "AdminLayout",
    requiresAuth: true,
    requiredRole: "ADMIN",
    description: "Atelier revenue analytics, cake margin breakdown and daily turnover",
  },
  {
    path: "/admin/settlement",
    name: "Payment Settlement & Drawer",
    screenId: "GD-44",
    actor: "ADMIN",
    component: () => import("../components/Admin/Settlement/index"),
    componentPath: "../components/Admin/Settlement/index.tsx",
    layout: "AdminLayout",
    requiresAuth: true,
    requiredRole: "ADMIN",
    description: "Cash drawer balancing & bank VietQR reconciliation ledger",
  },
  {
    path: "/admin/audit",
    name: "Audit Trail & Activity Log",
    screenId: "GD-45",
    actor: "ADMIN",
    component: () => import("../components/Admin/Audit/index"),
    componentPath: "../components/Admin/Audit/index.tsx",
    layout: "AdminLayout",
    requiresAuth: true,
    requiredRole: "ADMIN",
    description: "Activity audit trail and operations log",
  },
];

/**
 * Helper tra cứu thông tin route nhanh bằng đường dẫn
 */
export function getRouteByPath(pathname: string): AppRoute | undefined {
  return APP_ROUTES.find((r) => r.path === pathname);
}

/**
 * Danh sách routes yêu cầu đăng nhập
 */
export const PROTECTED_ROUTES = APP_ROUTES.filter((r) => r.requiresAuth);
