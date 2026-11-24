"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Icon from "@/components/Common/Icon";
import { useAuthStore, DEFAULT_FIXED_ADDRESS, getTodayFormattedDate } from "@/stores/authStore";
import { useClientTranslation } from "@/i18n/useClientTranslation";

const DA_NANG_DISTRICTS = [
  "Hai Chau District",
  "Thanh Khe District",
  "Son Tra District",
  "Ngu Hanh Son District",
  "Lien Chieu District",
  "Cam Le District",
  "Hoa Vang District",
];

export default function ProfileView() {
  const { locale, t } = useClientTranslation();
  const { user, updateProfile, hasHydrated } = useAuthStore();
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const [activeTab, setActiveTab] = useState<"profile" | "address">("profile");

  // Profile & Address Form States
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [district, setDistrict] = useState("Hai Chau District");
  const [notes, setNotes] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Handle Phone change (strictly numeric digits up to 10)
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, "");
    if (digits.length <= 10) {
      setPhone(digits);
    }
  };

  // Sync initial user data into form
  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setPhone(user.phone || "");
      const addr = user.fixedAddress;
      setStreetAddress(addr?.streetAddress || "");
      setDistrict(addr?.district || "Hai Chau District");
      setNotes(addr?.notes || "");
    }
  }, [user]);

  // Handle Form Submission
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSaveSuccess(false);

    if (!name.trim()) {
      setErrorMsg(locale === "vi" ? "Vui lòng nhập họ và tên." : "Please enter your full name.");
      return;
    }

    if (!phone.trim()) {
      setErrorMsg(locale === "vi" ? "Vui lòng nhập số điện thoại liên hệ." : "Please enter your contact phone number.");
      return;
    }

    if (!/^\d{10}$/.test(phone.trim())) {
      setErrorMsg(
        locale === "vi"
          ? "Số điện thoại phải gồm đúng 10 chữ số (vd: 0909322844)."
          : "Phone number must contain exactly 10 digits (e.g. 0909322844)."
      );
      return;
    }

    if (!streetAddress.trim()) {
      setErrorMsg(
        locale === "vi"
          ? "Vui lòng nhập địa chỉ giao bánh tại Đà Nẵng."
          : "Please enter your street address in Da Nang."
      );
      return;
    }

    setIsSaving(true);
    let resolvedDist = 2.1;
    let resolvedLat = 16.0396;
    let resolvedLng = 108.2178;

    try {
      const res = await fetch(`/api/places?q=${encodeURIComponent(streetAddress.trim())}`);
      if (res.ok) {
        const data = await res.json();
        if (data.length > 0) {
          resolvedDist = data[0].distanceKm;
          resolvedLat = data[0].lat;
          resolvedLng = data[0].lng;
        }
      }
    } catch (err) {
      console.warn("Profile geocoding fallback:", err);
    }

    updateProfile({
      name: name.trim(),
      phone: phone.trim(),
      fixedAddress: {
        streetAddress: streetAddress.trim(),
        district,
        city: "Da Nang City",
        notes: notes.trim(),
      },
      ...({ lat: resolvedLat, lng: resolvedLng, distanceKm: resolvedDist } as any),
    });

    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("cakeai_token") ||
          localStorage.getItem("access_token") ||
          localStorage.getItem("accessToken")
        : null;
    if (token && token !== "mock-cust-token") {
      const apiBase =
        process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      try {
        await fetch(`${apiBase}/client/addresses`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            district,
            street_address: streetAddress.trim(),
            distance_km: resolvedDist,
            is_default: true,
          }),
        });
      } catch (err) {
        console.warn("DB address persistence note:", err);
      }
    }

    setIsSaving(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 4000);
  };

  // Reset Form
  const handleReset = () => {
    if (user) {
      setName(user.name || "");
      setPhone(user.phone || "");
      const addr = user.fixedAddress;
      setStreetAddress(addr?.streetAddress || "");
      setDistrict(addr?.district || "Hai Chau District");
      setNotes(addr?.notes || "");
      setErrorMsg("");
    }
  };

  if (!hasMounted || !hasHydrated) {
    return (
      <div className="min-h-[calc(100vh-160px)] flex items-center justify-center py-16 px-4 bg-[#FFF8F4]">
        <div className="flex flex-col items-center gap-3 text-[#4C0816]">
          <div className="w-8 h-8 border-2 border-[#4C0816] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-bold font-headline uppercase tracking-widest text-[#71594D]">
            {t.common.loading}
          </span>
        </div>
      </div>
    );
  }

  // If user is currently in Guest Mode (No Login)
  if (!user) {
    return (
      <div className="min-h-[calc(100vh-160px)] flex items-center justify-center py-16 px-4 bg-[#FFF8F4]">
        <div className="w-full max-w-lg bg-white rounded-3xl p-8 sm:p-10 border-2 border-[#7A3E2D]/20 shadow-xl text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex items-center justify-center text-3xl mx-auto text-[#7A3E2D]">
            👤
          </div>
          <div className="space-y-2">
            <span className="text-[10px] font-bold tracking-widest text-[#C9A45C] uppercase">
              {locale === "vi" ? "Chế độ khách" : "Guest Patron Mode"}
            </span>
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816]">
              {locale === "vi" ? "Bạn đang xem với tư cách Khách" : "Guest Customer Access"}
            </h1>
            <p className="text-xs text-[#71594D] max-w-sm mx-auto leading-relaxed">
              {locale === "vi"
                ? "Bạn vẫn có thể xem thực đơn bánh, tự thiết kế bánh và đặt hàng bình thường. Đăng nhập để lưu thông tin cá nhân và địa chỉ giao bánh quen thuộc nhé."
                : "You are currently browsing without a registered account. You can freely explore our bakery catalog, personalize cakes in 2D Studio, and place orders directly. Personal profile management and fixed address auto-fill are available upon member sign-in."}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#7A3E2D]/15 space-y-3">
            <p className="text-xs font-bold text-[#4C0816]">
              {locale === "vi"
                ? "Đăng nhập để cập nhật thông tin và lưu địa chỉ giao bánh"
                : "Sign in to update your personal details and save a fixed delivery address"}
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
              <Link
                href="/login?redirect=/profile"
                className="px-5 py-2.5 rounded-full bg-[#4C0816] text-[#FFF8F4] text-xs font-bold hover:bg-[#280006] transition-all shadow-sm"
              >
                {t.auth.signInBtn}
              </Link>
              <Link
                href="/register?redirect=/profile"
                className="px-5 py-2.5 rounded-full border border-[#4C0816] text-[#4C0816] text-xs font-bold hover:bg-[#4C0816] hover:text-white transition-all shadow-sm flex items-center justify-center gap-1.5"
              >
                <span>{t.auth.registerBtn}</span>
              </Link>
            </div>
          </div>

          <div className="pt-2">
            <Link
              href="/track"
              className="text-xs font-bold text-[#71594D] hover:text-[#4C0816] inline-flex items-center gap-1"
            >
              <Icon name="search" className="text-[16px]" />
              <span>
                {locale === "vi"
                  ? "Tra cứu đơn bằng Mã đơn + Số điện thoại ➔"
                  : "Lookup order directly with Order Code + Phone ➔"}
              </span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const joinDate = user.memberSince || getTodayFormattedDate();

  return (
    <div className="min-h-screen bg-[#FFF8F4] py-8 sm:py-12 px-4 sm:px-6 lg:px-12">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs font-medium text-[#71594D]">
          <Link href="/home" className="hover:text-[#4C0816] transition-colors">
            {t.header.navHome}
          </Link>
          <Icon name="chevron_right" className="text-[14px]" />
          <span className="text-[#4C0816] font-bold">{t.profile.pageTitle}</span>
        </nav>

        {/* Header Bar per Stitch GD-23 */}
        <div className="space-y-1">
          <h1 className="font-headline text-3xl sm:text-4xl font-bold text-[#4C0816]">
            {t.profile.pageTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#71594D]">
            {locale === "vi"
              ? "Quản lý thông tin cá nhân và địa chỉ giao bánh tại Đà Nẵng."
              : "Manage your personal details and primary delivery address in Da Nang."}
          </p>
        </div>

        {/* Member Profile Identity Card (No VIP Tier, No Switch, No Sign Out) */}
        <div className="bg-white rounded-2xl p-6 sm:p-7 border border-[#7A3E2D]/20 shadow-sm relative overflow-hidden">
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#4C0816] text-[#FFF8F4] flex items-center justify-center text-2xl sm:text-3xl font-headline font-bold shadow-md ring-4 ring-[#FFF8F4] shrink-0">
              {user.name ? user.name.charAt(0) : "M"}
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#4C0816] truncate">
                  {user.name || t.header.memberCustomerBadge}
                </h2>
                <span className="px-3 py-0.5 rounded-full bg-[#EDCDBE]/50 border border-[#7A3E2D]/20 text-[#4C0816] text-xs font-bold inline-flex items-center">
                  {user.authProvider === "GOOGLE"
                    ? locale === "vi"
                      ? "Thành viên Google"
                      : "Google Member"
                    : t.header.memberCustomerBadge}
                </span>
              </div>
              <p className="text-xs text-[#71594D] flex items-center gap-3 flex-wrap">
                <span>📧 {user.email}</span>
                <span>•</span>
                <span>📱 {user.phone}</span>
                <span>•</span>
                <span>
                  {locale === "vi" ? "Tham gia từ" : "Joined"} {joinDate}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Success Alert */}
        {saveSuccess && (
          <div className="p-4 bg-[#D8F3DC] border border-[#2D6A4F]/40 rounded-2xl text-xs sm:text-sm text-[#2D6A4F] font-bold flex items-center gap-2.5 shadow-sm animate-in fade-in slide-in-from-top-2 duration-300">
            <Icon name="check_circle" className="text-[20px] shrink-0" />
            <span>
              {locale === "vi"
                ? "Đã cập nhật thông tin cá nhân và địa chỉ giao bánh thành công!"
                : "Your profile information and fixed delivery address have been updated successfully!"}
            </span>
          </div>
        )}

        {/* Error Alert */}
        {errorMsg && (
          <div className="p-4 bg-[#BA1A1A]/10 border border-[#BA1A1A]/30 rounded-2xl text-xs text-[#BA1A1A] font-semibold flex items-center gap-2.5">
            <Icon name="error" className="text-[18px] shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Navigation Tabs per Stitch GD-23 */}
        <div className="flex items-center gap-2 border-b-2 border-[#7A3E2D]/15">
          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={`flex items-center gap-2 px-6 py-3 font-headline text-xs sm:text-sm font-bold transition-all cursor-pointer relative -mb-[2px] ${
              activeTab === "profile"
                ? "text-[#4C0816] bg-white rounded-t-xl shadow-xs"
                : "text-[#71594D] hover:text-[#4C0816] hover:bg-white/40 rounded-t-xl"
            }`}
          >
            <Icon name="person" className="text-[18px]" />
            <span>{t.profile.personalInfoHeading}</span>
            {activeTab === "profile" && (
              <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#4C0816] via-[#C9A45C] to-[#4C0816]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("address")}
            className={`flex items-center gap-2 px-6 py-3 font-headline text-xs sm:text-sm font-bold transition-all cursor-pointer relative -mb-[2px] ${
              activeTab === "address"
                ? "text-[#4C0816] bg-white rounded-t-xl shadow-xs"
                : "text-[#71594D] hover:text-[#4C0816] hover:bg-white/40 rounded-t-xl"
            }`}
          >
            <Icon name="location_on" className="text-[18px]" />
            <span>{t.profile.savedAddressesHeading}</span>
            {activeTab === "address" && (
              <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#4C0816] via-[#C9A45C] to-[#4C0816]" />
            )}
          </button>
        </div>

        {/* TAB 1: PERSONAL PROFILE */}
        {activeTab === "profile" && (
          <div key="tab-profile" className="bg-white rounded-2xl p-6 sm:p-8 border border-[#7A3E2D]/20 shadow-sm space-y-6 client-tab-panel">
            <div>
              <h3 className="font-headline text-xl font-bold text-[#4C0816]">
                {t.profile.personalInfoHeading}
              </h3>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Full Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#280006] block">
                    {t.profile.fullNameLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={locale === "vi" ? "Nhập họ và tên" : "Enter full name"}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/40 text-sm text-[#280006] outline-none transition-all"
                  />
                  <span className="text-[11px] text-[#71594D]">
                    {locale === "vi"
                      ? "Dùng để xưng hô và xác nhận đơn đặt bánh."
                      : "Used for order greetings and customer service identification."}
                  </span>
                </div>

                {/* Phone Number */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#280006]">
                      {t.profile.phoneLabel} *
                    </label>
                    <span className="text-[10px] font-bold text-[#2D6A4F] bg-[#D8F3DC] px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                      <span>✓</span> {locale === "vi" ? "Đúng 10 chữ số" : "Exactly 10 Digits"}
                    </span>
                  </div>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={phone}
                    onChange={handlePhoneChange}
                    placeholder={locale === "vi" ? "vd: 0909322844" : "e.g. 0909322844"}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/40 text-sm text-[#280006] outline-none transition-all font-mono"
                  />
                  <span className="text-[11px] text-[#71594D]">
                    {locale === "vi"
                      ? "Số điện thoại chính để tiệm liên hệ khi giao bánh (10 số)."
                      : "Primary contact for order verification and dispatch calls (10 digits only)."}
                  </span>
                </div>
              </div>

              {/* Email Address */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#280006]">
                    {t.profile.emailLabel}
                  </label>
                  <span className="text-[10px] font-semibold text-[#71594D] bg-[#FFF8F4] px-2 py-0.5 rounded-md border border-[#7A3E2D]/15">
                    🔒 {locale === "vi" ? "Email đăng nhập" : "Login Identifier"}
                  </span>
                </div>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/20 bg-[#F3EDE9]/60 text-sm text-[#71594D] cursor-not-allowed outline-none font-mono"
                />
                <span className="text-[11px] text-[#71594D]">
                  {locale === "vi"
                    ? "Email gắn cố định với tài khoản của bạn để đảm bảo bảo mật."
                    : "Permanently bound to your account credentials for security."}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-[#7A3E2D]/15 flex items-center justify-between gap-3 flex-wrap">
                {user.authProvider !== "GOOGLE" ? (
                  <Link
                    href="/forgot-password"
                    className="px-5 py-2.5 rounded-full border border-[#4C0816] text-[#4C0816] hover:bg-[#4C0816] hover:text-white text-xs font-bold transition-all inline-flex items-center gap-1.5"
                  >
                    <Icon name="lock_reset" className="text-[16px]" />
                    <span>{locale === "vi" ? "Đổi mật khẩu" : "Change Password"}</span>
                  </Link>
                ) : (
                  <div className="px-4 py-2 rounded-full bg-[#F3EDE9] text-[#71594D] text-xs font-medium inline-flex items-center gap-1.5 border border-[#7A3E2D]/15">
                    <Icon name="verified" className="text-[16px] text-[#2D6A4F]" />
                    <span>
                      {locale === "vi"
                        ? "Tài khoản Google (Quản lý mật khẩu bởi Google)"
                        : "Google Account (Password Managed by Google)"}
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-5 py-2.5 rounded-full border border-[#7A3E2D]/30 text-xs font-bold text-[#71594D] hover:bg-[#FFF8F4] hover:text-[#4C0816] transition-colors cursor-pointer"
                  >
                    {locale === "vi" ? "Hủy thay đổi" : "Discard Changes"}
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-7 py-2.5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-bold transition-all shadow-md active:scale-[0.98] disabled:opacity-60 flex items-center gap-2 cursor-pointer"
                  >
                    {isSaving ? (
                      <span>{locale === "vi" ? "Đang lưu..." : "Saving..."}</span>
                    ) : (
                      <>
                        <Icon name="check" className="text-[16px]" />
                        <span>{t.profile.saveChangesBtn}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* TAB 2: FIXED DELIVERY ADDRESS */}
        {activeTab === "address" && (
          <div key="tab-address" className="bg-white rounded-2xl p-6 sm:p-8 border border-[#7A3E2D]/20 shadow-sm space-y-6 client-tab-panel">
            <div>
              <h3 className="font-headline text-xl font-bold text-[#4C0816]">
                {locale === "vi"
                  ? "Địa chỉ giao bánh mặc định (TP. Đà Nẵng)"
                  : "Fixed Delivery Address (Da Nang City)"}
              </h3>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              {/* Street Address */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#280006] block">
                  {locale === "vi"
                    ? "Số nhà, tên đường, phường/xã *"
                    : "Street Address (House number, street name, ward) *"}
                </label>
                <input
                  type="text"
                  required
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder={locale === "vi" ? "vd: 45 Bạch Đằng, Phường Thạch Thang" : "e.g. 45 Bach Dang, Thach Thang Ward"}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/40 text-sm text-[#280006] outline-none transition-all"
                />
              </div>

              {/* District */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#280006] block">
                  {locale === "vi" ? "Quận / Huyện (Đà Nẵng) *" : "District (Da Nang City) *"}
                </label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/40 text-sm text-[#280006] outline-none transition-all cursor-pointer"
                >
                  {DA_NANG_DISTRICTS.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </select>
              </div>

              {/* Delivery Notes */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#280006] block">
                  {locale === "vi" ? "Ghi chú giao bánh (Không bắt buộc)" : "Fixed Delivery Notes (Optional)"}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    locale === "vi"
                      ? "vd: Giao giờ hành chính, gọi trước 15 phút..."
                      : "e.g. Deliver during office hours, call 15 mins in advance, building has elevator..."
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/40 text-sm text-[#280006] outline-none transition-all"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-[#7A3E2D]/15 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-5 py-2.5 rounded-full border border-[#7A3E2D]/30 text-xs font-bold text-[#71594D] hover:bg-[#FFF8F4] hover:text-[#4C0816] transition-colors cursor-pointer"
                >
                  {locale === "vi" ? "Hủy thay đổi" : "Discard Changes"}
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-7 py-2.5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-bold transition-all shadow-md active:scale-[0.98] disabled:opacity-60 flex items-center gap-2 cursor-pointer"
                >
                  {isSaving ? (
                    <span>{locale === "vi" ? "Đang lưu..." : "Saving..."}</span>
                  ) : (
                    <>
                      <Icon name="check" className="text-[16px]" />
                      <span>{t.profile.saveChangesBtn}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
