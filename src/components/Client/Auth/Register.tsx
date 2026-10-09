"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore, MOCK_SAVED_ADDRESSES, getTodayFormattedDate } from "@/stores/authStore";
import Icon from "@/components/Common/Icon";

export default function RegisterView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get("redirect") || "/home";

  const { loginAsMember, continueAsGuest } = useAuthStore();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!fullName || !email || !phone || !password) {
      setError("Please complete all required fields.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please recheck.");
      return;
    }

    if (!acceptTerms) {
      setError("Please accept the Terms of Service to continue.");
      return;
    }

    setLoading(true);
    let resolvedDist = 2.1;
    let resolvedLat = 16.0396;
    let resolvedLng = 108.2178;
    let resolvedDistrict = "Hải Châu District, Da Nang City";

    if (streetAddress.trim()) {
      try {
        const res = await fetch(`/api/places?q=${encodeURIComponent(streetAddress.trim())}`);
        if (res.ok) {
          const data = await res.json();
          if (data.length > 0) {
            resolvedDist = data[0].distanceKm;
            resolvedLat = data[0].lat;
            resolvedLng = data[0].lng;
            resolvedDistrict = data[0].secondaryText || resolvedDistrict;
          }
        }
      } catch (err) {
        console.warn("Register address geocoding fallback:", err);
      }
    }

    loginAsMember({
      id: `CUST-${Date.now().toString().slice(-4)}`,
      name: fullName,
      email: email,
      phone: phone,
      memberSince: getTodayFormattedDate(),
      fixedAddress: {
        streetAddress: streetAddress || "45 Bạch Đằng, Thạch Thang, Hải Châu, Đà Nẵng",
        district: resolvedDistrict,
        city: "Đà Nẵng",
        notes: "",
      },
      savedAddresses: streetAddress
        ? [
            {
              id: `addr-${Date.now()}`,
              label: "Nhà riêng (Mặc định)",
              recipientName: fullName,
              phone: phone,
              streetAddress: streetAddress,
              district: resolvedDistrict,
              distanceKm: resolvedDist,
              lat: resolvedLat,
              lng: resolvedLng,
              isDefault: true,
            },
            ...MOCK_SAVED_ADDRESSES,
          ]
        : MOCK_SAVED_ADDRESSES,
    });
    setLoading(false);
    router.push(redirectPath);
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
            Haute Pâtisserie Membership
          </span>
          <h1 className="font-headline text-3xl font-bold text-[#4C0816]">
            Create Customer Account
          </h1>
          <p className="text-xs text-[#71594D]">
            Save bespoke 2D blueprints, track order history and auto-fill Da Nang delivery addresses.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 bg-[#BA1A1A]/10 border border-[#BA1A1A]/30 rounded-xl text-xs text-[#BA1A1A] font-semibold text-center">
            {error}
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Thạch Hoài Trang"
              className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                Email Address *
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
                Phone Number (Da Nang) *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0905 123 456"
                className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
              />
            </div>
          </div>

          {/* Delivery Address (Optional default) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
              Default Delivery Address (Da Nang - Optional)
            </label>
            <input
              type="text"
              value={streetAddress}
              onChange={(e) => setStreetAddress(e.target.value)}
              placeholder="e.g. 45 Bạch Đằng, Hải Châu, Đà Nẵng"
              className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                Password *
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                Confirm Password *
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm text-[#280006] outline-none transition-all"
              />
            </div>
          </div>

          <div className="pt-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded border-[#7A3E2D] text-[#4C0816] focus:ring-[#4C0816]"
              />
              <span className="text-xs text-[#71594D] leading-tight">
                I agree to the CustomCakeAI Terms of Service, Privacy Policy and fresh bakery fulfillment conditions.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2 mt-4 cursor-pointer"
          >
            {loading ? (
              <span>Creating Atelier Account...</span>
            ) : (
              <>
                <span>Complete Registration</span>
                <Icon name="arrow_forward" className="text-[16px]" />
              </>
            )}
          </button>
        </form>

        {/* Divider & Guest Customer Callout */}
        <div className="relative my-2">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#7A3E2D]/15" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="px-3 bg-white text-[#71594D] font-medium">or skip registration</span>
          </div>
        </div>

        {/* Continue as Guest Button */}
        <div className="text-center space-y-1">
          <button
            type="button"
            onClick={handleContinueAsGuest}
            className="text-xs font-bold text-[#71594D] hover:text-[#4C0816] transition-colors inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Continue as Guest Customer (No Account Required)</span>
            <Icon name="arrow_forward" className="text-[14px]" />
          </button>
          <p className="text-[10px] text-[#71594D]/80">
            * Note: Guest orders are ephemeral and will not be saved in purchase history after delivery or store pickup.
          </p>
        </div>

        <div className="text-center pt-2 border-t border-[#7A3E2D]/15">
          <p className="text-xs text-[#71594D]">
            Already have an account?{" "}
            <Link
              href={`/login${redirectPath !== "/home" ? `?redirect=${encodeURIComponent(redirectPath)}` : ""}`}
              className="font-bold text-[#4C0816] hover:underline"
            >
              Sign In Instead
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
