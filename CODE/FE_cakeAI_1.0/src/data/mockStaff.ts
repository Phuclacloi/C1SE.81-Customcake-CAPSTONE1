import { StaffAccount } from "@/types/staff";

export const mockStaffAccounts: StaffAccount[] = [
  {
    id: "ADMIN-01",
    fullName: "Nguyễn Hữu Phúc",
    role: "ADMIN",
    roleCode: "ADMIN",
    email: "huuking439@gmail.com",
    phone: "0774568612",
    stationName: "Central Atelier Executive Office",
    isActive: true
  },
  {
    id: "STAFF-BH-01",
    fullName: "Tạ Quốc Thông",
    role: "SALES_STAFF",
    roleCode: "NV-BH",
    email: "thong.sales@customcakeai.com",
    phone: "0905111222",
    stationName: "Order Desk & Counter Checkout",
    isActive: true
  },
  {
    id: "STAFF-BEP-01",
    fullName: "Trần Văn Phúc Duy",
    role: "KITCHEN_STAFF",
    roleCode: "NV-BEP",
    email: "duy.baker@customcakeai.com",
    phone: "0905333444",
    stationName: "Oven Deck & Sponge Station",
    isActive: true
  },
  {
    id: "STAFF-DEC-01",
    fullName: "Từ Hoàng Phi Long",
    role: "DECORATOR",
    roleCode: "NV-DECOR",
    email: "long.decor@customcakeai.com",
    phone: "0905555666",
    stationName: "Decorating Table & QA Station",
    isActive: true
  }
];
