"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";
import Icon from "@/components/Common/Icon";
import { useClientTranslation } from "@/i18n/useClientTranslation";

export default function RegisterView() {
  const { locale, t } = useClientTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get("redirect") || "/home";

  const { continueAsGuest } = useAuthStore();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!fullName || !email || !phone || !password) {
      setError(
        locale === "vi"
          ? "Vui lòng điền đầy đủ các thông tin bắt buộc."
          : "Please complete all required fields."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError(
        locale === "vi"
          ? "Mật khẩu nhập lại chưa khớp. Vui lòng kiểm tra lại."
          : "Passwords do not match. Please recheck."
      );
      return;
    }

    if (!acceptTerms) {
      setError(
        locale === "vi"
          ? "Vui lòng đồng ý với Điều khoản dịch vụ để tiếp tục."
          : "Please accept the Terms of Service to continue."
      );
      return;
    }

    setLoading(true);

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      const res = await fetch(`${apiBase}/client/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email: email,
          password: password,
          phone: phone,
        }),
      });

      const data = await res.json();

      if (data.status === 1) {
        setSuccessMessage(
          locale === "vi"
            ? "Đăng ký thành công! Liên kết kích hoạt đã được gửi về email của bạn. Vui lòng kiểm tra hộp thư và nhấn kích hoạt trong vòng 24 giờ."
            : "Registration successful! An activation link has been sent to your email. Please check your inbox and click 'Activate Now' within 24 hours to activate your account."
        );
        setLoading(false);
      } else {
        setError(data.message || "Registration failed. Please check your information.");
        setLoading(false);
      }
    } catch (err) {
      console.error("Register API error:", err);
      setError("Unable to connect to backend server (http://localhost:8000). Please make sure the backend is running.");
      setLoading(false);
    }
  };

  const handleContinueAsGuest = () => {
    continueAsGuest();
    router.push(redirectPath === "/home" ? "/menu" : redirectPath);
  };

  return (
    <div className="min-h-[calc(100vh-160px)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[#FFF8F4]">
      <div className="w-full max-w-lg bg-white rounded-3xl p-8 sm:p-10 border-2 border-[#7A3E2D]/20 shadow-xl space-y-6 relative overflow-hidden">
        <div className="absolute -top-12 -left-12 w-32 h-32 bg-[#C9A45C]/15 rounded-full blur-2xl pointer-events-none" />

        {/* Header */}
        <div className="text-center space-y-2">
          <span className="text-[10px] font-bold tracking-widest text-[#C9A45C] uppercase">
            {locale === "vi" ? "Thành viên CustomCakeAI" : "Haute Pâtisserie Membership"}
          </span>
          <h1 className="font-headline text-3xl font-bold text-[#4C0816]">
            {t.auth.registerTitle}
          </h1>
          <p className="text-xs text-[#71594D]">
            {t.auth.registerSubtitle}
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 bg-[#BA1A1A]/10 border border-[#BA1A1A]/30 rounded-xl text-xs text-[#BA1A1A] font-semibold text-center">
            {error}
          </div>
        )}

        {/* Success Alert / Email Notification */}
        {successMessage ? (
          <div className="p-6 bg-[#2D6A4F]/10 border-2 border-[#2D6A4F]/30 rounded-2xl text-center space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-14 h-14 rounded-full bg-[#2D6A4F] text-[#FFF8F4] text-2xl flex items-center justify-center mx-auto shadow-md">
              ✉️
            </div>
            <div className="space-y-1">
              <h3 className="font-headline text-xl font-bold text-[#4C0816]">
                {locale === "vi" ? "Kiểm tra Email của bạn" : "Check Your Email"}
              </h3>
              <p className="text-xs text-[#544243] leading-relaxed max-w-md mx-auto">
                {successMessage}
              </p>
            </div>
            <div className="p-3 bg-white rounded-xl border border-[#2D6A4F]/20 text-[11px] text-[#71594D] space-y-1">
              <p>
                {locale === "vi" ? "Đã gửi đến:" : "Email sent to:"}{" "}
                <strong className="text-[#4C0816]">{email}</strong>
              </p>
              <p>
                {locale === "vi" ? "Thời hạn kích hoạt:" : "Activation validity:"}{" "}
                <strong className="text-[#8C6926]">{locale === "vi" ? "24 giờ" : "24 hours"}</strong>
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-[#FFF8F4] text-xs font-bold transition-all shadow-md"
              >
                <span>{locale === "vi" ? "Đến trang đăng nhập" : "Proceed to Sign In"}</span>
                <Icon name="arrow_forward" className="text-[14px]" />
              </Link>
            </div>
          </div>
        ) : (
          /* Registration Form */
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                {t.auth.fullNameLabel} *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={locale === "vi" ? "vd: Nguyễn Minh Anh" : "e.g. Eleanor Vance"}
                className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                  {t.auth.emailLabel} *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="customer@domain.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                  {t.auth.phoneLabel} *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0774568612"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                {locale === "vi" ? "Địa chỉ giao bánh (Không bắt buộc)" : "Delivery Address (Optional)"}
              </label>
              <input
                type="text"
                value={streetAddress}
                onChange={(e) => setStreetAddress(e.target.value)}
                placeholder={locale === "vi" ? "228 Hàn Thuyên, Hải Châu, Đà Nẵng" : "228 Han Thuyen, Hai Chau, Da Nang"}
                className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                  {t.auth.passwordLabel} *
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                  {t.auth.confirmPasswordLabel} *
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
                />
              </div>
            </div>

            {/* Terms & Conditions Checkbox */}
            <div className="pt-2">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-[#7A3E2D] text-[#4C0816] focus:ring-[#4C0816]"
                />
                <span className="text-xs text-[#71594D] leading-relaxed">
                  {locale === "vi" ? (
                    <>
                      Tôi đồng ý với{" "}
                      <Link href="/terms" className="text-[#4C0816] font-bold hover:underline">
                        Điều khoản dịch vụ
                      </Link>{" "}
                      và{" "}
                      <Link href="/privacy" className="text-[#4C0816] font-bold hover:underline">
                        Chính sách bảo mật
                      </Link>
                      .
                    </>
                  ) : (
                    <>
                      I agree to the{" "}
                      <Link href="/terms" className="text-[#4C0816] font-bold hover:underline">
                        Terms of Service
                      </Link>{" "}
                      and{" "}
                      <Link href="/privacy" className="text-[#4C0816] font-bold hover:underline">
                        Privacy Policy
                      </Link>
                      .
                    </>
                  )}
                </span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-full bg-[#4C0816] hover:bg-[#280006] text-[#FFF8F4] font-bold text-sm tracking-wide shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? (
                <span>{locale === "vi" ? "Đang gửi email kích hoạt..." : "Sending Activation Email..."}</span>
              ) : (
                <>
                  <span>{t.auth.registerBtn}</span>
                  <Icon name="arrow_forward" className="text-[16px]" />
                </>
              )}
            </button>
          </form>
        )}

        {/* Divider & Guest Customer Callout */}
        <div className="relative my-2">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#7A3E2D]/15" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="px-3 bg-white text-[#71594D] font-medium">
              {locale === "vi" ? "hoặc bỏ qua bước đăng ký" : "or skip registration"}
            </span>
          </div>
        </div>

        {/* Continue as Guest Button */}
        <div className="text-center space-y-1">
          <button
            type="button"
            onClick={handleContinueAsGuest}
            className="text-xs font-bold text-[#71594D] hover:text-[#4C0816] transition-colors inline-flex items-center gap-1 cursor-pointer"
          >
            <span>
              {locale === "vi"
                ? "Tiếp tục với tư cách Khách (Không cần tài khoản)"
                : "Continue as Guest Customer (No Account Required)"}
            </span>
            <Icon name="arrow_forward" className="text-[14px]" />
          </button>
          <p className="text-[10px] text-[#71594D]/80">
            {locale === "vi"
              ? "* Lưu ý: Đơn đặt không đăng nhập sẽ không được lưu vào lịch sử mua hàng sau khi giao xong."
              : "* Note: Guest orders are ephemeral and will not be saved in purchase history after delivery or store pickup."}
          </p>
        </div>

        <div className="text-center pt-2 border-t border-[#7A3E2D]/15">
          <p className="text-xs text-[#71594D]">
            {t.auth.haveAccountPrompt}{" "}
            <Link
              href={`/login${redirectPath !== "/home" ? `?redirect=${encodeURIComponent(redirectPath)}` : ""}`}
              className="font-bold text-[#4C0816] hover:underline"
            >
              {t.auth.signInBtn}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
