"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/Common/Icon";
import { useClientTranslation } from "@/i18n/useClientTranslation";

const STUDIO_ACTIVE_JOB_KEY = "cakeai_studio_active_job_v1";
const STUDIO_STATE_KEY = "cakeai_studio_state_v1";

interface ActiveJobSnapshot {
  jobId: string;
  kind: "form" | "sketch";
  startedAt: number;
  creationMode?: "FORM_SPECS" | "PROMPT_VOICE" | "SKETCH_CANVAS";
  tiers?: 1 | 2;
  sizeCm?: number;
  spongeFlavorName?: string;
  frostingColorName?: string;
  letteringText?: string;
  promptText?: string;
  occasion?: string;
}

type BannerStatus = "idle" | "processing" | "ready" | "error";

const STAFF_PREFIXES = ["/admin", "/sales", "/kitchen", "/decorator", "/login", "/register"];

export default function StudioJobFloatingBanner() {
  const pathname = usePathname();
  const { locale } = useClientTranslation();

  const [status, setStatus] = useState<BannerStatus>("idle");
  const [progress, setProgress] = useState(30);
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [dismissed, setDismissed] = useState(false);

  const isHiddenRoute =
    !pathname ||
    pathname.startsWith("/studio") ||
    STAFF_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  const handleDismiss = useCallback(() => {
    setDismissed(true);
    setStatus("idle");
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || isHiddenRoute) {
      return;
    }

    let job: ActiveJobSnapshot | null = null;
    try {
      const raw = window.sessionStorage.getItem(STUDIO_ACTIVE_JOB_KEY);
      if (raw) job = JSON.parse(raw);
    } catch {
      job = null;
    }

    if (!job?.jobId || Date.now() - Number(job.startedAt || 0) > 5 * 60 * 1000) {
      return;
    }

    setDismissed(false);
    setStatus("processing");
    const elapsedSec = Math.max(0, Math.round((Date.now() - Number(job.startedAt || Date.now())) / 1000));
    setProgress(Math.min(84, 28 + elapsedSec * 3));

    let cancelled = false;
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

    const progressTimer = window.setInterval(() => {
      setProgress((prev) => (prev < 88 ? prev + 2 : prev));
    }, 1800);

    const pollOnce = async () => {
      if (cancelled || !job) return;
      try {
        const resp = await fetch(`${apiBase}/client/studio/jobs/${job.jobId}`, {
          method: "GET",
          cache: "no-store",
        });

        if (cancelled) return;

        if (resp.status === 404) {
          window.sessionStorage.removeItem(STUDIO_ACTIVE_JOB_KEY);
          setStatus("idle");
          return;
        }

        const payload = await resp.json().catch(() => null);
        const info = payload?.data;
        if (!info) return;

        if (info.job_status === "CANCELLED") {
          window.sessionStorage.removeItem(STUDIO_ACTIVE_JOB_KEY);
          setStatus("idle");
          return;
        }

        if (info.job_status === "DONE") {
          window.clearInterval(progressTimer);
          window.sessionStorage.removeItem(STUDIO_ACTIVE_JOB_KEY);

          const httpStatus = Number(info.http_status) || 200;
          const resJson = info.result;
          const rawConcepts = resJson?.data?.concepts;

          if (
            httpStatus >= 200 &&
            httpStatus < 300 &&
            resJson?.status !== 0 &&
            Array.isArray(rawConcepts) &&
            rawConcepts.length > 0 &&
            rawConcepts[0]?.concept_img_url
          ) {
            const mappedConcepts = rawConcepts.map((c: any, idx: number) => ({
              id: c.id ?? idx + 1,
              title: c.title,
              structure: c.structure,
              frostingStyle: c.frosting_style,
              topper: c.topper,
              imgUrl: c.concept_img_url,
              cakePrice: c.cake_price_estimate,
              tag: c.tag || (job?.kind === "sketch" ? "2D Canvas Sketch" : "Bespoke Concept"),
            }));

            try {
              window.sessionStorage.setItem(
                STUDIO_STATE_KEY,
                JSON.stringify({
                  stage: "CHOOSE_CONCEPT",
                  creationMode: job.creationMode || (job.kind === "sketch" ? "SKETCH_CANVAS" : "FORM_SPECS"),
                  concepts: mappedConcepts,
                  chosenConcept: mappedConcepts[0],
                  savedBlueprintId: resJson.data?.blueprint_id || null,
                  selectedTiers: job.tiers || 1,
                  selectedSizeCm: job.sizeCm || 20,
                  spongeId: job.spongeFlavorName || "sp-vani",
                  frostingColorName: job.frostingColorName || "Butter Cream",
                  letteringText: job.letteringText || "",
                  promptText: job.promptText || "",
                  selectedOccasion: job.occasion || "Birthday",
                  savedAt: Date.now(),
                })
              );
            } catch {
              // ignore quota errors
            }

            setPreviewImg(mappedConcepts[0].imgUrl);
            setPreviewTitle(mappedConcepts[0].title || "");
            setProgress(100);
            setStatus("ready");
          } else {
            setErrorMsg(
              resJson?.message ||
                (locale === "vi"
                  ? "Chưa thể hoàn tất mẫu bánh lúc này. Bấm để quay lại Studio."
                  : "Unable to complete your cake design right now. Tap to return to Studio.")
            );
            setStatus("error");
          }
        }
      } catch {
        // transient network error; retry on next tick
      }
    };

    pollOnce();
    const pollTimer = window.setInterval(pollOnce, 2000);

    return () => {
      cancelled = true;
      window.clearInterval(progressTimer);
      window.clearInterval(pollTimer);
    };
  }, [pathname, isHiddenRoute, locale]);

  if (isHiddenRoute || dismissed || status === "idle") {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-sm animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      {status === "processing" && (
        <div className="rounded-2xl bg-[#FFF8F4]/95 backdrop-blur-md border-[1.5px] border-[#7A3E2D]/30 shadow-2xl p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-[#FFF8F4] flex items-center justify-center shrink-0 shadow-sm">
                <Icon
                  name="bakery_dining"
                  className="text-[20px] text-[#C9A45C] animate-pulse"
                />
              </div>
              <div className="min-w-0">
                <p className="font-headline text-sm font-bold text-[#280006] truncate">
                  {locale === "vi"
                    ? "Đang hoàn thiện mẫu bánh..."
                    : "Crafting Your Cake Design..."}
                </p>
                <p className="text-[11px] text-[#544243] leading-snug mt-0.5">
                  {locale === "vi"
                    ? "Bạn cứ thoải mái xem Menu, xong tiệm sẽ báo ngay."
                    : "Browse freely — we'll notify you as soon as it's ready."}
                </p>
              </div>
            </div>
            <Link
              href="/studio"
              className="shrink-0 text-[11px] font-bold text-[#4C0816] hover:underline pt-0.5"
            >
              {locale === "vi" ? "Xem" : "View"}
            </Link>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#fddccc] overflow-hidden">
            <div
              className="h-full bg-[#4C0816] rounded-full transition-all duration-700 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {status === "ready" && (
        <div className="rounded-2xl bg-[#4C0816] text-white border border-[#C9A45C]/50 shadow-2xl p-4 flex items-center gap-3.5">
          {previewImg ? (
            <img
              src={previewImg}
              alt={previewTitle || "Custom cake design preview"}
              className="w-12 h-12 rounded-xl object-cover border border-[#C9A45C]/60 shrink-0 bg-[#FFF8F4]"
            />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-[#280006] flex items-center justify-center shrink-0">
              <Icon name="check_circle" className="text-[24px] text-[#C9A45C]" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="font-headline text-sm font-bold text-[#FFF8F4] truncate">
              {locale === "vi"
                ? "Mẫu bánh thiết kế đã sẵn sàng!"
                : "Your Cake Design Is Ready!"}
            </p>
            {previewTitle && (
              <p className="text-[11px] text-[#fddccc] truncate mt-0.5">{previewTitle}</p>
            )}
            <div className="mt-2 flex items-center gap-2">
              <Link
                href="/studio"
                onClick={() => setStatus("idle")}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#C9A45C] hover:bg-[#d8b56f] text-[#280006] text-xs font-bold transition-colors"
              >
                <span>{locale === "vi" ? "Xem mẫu ngay" : "View Design"}</span>
                <Icon name="arrow_forward" className="text-[14px]" />
              </Link>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={locale === "vi" ? "Đóng thông báo" : "Dismiss notice"}
            className="self-start p-1 rounded-full text-[#fddccc]/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Icon name="close" className="text-[16px]" />
          </button>
        </div>
      )}

      {status === "error" && (
        <div className="rounded-2xl bg-[#FFF8F4] border-[1.5px] border-[#7A3E2D]/35 shadow-2xl p-4 flex items-start gap-3">
          <Icon name="info" className="text-[20px] text-[#4C0816] shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-headline text-xs font-bold text-[#280006]">
              {locale === "vi" ? "Thông báo từ Studio" : "Studio Notice"}
            </p>
            <p className="text-[11px] text-[#544243] leading-snug mt-0.5 line-clamp-2">
              {errorMsg}
            </p>
            <Link
              href="/studio"
              onClick={() => setStatus("idle")}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4C0816] hover:underline mt-1.5"
            >
              <span>{locale === "vi" ? "Quay lại Studio" : "Return to Studio"}</span>
              <Icon name="arrow_forward" className="text-[13px]" />
            </Link>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={locale === "vi" ? "Đóng thông báo" : "Dismiss notice"}
            className="p-1 rounded-full text-[#71594D] hover:text-[#280006] cursor-pointer"
          >
            <Icon name="close" className="text-[16px]" />
          </button>
        </div>
      )}
    </div>
  );
}
