"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";

export default function SignInView() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please fill in both email and password.");
      return;
    }

    setLoading(true);
    // Simulate authentication
    setTimeout(() => {
      login({
        id: "cust-01",
        name: email.split("@")[0] || "Valued Customer",
        email: email,
        phone: "0905123456",
      });
      document.cookie = "cakeai_role=CUSTOMER; path=/;";
      document.cookie = "cakeai_token=mock-cust-token; path=/;";
      setLoading(false);
      router.push("/home");
    }, 600);
  };

  return (
    <div className="min-h-[calc(100vh-160px)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[#FFF8F4]">
      {/* Container Card */}
      <div className="w-full max-w-md bg-white rounded-3xl p-8 sm:p-10 border-2 border-[#7A3E2D]/20 shadow-xl space-y-8 relative overflow-hidden">
        {/* Subtle Decorative Accent */}
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-[#EDCDBE]/40 rounded-full blur-2xl pointer-events-none"></div>

        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#4C0816] text-white text-xl shadow-md">
            🎂
          </div>
          <h1 className="font-headline text-3xl font-bold text-[#4C0816]">
            Welcome Back
          </h1>
          <p className="text-xs text-[#71594D]">
            Sign in to access your saved cake blueprints and live order tracking.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 bg-[#BA1A1A]/10 border border-[#BA1A1A]/30 rounded-xl text-xs text-[#BA1A1A] font-semibold text-center">
            {error}
          </div>
        )}

        {/* Sign In Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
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
              placeholder="customer@customcake.vn"
              className="w-full px-4 py-3 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
            />
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs text-[#4C0816] hover:underline font-semibold"
              >
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#71594D] hover:text-[#4C0816] font-medium"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {/* Remember Me */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-[#7A3E2D] text-[#4C0816] focus:ring-[#4C0816]"
              />
              <span className="text-xs text-[#71594D] font-medium">Keep me signed in</span>
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? (
              <span>Authenticating...</span>
            ) : (
              <>
                <span>Sign In to Atelier</span>
                <span>➔</span>
              </>
            )}
          </button>
        </form>

        {/* Switch to Register */}
        <div className="text-center pt-2 border-t border-[#7A3E2D]/15">
          <p className="text-xs text-[#71594D]">
            New to CustomCakeAI?{" "}
            <Link
              href="/register"
              className="font-bold text-[#4C0816] hover:underline"
            >
              Create an Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
