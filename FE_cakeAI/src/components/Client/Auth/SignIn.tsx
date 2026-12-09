"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";
import Icon from "@/components/Common/Icon";
import ForgotPasswordView from "./ForgotPassword";
import { useClientTranslation } from "@/i18n/useClientTranslation";

declare global {
  interface Window {
    google?: any;
  }
}

export default function SignInView() {
  const { locale, t } = useClientTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get("redirect") || "/home";

  const { loginAsMember, continueAsGuest } = useAuthStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(
    searchParams.get("forgot") === "true" || searchParams.get("mode") === "forgot"
  );

  // Google Identity Services (GIS) Button Container
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const [gisReady, setGisReady] = useState(false);

  // Real Google Identity Services (GIS) Credential Handler
  const handleGoogleCredentialResponse = async (response: any) => {
    if (!response?.credential) {
      setError("Failed to retrieve Google credentials.");
      return;
    }
    setError("");
    setLoading(true);

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      const res = await fetch(`${apiBase}/client/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_token: response.credential,
        }),
      });

      const data = await res.json();

      if (data.status === 1) {
        loginAsMember(
          {
            id: data.data.user.user_id,
            name: data.data.user.full_name,
            email: data.data.user.email,
            phone: data.data.user.phone || "",
            authProvider: data.data.user.auth_provider || "GOOGLE",
          },
          data.data.access_token
        );

        setLoading(false);
        router.push(redirectPath);
      } else {
        setError(data.message || "Google sign-in failed. Please try again.");
        setLoading(false);
      }
    } catch (err) {
      console.error("Google auth API error:", err);
      setError("Unable to connect to backend server. Please make sure the backend is running.");
      setLoading(false);
    }
  };

  // Initialize Real Google OAuth (GIS) — 100% authentic Google Sign-In (zero mock fallback)
  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId || clientId.includes("your_google_client_id")) return;

    let cancelled = false;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const initGis = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return false;
      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleGoogleCredentialResponse,
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        googleBtnRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: "outline",
          size: "large",
          width: googleBtnRef.current.offsetWidth || 340,
          text: "continue_with",
          shape: "pill",
          logo_alignment: "left",
          locale: "en",
        });
        setGisReady(true);
        return true;
      } catch (e) {
        console.warn("GIS initialization warning:", e);
        return false;
      }
    };

    const existingScript = document.getElementById("google-gsi-client") as HTMLScriptElement | null;
    if (existingScript && !existingScript.src.includes("hl=en")) {
      existingScript.remove();
    }

    if (!initGis()) {
      const currentScript = document.getElementById("google-gsi-client") as HTMLScriptElement | null;
      if (!currentScript) {
        const script = document.createElement("script");
        script.id = "google-gsi-client";
        script.src = "https://accounts.google.com/gsi/client?hl=en";
        script.async = true;
        script.defer = true;
        script.onload = () => {
          initGis();
        };
        document.head.appendChild(script);
      }
      let attempts = 0;
      pollTimer = setInterval(() => {
        attempts += 1;
        if (initGis() || attempts >= 30) {
          if (pollTimer) clearInterval(pollTimer);
        }
      }, 150);
    }

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
    };
  }, []);

  // Real Backend Authentication with Strict Activation Check
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError(
        locale === "vi"
          ? "Vui lòng nhập đầy đủ email và mật khẩu."
          : "Please fill in both email and password."
      );
      return;
    }

    setLoading(true);

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      const res = await fetch(`${apiBase}/client/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password: password,
        }),
      });

      const data = await res.json();

      if (data.status === 1) {
        loginAsMember(
          {
            id: data.data.user.user_id,
            name: data.data.user.full_name,
            email: data.data.user.email,
            phone: data.data.user.phone || "",
            authProvider: "LOCAL",
          },
          data.data.access_token
        );

        setLoading(false);
        router.push(redirectPath);
      } else {
        setError(data.message || "Invalid credentials or inactive account.");
        setLoading(false);
      }
    } catch (err) {
      console.error("Login API error:", err);
      setError("Unable to connect to backend server (http://localhost:8000). Please make sure the backend is running.");
      setLoading(false);
    }
  };

  // Continue as Guest Customer
  const handleContinueAsGuest = () => {
    continueAsGuest();
    router.push(redirectPath === "/home" ? "/menu" : redirectPath);
  };

  // Render Forgot Password Flow seamlessly inside the same card if activated
  if (showForgotPassword) {
    return (
      <ForgotPasswordView
        onBackToSignIn={() => {
          setShowForgotPassword(false);
          if (searchParams.get("forgot") || searchParams.get("mode")) {
            router.replace("/login");
          }
        }}
      />
    );
  }

  return (
    <div className="min-h-[calc(100vh-160px)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[#FFF8F4]">
      {/* Container Card */}
      <div className="w-full max-w-md bg-white rounded-3xl p-8 sm:p-10 border-2 border-[#7A3E2D]/20 shadow-xl space-y-6 relative overflow-hidden">
        {/* Subtle Decorative Accent */}
        <div className="absolute -top-12 -right-12 w-36 h-36 bg-[#EDCDBE]/40 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-28 h-28 bg-[#C9A45C]/15 rounded-full blur-xl pointer-events-none" />

        {/* Header Branding */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#4C0816] text-[#FFF8F4] text-xl shadow-md">
            🎂
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-bold tracking-widest text-[#C9A45C] uppercase">
              CustomCakeAI • {locale === "vi" ? "Tiệm bánh Đà Nẵng" : "Da Nang Atelier"}
            </span>
            <h1 className="font-headline text-3xl font-bold text-[#4C0816]">
              {t.auth.signInTitle}
            </h1>
          </div>
          <p className="text-xs text-[#71594D] max-w-xs mx-auto">
            {t.auth.signInSubtitle}
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 bg-[#BA1A1A]/10 border border-[#BA1A1A]/30 rounded-xl text-xs text-[#BA1A1A] font-semibold text-center">
            {error}
          </div>
        )}

        {/* Fast Social Sign In — Authentic Google Identity Services (GIS) Only */}
        <div className="w-full flex flex-col items-center justify-center min-h-[44px]">
          {!gisReady && (
            <div className="w-full py-3 px-4 rounded-full border border-[#7A3E2D]/20 bg-[#FFF8F4]/70 text-xs font-medium text-[#71594D] flex items-center justify-center gap-2 mb-1">
              <span>Loading Google Sign-In...</span>
            </div>
          )}
          <div ref={googleBtnRef} className="w-full flex justify-center" />
        </div>

        {/* Horizontal Divider */}
        <div className="relative flex items-center justify-center my-1">
          <div className="border-t border-[#7A3E2D]/20 w-full" />
          <span className="bg-white px-3 text-[10px] text-[#71594D] font-bold uppercase tracking-wider absolute">
            {locale === "vi" ? "hoặc đăng nhập bằng email / SĐT" : "or sign in with email or phone"}
          </span>
        </div>

        {/* Sign In Form */}
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* Email or Phone */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
              {locale === "vi" ? "Email hoặc Số điện thoại" : "Email or Phone Number"}
            </label>
            <input
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={locale === "vi" ? "thachtrang@example.com hoặc 0774568612" : "thachtrang@example.com or 0774568612"}
              className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
            />
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
              {t.auth.passwordLabel}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#71594D] hover:text-[#4C0816] font-medium cursor-pointer"
              >
                {showPassword ? (locale === "vi" ? "Ẩn" : "Hide") : (locale === "vi" ? "Hiện" : "Show")}
              </button>
            </div>
          </div>

          {/* Utility Row: Remember Me & Prominent Forgot Password */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-[#7A3E2D] text-[#4C0816] focus:ring-[#4C0816]"
              />
              <span className="text-xs text-[#71594D] font-medium">
                {locale === "vi" ? "Ghi nhớ đăng nhập" : "Keep me signed in"}
              </span>
            </label>

            <Link
              href="/forgot-password"
              onClick={(e) => {
                e.preventDefault();
                setShowForgotPassword(true);
              }}
              className="text-xs text-[#4C0816] hover:text-[#280006] font-bold hover:underline transition-colors cursor-pointer"
            >
              {t.auth.forgotPasswordLink}
            </Link>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 py-3 px-6 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <span>{locale === "vi" ? "Đang đăng nhập..." : "Signing In..."}</span>
            ) : (
              <>
                <span>{t.auth.signInBtn}</span>
                <Icon name="arrow_forward" className="text-[16px]" />
              </>
            )}
          </button>
        </form>

        {/* Switch to Register & Guest options */}
        <div className="text-center pt-3 border-t border-[#7A3E2D]/15 space-y-2">
          <p className="text-xs text-[#71594D]">
            {t.auth.noAccountPrompt}{" "}
            <Link
              href={`/register${redirectPath !== "/home" ? `?redirect=${encodeURIComponent(redirectPath)}` : ""}`}
              className="font-bold text-[#4C0816] hover:underline"
            >
              {t.auth.registerBtn}
            </Link>
          </p>
          <div className="flex items-center justify-center gap-4 text-xs pt-1">
            <button
              type="button"
              onClick={handleContinueAsGuest}
              className="font-semibold text-[#71594D] hover:text-[#4C0816] underline cursor-pointer"
            >
              {locale === "vi" ? "Tiếp tục với tư cách Khách" : "Continue as Guest"}
            </button>
            <span className="text-[#7A3E2D]/30">•</span>
            <Link
              href="/home"
              className="font-semibold text-[#71594D] hover:text-[#4C0816] hover:underline"
            >
              {locale === "vi" ? "← Về trang chủ" : "← Back to Home"}
            </Link>
          </div>
          <p className="text-[10px] text-[#71594D]/70 pt-2">
            © 2026 CustomCakeAI. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
