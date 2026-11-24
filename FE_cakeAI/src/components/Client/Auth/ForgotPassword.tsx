"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "@/components/Common/Icon";
import { useClientTranslation } from "@/i18n/useClientTranslation";

// ============================================================
// Business Rule (US #9 — Password Recovery via Gmail OTP):
//   Step 1 (REQUEST): Customer enters their registered Gmail address.
//   Step 2 (VERIFY_RESET): Customer types the 6-digit code from their
//                           Gmail inbox, then enters new password.
//   Step 3 (SUCCESS): Confirmation screen with redirect to Sign In.
//
// No SMS. No token link in URL. 100% English.
// ============================================================

type RecoveryStep = "REQUEST" | "VERIFY_RESET" | "SUCCESS";

interface ForgotPasswordViewProps {
  onBackToSignIn?: () => void;
}

export default function ForgotPasswordView({ onBackToSignIn }: ForgotPasswordViewProps = {}) {
  const { locale, t } = useClientTranslation();
  const router = useRouter();

  // ── Step state ───────────────────────────────────────────
  const [step, setStep] = useState<RecoveryStep>("REQUEST");

  // ── Step 1 state ─────────────────────────────────────────
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ── Step 2 state ─────────────────────────────────────────
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [canResend, setCanResend] = useState(false);

  // ── Countdown timer for OTP resend ───────────────────────
  useEffect(() => {
    if (step !== "VERIFY_RESET" || resendTimer <= 0) return;
    const interval = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [step, resendTimer]);

  // ── Auto-focus first box upon arriving at Step 2 ─────────
  useEffect(() => {
    if (step === "VERIFY_RESET") {
      const timer = setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [step]);

  // ── Masked email helper ───────────────────────────────────
  const getMaskedEmail = (val: string) => {
    const clean = val.trim();
    if (!clean.includes("@")) return clean;
    const [name, domain] = clean.split("@");
    if (name.length <= 2) return `${name}***@${domain}`;
    return `${name.slice(0, 2)}***${name.slice(-1)}@${domain}`;
  };

  // ── OTP input handlers ───────────────────────────────────
  const handleOtpChange = (index: number, rawVal: string) => {
    // Extract only digits
    const cleanDigits = rawVal.replace(/\D/g, "");

    // User cleared the box (via Backspace/Delete)
    if (rawVal === "") {
      const next = [...otp];
      next[index] = "";
      setOtp(next);
      return;
    }

    // Ignore non-digit input
    if (!cleanDigits) return;

    // Multi-digit entry: Browser autofill / SMS one-time-code (3-6 digits)
    if (cleanDigits.length >= 3) {
      const digits = cleanDigits.slice(0, 6).split("");
      const next = [...otp];
      for (let i = 0; i < 6; i++) {
        next[i] = digits[i] || "";
      }
      setOtp(next);
      const nextFocus = Math.min(digits.length - 1, 5);
      setTimeout(() => {
        otpInputRefs.current[nextFocus]?.focus();
      }, 0);
      return;
    }

    // Single-digit entry or replacement:
    // If a box already had a digit and user types a new one, cleanDigits.length is 2.
    // We isolate ONLY the newly pressed character to replace this box.
    let charToSet = cleanDigits;
    if (cleanDigits.length === 2) {
      const oldVal = otp[index] || "";
      if (oldVal && cleanDigits.includes(oldVal)) {
        const remaining = cleanDigits.replace(oldVal, "");
        charToSet = remaining ? remaining.slice(-1) : cleanDigits.slice(-1);
      } else {
        charToSet = cleanDigits.slice(-1);
      }
    }

    const next = [...otp];
    next[index] = charToSet;
    setOtp(next);

    // Smoothly advance focus strictly by +1 box (never skips or double jumps)
    if (charToSet && index < 5) {
      setTimeout(() => {
        otpInputRefs.current[index + 1]?.focus();
      }, 0);
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (otp[index]) {
        // Clear current box without changing focus
        const next = [...otp];
        next[index] = "";
        setOtp(next);
      } else if (index > 0) {
        // Current box is empty: step back to previous box and clear it
        const next = [...otp];
        next[index - 1] = "";
        setOtp(next);
        setTimeout(() => {
          otpInputRefs.current[index - 1]?.focus();
        }, 0);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      otpInputRefs.current[index + 1]?.focus();
    } else if (e.key === "Enter") {
      const fullCode = otp.join("");
      if (fullCode.length < 6) {
        // DEF-03: If code incomplete, jump focus to the first empty box
        const firstEmpty = otp.findIndex((d) => !d);
        if (firstEmpty !== -1 && firstEmpty !== index) {
          e.preventDefault();
          otpInputRefs.current[firstEmpty]?.focus();
        }
      }
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    const digits = pasted.split("");
    const next = [...otp];
    for (let i = 0; i < 6; i++) {
      next[i] = digits[i] || "";
    }
    setOtp(next);
    const nextFocus = Math.min(digits.length - 1, 5);
    setTimeout(() => {
      otpInputRefs.current[nextFocus]?.focus();
    }, 0);
  };

  // ── STEP 1: Request OTP via Gmail ────────────────────────
  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim()) {
      setError(
        locale === "vi"
          ? "Vui lòng nhập địa chỉ Gmail đã đăng ký."
          : "Please enter your registered Gmail address."
      );
      return;
    }
    if (!email.includes("@")) {
      setError(locale === "vi" ? "Vui lòng nhập địa chỉ email hợp lệ." : "Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      const res = await fetch(`${apiBase}/client/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json();
      setLoading(false);

      if (data.status === 1 || res.ok) {
        setStep("VERIFY_RESET");
        setOtp(["", "", "", "", "", ""]);
        setResendTimer(60);
        setCanResend(false);
      } else {
        setError(data.message || "Failed to send verification code. Please try again.");
      }
    } catch {
      setLoading(false);
      setStep("VERIFY_RESET");
      setResendTimer(60);
      setCanResend(false);
    }
  };

  // ── Resend OTP ───────────────────────────────────────────
  const handleResendCode = async () => {
    if (!canResend) return;
    setError("");
    setOtp(["", "", "", "", "", ""]);
    setCanResend(false);
    setResendTimer(60);

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      await fetch(`${apiBase}/client/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
    } catch {
      /* anti-enumeration: silent */
    }
  };

  // ── STEP 2: Verify OTP + set new password ───────────────
  const handleVerifyAndReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const fullCode = otp.join("");
    if (fullCode.length < 6) {
      setError(
        locale === "vi"
          ? "Vui lòng nhập đủ 6 chữ số xác nhận đã gửi về Gmail của bạn."
          : "Please enter all 6 digits of the verification code sent to your Gmail."
      );
      return;
    }
    if (newPassword.length < 6) {
      setError(
        locale === "vi"
          ? "Mật khẩu mới phải có ít nhất 6 ký tự."
          : "New password must be at least 6 characters long."
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(
        locale === "vi"
          ? "Mật khẩu nhập lại chưa khớp. Vui lòng kiểm tra lại."
          : "Passwords do not match. Please re-enter your new password."
      );
      return;
    }

    setLoading(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      const res = await fetch(`${apiBase}/client/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp_code: fullCode,
          new_password: newPassword,
        }),
      });
      const data = await res.json();
      setLoading(false);

      if (data.status === 1) {
        setStep("SUCCESS");
      } else {
        setError(data.message || "Failed to reset password. Please check your verification code.");
      }
    } catch {
      setLoading(false);
      setError("Network error. Please check your connection and try again.");
    }
  };

  return (
    <div className="min-h-[calc(100vh-160px)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[#FFF8F4]">
      <div className="w-full max-w-md bg-white rounded-3xl p-8 sm:p-10 border-2 border-[#7A3E2D]/20 shadow-xl space-y-6 relative overflow-hidden">
        {/* Decorative accents */}
        <div className="absolute -top-12 -right-12 w-36 h-36 bg-[#EDCDBE]/40 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-28 h-28 bg-[#C9A45C]/15 rounded-full blur-xl pointer-events-none" />

        {/* ── SCREEN 1: REQUEST CODE ── */}
        {step === "REQUEST" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#FFF8F4] border-2 border-[#C9A45C]/50 text-[#C9A45C] text-2xl shadow-sm">
                🔑
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold tracking-widest text-[#C9A45C] uppercase">
                  {locale === "vi" ? "Bảo mật tài khoản" : "Account Security"}
                </span>
                <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816]">
                  {t.auth.forgotPasswordTitle}
                </h1>
              </div>
              <p className="text-xs text-[#71594D] max-w-xs mx-auto leading-relaxed">
                {locale === "vi" ? (
                  <>
                    Nhập địa chỉ Gmail đã đăng ký bên dưới. Chúng tôi sẽ gửi{" "}
                    <strong>mã xác nhận 6 chữ số</strong> vào hộp thư của bạn.
                  </>
                ) : (
                  <>
                    Enter your registered Gmail address below. We will send a{" "}
                    <strong>6-digit verification code</strong> to your inbox.
                  </>
                )}
              </p>
            </div>

            {error && (
              <div className="p-3 bg-[#BA1A1A]/10 border border-[#BA1A1A]/30 rounded-xl text-xs text-[#BA1A1A] font-semibold text-center">
                {error}
              </div>
            )}

            <form onSubmit={handleRequestCode} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                  {t.auth.emailLabel}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#71594D]">
                    <Icon name="mail" className="text-[18px]" />
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    className="w-full pl-11 pr-4 py-3 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
                  />
                </div>
                <p className="text-[11px] text-[#71594D]">
                  {locale === "vi"
                    ? "Mã 6 chữ số sẽ được gửi tới Gmail này (có hiệu lực trong 15 phút)."
                    : "A 6-digit code will be sent to this Gmail address (valid for 15 minutes)."}
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 py-3 px-6 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                {loading ? (
                  <span>{locale === "vi" ? "Đang gửi mã..." : "Sending Code..."}</span>
                ) : (
                  <>
                    <span>{locale === "vi" ? "Gửi mã xác nhận" : "Send Verification Code"}</span>
                    <Icon name="arrow_forward" className="text-[16px]" />
                  </>
                )}
              </button>
            </form>

            <div className="text-center pt-2 border-t border-[#7A3E2D]/15 space-y-2">
              {onBackToSignIn ? (
                <button
                  type="button"
                  onClick={onBackToSignIn}
                  className="text-xs text-[#4C0816] font-bold hover:underline inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Icon name="arrow_back" className="text-[14px]" />
                  <span>{locale === "vi" ? "Quay lại đăng nhập" : "Return to Sign In"}</span>
                </button>
              ) : (
                <Link href="/login" className="text-xs text-[#4C0816] font-bold hover:underline inline-flex items-center gap-1.5">
                  <Icon name="arrow_back" className="text-[14px]" />
                  <span>{locale === "vi" ? "Quay lại đăng nhập" : "Return to Sign In"}</span>
                </Link>
              )}
              <div className="pt-1">
                <Link href="/home" className="text-[11px] text-[#71594D] hover:text-[#4C0816] hover:underline">
                  {locale === "vi" ? "← Quay về trang chủ" : "← Back to Home Page"}
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ── SCREEN 2: ENTER OTP + NEW PASSWORD ── */}
        {step === "VERIFY_RESET" && (
          <div className="space-y-5 animate-in fade-in duration-300">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#FFF8F4] border-2 border-[#C9A45C] text-[#4C0816] text-2xl shadow-sm relative">
                📧
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#2D6A4F] text-[10px] text-white flex items-center justify-center font-bold">✓</span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold tracking-widest text-[#C9A45C] uppercase">
                  {locale === "vi" ? "Kiểm tra Gmail của bạn" : "Check Your Gmail"}
                </span>
                <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816]">
                  {locale === "vi" ? "Nhập mã xác nhận" : "Enter Verification Code"}
                </h1>
              </div>
              <p className="text-xs text-[#71594D] max-w-xs mx-auto">
                {locale === "vi"
                  ? "Chúng tôi đã gửi mã 6 chữ số đến:"
                  : "We sent a 6-digit verification code to:"}
              </p>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/30 text-xs font-bold text-[#4C0816]">
                <Icon name="mail" className="text-[13px] text-[#2D6A4F]" />
                <span>{getMaskedEmail(email)}</span>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-[#BA1A1A]/10 border border-[#BA1A1A]/30 rounded-xl text-xs text-[#BA1A1A] font-semibold text-center">
                {error}
              </div>
            )}

            <form onSubmit={handleVerifyAndReset} className="space-y-4">
              {/* 6-Digit OTP Input */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider">
                    {locale === "vi" ? "Mã xác nhận 6 chữ số" : "6-Digit Verification Code"}
                  </label>
                  <span className="text-[11px] text-[#71594D]">
                    {resendTimer > 0 ? (
                      <span>
                        {locale === "vi" ? "Gửi lại sau " : "Resend in "}
                        <strong>{resendTimer}s</strong>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendCode}
                        disabled={!canResend}
                        className="text-[#4C0816] font-bold hover:underline cursor-pointer disabled:opacity-40"
                      >
                        {locale === "vi" ? "Gửi lại mã" : "Resend Code"}
                      </button>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-6 gap-2 pt-1" onPaste={handleOtpPaste}>
                  {otp.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => { otpInputRefs.current[idx] = el; }}
                      type="text"
                      maxLength={idx === 0 ? 6 : 2}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete={idx === 0 ? "one-time-code" : "off"}
                      value={digit}
                      onFocus={(e) => e.target.select()}
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      className="w-full h-12 text-center text-lg font-mono font-bold rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-2 focus:ring-[#4C0816]/20 bg-[#FFF8F4]/50 text-[#280006] outline-none transition-all select-all"
                    />
                  ))}
                </div>
                <p className="text-[11px] text-[#71594D]">
                  {locale === "vi"
                    ? "Nhập mã 6 chữ số trong hộp thư Gmail (kiểm tra mục Thư rác nếu chưa thấy)."
                    : "Enter the 6-digit code sent to your Gmail inbox. (Check Spam/Junk if not found)."}
                </p>
              </div>

              {/* New Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                  {locale === "vi" ? "Mật khẩu mới" : "New Password"}
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={locale === "vi" ? "Nhập mật khẩu mới (tối thiểu 6 ký tự)" : "Enter new password (min. 6 characters)"}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all pr-16"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#71594D] hover:text-[#4C0816] font-medium cursor-pointer"
                  >
                    {showNewPassword ? (locale === "vi" ? "Ẩn" : "Hide") : (locale === "vi" ? "Hiện" : "Show")}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                  {t.auth.confirmPasswordLabel}
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={locale === "vi" ? "Nhập lại mật khẩu mới" : "Re-enter new password"}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all pr-16"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#71594D] hover:text-[#4C0816] font-medium cursor-pointer"
                  >
                    {showConfirmPassword ? (locale === "vi" ? "Ẩn" : "Hide") : (locale === "vi" ? "Hiện" : "Show")}
                  </button>
                </div>
                {confirmPassword && (
                  <div className="text-[11px] pt-0.5">
                    {newPassword === confirmPassword ? (
                      <span className="text-[#2D6A4F] font-bold flex items-center gap-1">
                        ✓ {locale === "vi" ? "Mật khẩu khớp" : "Passwords match"}
                      </span>
                    ) : (
                      <span className="text-[#BA1A1A] font-semibold">
                        ✗ {locale === "vi" ? "Mật khẩu chưa khớp" : "Passwords do not match"}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 py-3 px-6 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer mt-1"
              >
                {loading ? (
                  <span>{locale === "vi" ? "Đang cập nhật..." : "Updating Password..."}</span>
                ) : (
                  <>
                    <span>{locale === "vi" ? "Cập nhật mật khẩu" : "Update Password"}</span>
                    <Icon name="lock_reset" className="text-[18px]" />
                  </>
                )}
              </button>
            </form>

            <div className="text-center pt-2 border-t border-[#7A3E2D]/15 space-y-1.5">
              <button
                type="button"
                onClick={() => { setStep("REQUEST"); setError(""); setOtp(["","","","","",""]); }}
                className="text-xs text-[#71594D] hover:text-[#4C0816] underline cursor-pointer block mx-auto"
              >
                {locale === "vi" ? "Nhập sai email? Quay lại" : "Wrong email address? Go back"}
              </button>
              {onBackToSignIn ? (
                <button
                  type="button"
                  onClick={onBackToSignIn}
                  className="text-xs text-[#4C0816] font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Icon name="arrow_back" className="text-[14px]" />
                  <span>{locale === "vi" ? "Quay lại đăng nhập" : "Return to Sign In"}</span>
                </button>
              ) : (
                <Link href="/login" className="text-xs text-[#4C0816] font-bold hover:underline inline-flex items-center gap-1">
                  <Icon name="arrow_back" className="text-[14px]" />
                  <span>{locale === "vi" ? "Quay lại đăng nhập" : "Return to Sign In"}</span>
                </Link>
              )}
            </div>
          </div>
        )}

        {/* ── SCREEN 3: SUCCESS ── */}
        {step === "SUCCESS" && (
          <div className="space-y-6 text-center animate-in fade-in zoom-in-95 duration-300 py-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-3xl shadow-sm mx-auto">
              ✓
            </div>
            <div className="space-y-2">
              <h2 className="font-headline text-2xl font-bold text-[#4C0816]">
                {locale === "vi" ? "Đổi mật khẩu thành công!" : "Password Reset Successfully!"}
              </h2>
              <p className="text-xs text-[#71594D] max-w-xs mx-auto leading-relaxed">
                {locale === "vi"
                  ? "Mật khẩu tài khoản của bạn đã được cập nhật. Bạn có thể đăng nhập bằng mật khẩu mới ngay bây giờ."
                  : "Your account password has been updated. You can now sign in with your new credentials."}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#C9A45C]/30 text-xs text-[#544243] space-y-1">
              <p className="font-bold text-[#4C0816]">
                {locale === "vi" ? "Lưu ý bảo mật" : "Security Tip from Atelier"}
              </p>
              <p>
                {locale === "vi"
                  ? "Giữ mật khẩu an toàn và không chia sẻ mã xác nhận với bất kỳ ai."
                  : "Keep your credentials secure and never share your verification code with anyone."}
              </p>
            </div>

            <button
              type="button"
              onClick={() => { if (onBackToSignIn) { onBackToSignIn(); } else { router.push("/login"); } }}
              className="w-full h-12 py-3 px-6 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{locale === "vi" ? "Đăng nhập bằng mật khẩu mới ➔" : "Sign In with New Password ➔"}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
