"use client";

import React, { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordView() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSent(true);
    }, 600);
  };

  return (
    <div className="min-h-[calc(100vh-160px)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[#FFF8F4]">
      <div className="w-full max-w-md bg-white rounded-3xl p-8 sm:p-10 border-2 border-[#7A3E2D]/20 shadow-xl space-y-6 relative overflow-hidden">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#EDCDBE] text-[#4C0816] text-xl font-bold">
            🔑
          </div>
          <h1 className="font-headline text-3xl font-bold text-[#4C0816]">
            Password Recovery
          </h1>
          <p className="text-xs text-[#71594D]">
            Enter your registered email and we will send a password reset verification code.
          </p>
        </div>

        {sent ? (
          <div className="bg-[#52643E]/10 border border-[#52643E]/30 rounded-2xl p-6 text-center space-y-3">
            <span className="text-3xl">✉️</span>
            <h2 className="font-bold text-sm text-[#52643E]">Reset Link Dispatched</h2>
            <p className="text-xs text-[#71594D]">
              We have sent instructions to <strong className="text-[#280006]">{email}</strong>. Please check your inbox and spam folder.
            </p>
            <Link
              href="/login"
              className="inline-block mt-2 px-5 py-2.5 rounded-full bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006]"
            >
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                Registered Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@customcake.vn"
                className="w-full px-4 py-3 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? "Sending Code..." : "Send Reset Link ➔"}
            </button>

            <div className="text-center pt-2">
              <Link href="/login" className="text-xs text-[#4C0816] font-semibold hover:underline">
                ← Return to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
