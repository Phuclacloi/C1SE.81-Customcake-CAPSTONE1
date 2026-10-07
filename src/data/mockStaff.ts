import { StaffAccount } from "@/types/staff";

export const mockStaffAccounts: StaffAccount[] = [
  {
    id: "ADMIN-01",
    fullName: "Nguyen Huu Phuc",
    role: "ADMIN",
    roleCode: "ADMIN",
    email: "huuking439@gmail.com",
    phone: "0774568612",
    stationName: "Central Atelier Executive Office",
    isActive: true,
  },
  {
    id: "STAFF-BH-01",
    fullName: "Tran Van Phuc Duy",
    role: "SALES_STAFF",
    roleCode: "NV-BH",
    email: "duy.sales@customcakeai.com",
    phone: "0905333444",
    stationName: "Order Desk & Counter Checkout",
    isActive: true,
  },
  {
    id: "STAFF-BEP-01",
    fullName: "Ta Quoc Thong",
    role: "KITCHEN_STAFF",
    roleCode: "NV-BEP",
    email: "thong.baker@customcakeai.com",
    phone: "0905111222",
    stationName: "Oven Deck & Sponge Station",
    isActive: true,
  },
  {
    id: "STAFF-DEC-01",
    fullName: "Tu Hoang Phi Long",
    role: "DECORATOR",
    roleCode: "NV-DECOR",
    email: "long.decor@customcakeai.com",
    phone: "0905555666",
    stationName: "Decorating Table & QA Station",
    isActive: true,
  },
];
