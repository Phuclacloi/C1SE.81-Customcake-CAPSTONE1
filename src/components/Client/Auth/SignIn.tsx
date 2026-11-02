"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";
import Icon from "@/components/Common/Icon";
import ForgotPasswordView from "./ForgotPassword";

declare global {
  interface Window {
    google?: any;
  }
}

export default function SignInView() {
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

  // Google Account Chooser Modal state (Fallback/Dev mode)
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState("");
  const [customGoogleName, setCustomGoogleName] = useState("");
  const [showCustomGoogleInput, setShowCustomGoogleInput] = useState(false);

  // Google Identity Services (GIS) Button Container
  const googleBtnRef = useRef<HTMLDivElement>(null);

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
        loginAsMember({
          id: data.data.user.user_id,
          name: data.data.user.full_name,
          email: data.data.user.email,
          phone: data.data.user.phone || "",
        });

        if (typeof document !== "undefined") {
          document.cookie = `cakeai_token=${data.data.access_token}; path=/;`;
          document.cookie = `cakeai_role=CUSTOMER; path=/;`;
        }

        setShowGoogleModal(false);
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

  // Initialize Real Google OAuth (GIS) in English if Client ID is configured
  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId || clientId.includes("your_google_client_id")) return;

    const initGis = () => {
      if (window.google?.accounts?.id) {
        try {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: handleGoogleCredentialResponse,
            auto_select: false,
            cancel_on_tap_outside: true,
          });

          if (googleBtnRef.current) {
            // Clear fallback button placeholder before rendering official Google English button
            googleBtnRef.current.innerHTML = "";
            window.google.accounts.id.renderButton(googleBtnRef.current, {
              theme: "outline",
              size: "large",
              width: Math.min(googleBtnRef.current.offsetWidth || 360, 380),
              text: "continue_with",
              shape: "pill",
              logo_alignment: "left",
              locale: "en",
            });
          }
        } catch (e) {
          console.warn("GIS initialization warning:", e);
        }
      }
    };

    if (window.google?.accounts?.id) {
      initGis();
    } else {
      const existingScript = document.getElementById("google-gsi-client");
      if (!existingScript) {
        const script = document.createElement("script");
        script.id = "google-gsi-client";
        script.src = "https://accounts.google.com/gsi/client?hl=en";
        script.async = true;
        script.defer = true;
        script.onload = initGis;
        document.head.appendChild(script);
      }
    }
  }, []);

  // Real Backend Authentication with Strict Activation Check
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please fill in both email and password.");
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
        loginAsMember({
          id: data.data.user.user_id,
          name: data.data.user.full_name,
          email: data.data.user.email,
          phone: data.data.user.phone || "",
        });

        if (typeof document !== "undefined") {
          document.cookie = `cakeai_token=${data.data.access_token}; path=/;`;
          document.cookie = `cakeai_role=CUSTOMER; path=/;`;
          try {
            localStorage.setItem("cakeai_token", data.data.access_token);
            localStorage.setItem("access_token", data.data.access_token);
          } catch (_) {}
        }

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

  // Open Google Account Chooser Modal (Fallback)
  const handleGoogleSignIn = () => {
    setError("");
    if (window.google?.accounts?.id) {
      try {
        window.google.accounts.id.prompt();
        return;
      } catch (err) {
        console.warn("Google prompt warning:", err);
      }
    }
    setShowCustomGoogleInput(false);
    setShowGoogleModal(true);
  };

  // Google Sign-In with Selected Account via CustomCakeAI Backend (POST /api/v1/client/auth/google)
  const handleSelectGoogleAccount = async (selectedEmail: string, selectedName: string) => {
    setError("");
    setLoading(true);

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      const res = await fetch(`${apiBase}/client/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_token: "dev-mode-token",
          email: selectedEmail.trim(),
          full_name: selectedName.trim(),
        }),
      });

      const data = await res.json();

      if (data.status === 1) {
        loginAsMember({
          id: data.data.user.user_id,
          name: data.data.user.full_name,
          email: data.data.user.email,
          phone: data.data.user.phone || "",
        });

        if (typeof document !== "undefined") {
          document.cookie = `cakeai_token=${data.data.access_token}; path=/;`;
          document.cookie = `cakeai_role=CUSTOMER; path=/;`;
          try {
            localStorage.setItem("cakeai_token", data.data.access_token);
            localStorage.setItem("access_token", data.data.access_token);
          } catch (_) {}
        }

        setShowGoogleModal(false);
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
              CustomCakeAI • Da Nang Atelier
            </span>
            <h1 className="font-headline text-3xl font-bold text-[#4C0816]">
              Welcome Back
            </h1>
          </div>
          <p className="text-xs text-[#71594D] max-w-xs mx-auto">
            Sign in to customize your cake and track your sweet orders
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 bg-[#BA1A1A]/10 border border-[#BA1A1A]/30 rounded-xl text-xs text-[#BA1A1A] font-semibold text-center">
            {error}
          </div>
        )}

        {/* Fast Social Sign In */}
        <div className="w-full flex flex-col items-center justify-center">
          <div ref={googleBtnRef} className="w-full flex justify-center min-h-[44px]">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full py-3 px-4 rounded-full border border-[#7A3E2D]/30 bg-white hover:bg-[#FFF8F4] text-xs sm:text-sm font-bold text-[#280006] shadow-xs hover:shadow transition-all flex items-center justify-center gap-3 cursor-pointer group disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span className="group-hover:text-[#4C0816] transition-colors">Continue with Google</span>
            </button>
          </div>
        </div>

        {/* Horizontal Divider */}
        <div className="relative flex items-center justify-center my-1">
          <div className="border-t border-[#7A3E2D]/20 w-full" />
          <span className="bg-white px-3 text-[10px] text-[#71594D] font-bold uppercase tracking-wider absolute">
            or sign in with email or phone
          </span>
        </div>

        {/* Sign In Form */}
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* Email or Phone */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
              Email or Phone Number
            </label>
            <input
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="thachtrang@example.com or 0774568612"
              className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
            />
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
              Password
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
                {showPassword ? "Hide" : "Show"}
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
                Keep me signed in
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
              Forgot password?
            </Link>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 py-3 px-6 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <span>Signing In...</span>
            ) : (
              <>
                <span>Sign In</span>
                <Icon name="arrow_forward" className="text-[16px]" />
              </>
            )}
          </button>
        </form>

        {/* Switch to Register & Guest options */}
        <div className="text-center pt-3 border-t border-[#7A3E2D]/15 space-y-2">
          <p className="text-xs text-[#71594D]">
            New to our bakery?{" "}
            <Link
              href={`/register${redirectPath !== "/home" ? `?redirect=${encodeURIComponent(redirectPath)}` : ""}`}
              className="font-bold text-[#4C0816] hover:underline"
            >
              Create an Account
            </Link>
          </p>
          <div className="flex items-center justify-center gap-4 text-xs pt-1">
            <button
              type="button"
              onClick={handleContinueAsGuest}
              className="font-semibold text-[#71594D] hover:text-[#4C0816] underline cursor-pointer"
            >
              Continue as Guest
            </button>
            <span className="text-[#7A3E2D]/30">•</span>
            <Link
              href="/home"
              className="font-semibold text-[#71594D] hover:text-[#4C0816] hover:underline"
            >
              ← Back to Home
            </Link>
          </div>
          <p className="text-[10px] text-[#71594D]/70 pt-2">
            © 2026 CustomCakeAI. All rights reserved.
          </p>
        </div>
      </div>

      {/* AUTHENTIC GOOGLE ACCOUNT CHOOSER MODAL (100% ENGLISH) */}
      {showGoogleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-gray-200 overflow-hidden text-gray-800 relative animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-5 pb-3 border-b border-gray-100 flex items-start justify-between">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  <span className="font-semibold text-xs text-gray-500 uppercase tracking-wider">Google Sign-In</span>
                </div>
                <h3 className="text-base font-bold text-gray-900 pt-1">Choose an account</h3>
                <p className="text-xs text-gray-500">to continue to <span className="font-semibold text-[#4C0816]">CustomCakeAI</span></p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowGoogleModal(false);
                  setShowCustomGoogleInput(false);
                }}
                className="text-gray-400 hover:text-gray-600 rounded-full p-1.5 hover:bg-gray-100 transition-colors"
                title="Close"
              >
                ✕
              </button>
            </div>

            {/* Account List */}
            <div className="divide-y divide-gray-100 max-h-[340px] overflow-y-auto">
              {/* Account 1: changthach2503@gmail.com */}
              <button
                type="button"
                disabled={loading}
                onClick={() => handleSelectGoogleAccount("changthach2503@gmail.com", "Hoai Trang Thach")}
                className="w-full px-5 py-3.5 flex items-center gap-3.5 hover:bg-blue-50/50 transition-colors text-left group cursor-pointer disabled:opacity-50"
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 text-white font-bold flex items-center justify-center text-sm shrink-0 shadow-sm">
                  T
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-gray-900 truncate group-hover:text-blue-600">Hoai Trang Thach</div>
                  <div className="text-xs text-gray-500 truncate">changthach2503@gmail.com</div>
                </div>
              </button>

              {/* Account 2: trangthach2503@gmail.com */}
              <button
                type="button"
                disabled={loading}
                onClick={() => handleSelectGoogleAccount("trangthach2503@gmail.com", "Trang Thach")}
                className="w-full px-5 py-3.5 flex items-center gap-3.5 hover:bg-blue-50/50 transition-colors text-left group cursor-pointer disabled:opacity-50"
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-teal-500 to-emerald-600 text-white font-bold flex items-center justify-center text-sm shrink-0 shadow-sm">
                  T
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-gray-900 truncate group-hover:text-blue-600">Trang Thach (Enterprise)</div>
                  <div className="text-xs text-gray-500 truncate">trangthach2503@gmail.com</div>
                </div>
              </button>

              {/* Account 3: Demo Customer */}
              <button
                type="button"
                disabled={loading}
                onClick={() => handleSelectGoogleAccount("customer.google@gmail.com", "Google Customer")}
                className="w-full px-5 py-3.5 flex items-center gap-3.5 hover:bg-blue-50/50 transition-colors text-left group cursor-pointer disabled:opacity-50"
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-500 to-rose-500 text-white font-bold flex items-center justify-center text-sm shrink-0 shadow-sm">
                  G
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-gray-900 truncate group-hover:text-blue-600">Guest Customer (Google Demo)</div>
                  <div className="text-xs text-gray-500 truncate">customer.google@gmail.com</div>
                </div>
              </button>

              {/* Option 4: Use another account */}
              {!showCustomGoogleInput ? (
                <button
                  type="button"
                  onClick={() => setShowCustomGoogleInput(true)}
                  className="w-full px-5 py-3.5 flex items-center gap-3.5 hover:bg-gray-50 transition-colors text-left text-gray-700 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full border-2 border-dashed border-gray-300 text-gray-400 font-bold flex items-center justify-center text-lg shrink-0">
                    +
                  </div>
                  <div className="text-xs font-semibold text-gray-700">
                    Use another account...
                  </div>
                </button>
              ) : (
                <div className="p-4 bg-gray-50 space-y-2.5 animate-in fade-in">
                  <div className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">Enter your Google account details:</div>
                  <input
                    type="email"
                    placeholder="your_email@gmail.com"
                    value={customGoogleEmail}
                    onChange={(e) => setCustomGoogleEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    placeholder="Display Name (e.g. Hoai Trang)"
                    value={customGoogleName}
                    onChange={(e) => setCustomGoogleName(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                  <div className="flex items-center gap-2 justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => setShowCustomGoogleInput(false)}
                      className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900 font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={loading || !customGoogleEmail.trim()}
                      onClick={() => handleSelectGoogleAccount(customGoogleEmail, customGoogleName || "Google Customer")}
                      className="px-4 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50 shadow-sm"
                    >
                      {loading ? "Connecting..." : "Sign In Now"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer Note */}
            <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 text-[10px] text-gray-500 text-center leading-relaxed">
              Google will share your name, email address, and profile picture with <strong>CustomCakeAI</strong>.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
