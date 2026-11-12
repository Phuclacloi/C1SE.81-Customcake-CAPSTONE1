"use client";

import React from "react";
import Link from "next/link";
import { Flame, Palette, Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-[#E8D5CE] shadow-xl flex flex-col items-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-[#4C0816]/10 text-[#4C0816] flex items-center justify-center font-bold text-2xl font-serif">
          404
        </div>
        
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#2D1612] tracking-tight">
            Atelier Page Not Found
          </h1>
          <p className="text-sm text-[#71594D] mt-2 leading-relaxed">
            The task board or station you were looking for is not at this address. Use the direct shortcuts below:
          </p>
        </div>

        <div className="w-full flex flex-col gap-2.5 pt-2">
          <Link
            href="/kitchen/board"
            className="w-full h-11 rounded-xl bg-[#4C0816] hover:bg-[#681827] text-white font-medium text-sm flex items-center justify-center gap-2 shadow-sm transition-all"
          >
            <Flame className="w-4 h-4 text-[#FFB4AB]" />
            Kitchen Task Board (/kitchen/board)
          </Link>

          <Link
            href="/decorator/board"
            className="w-full h-11 rounded-xl bg-[#FFF0ED] hover:bg-[#FFE3DE] text-[#4C0816] border border-[#E8D5CE] font-medium text-sm flex items-center justify-center gap-2 transition-all"
          >
            <Palette className="w-4 h-4 text-[#4C0816]" />
            Decor & QA Board (/decorator/board)
          </Link>

          <Link
            href="/home"
            className="w-full h-10 rounded-xl hover:bg-[#F5EAE5] text-[#71594D] font-medium text-xs flex items-center justify-center gap-1.5 transition-all mt-1"
          >
            <Home className="w-3.5 h-3.5" />
            Back to Customer Home
          </Link>
        </div>
      </div>
    </div>
  );
}
