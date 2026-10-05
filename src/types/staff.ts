export type UserRole =
  | "CUSTOMER"
  | "SALES_STAFF"
  | "KITCHEN_STAFF"
  | "DECORATOR"
  | "ADMIN";

export interface StaffAccount {
  id: string;
  fullName: string;
  role: UserRole;
  roleCode: "KH" | "NV-BH" | "NV-BEP" | "NV-DECOR" | "ADMIN";
  email: string;
  phone: string;
  stationName: string;
  isActive: boolean;
  avatarUrl?: string;
}
