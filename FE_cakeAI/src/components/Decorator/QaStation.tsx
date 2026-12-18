"use client";

import React, { useState, useEffect, useRef } from "react";
import { decoratorService, CakeDetailData } from "@/services/decoratorService";
import {
  useStaffAuthStore,
  getStaffAuthToken,
  getStaffHomeByRole,
} from "@/stores/staffAuthStore";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  PhotoCamera,
  Close,
  CheckCircle,
  Warning,
  Cake,
  Schedule,
} from "@/components/Decorator/Icons";
import {
  ArrowLeft,
  RotateCw,
  ZoomIn,
  Send,
  Flag,
  ArrowRight,
  Package,
  Layers,
  Warehouse,
  User,
} from "lucide-react";
import { removeVietnameseTones } from "@/components/Shared/Kanban";

interface QaStationProps {
  orderId?: string;
}

function formatDueBadge(iso?: string | null): string {
  if (!iso) return "Scheduled Today";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export default function QaStation({ orderId = "CC-2609-881" }: QaStationProps) {
  const router = useRouter();
  const currentStaff = useStaffAuthStore((s) => s.currentStaff);
  const [authorized, setAuthorized] = useState(false);

  const [activeOrderId, setActiveOrderId] = useState<string>(orderId);
  const [availableTasks, setAvailableTasks] = useState<any[]>([]);
  const [cakeDetail, setCakeDetail] = useState<CakeDetailData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef1 = useRef<HTMLInputElement>(null);
  const fileInputRef2 = useRef<HTMLInputElement>(null);
  const file1Ref = useRef<File | null>(null);
  const file2Ref = useRef<File | null>(null);
  const upload1PromiseRef = useRef<Promise<string | null> | null>(null);
  const upload2PromiseRef = useRef<Promise<string | null> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isUploading1, setIsUploading1] = useState(false);
  const [isUploading2, setIsUploading2] = useState(false);

  const [photo1Url, setPhoto1Url] = useState("");
  const [photo2Url, setPhoto2Url] = useState("");
  const [photo1Meta, setPhoto1Meta] = useState("");
  const [photo2Meta, setPhoto2Meta] = useState("");

  useEffect(() => {
    const token = getStaffAuthToken();
    const role = (currentStaff?.role || localStorage.getItem("staff_role") || "").toUpperCase();
    if (!token || !role) {
      setAuthorized(false);
      router.replace("/staff/login");
      return;
    }
    if (role !== "DECORATOR") {
      setAuthorized(false);
      router.replace(getStaffHomeByRole(role));
      return;
    }
    setAuthorized(true);
  }, [currentStaff, router]);
  const [zoomTarget, setZoomTarget] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [issueCategory, setIssueCategory] = useState(
    "Color Mismatch / Tier Surface Imperfection"
  );
  const [issueDescription, setIssueDescription] = useState("");
  const [handoverNote, setHandoverNote] = useState(
    "Topper secured with food-safe dowel; handle upright. Presentation box sealed for handover."
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadDetail = async () => {
      setIsLoading(true);
      try {
        // Fetch active tasks from DB to support direct /decorator/qa navigation
        const tasks = await decoratorService.fetchTasks();
        if (mounted && tasks && tasks.length > 0) {
          setAvailableTasks(tasks);
        }

        let targetId = activeOrderId;
        let data = await decoratorService.fetchCakeDetail(targetId);

        // If targetId not found directly in DB, fallback to the first active decorator task
        if (!data && tasks && tasks.length > 0) {
          targetId = tasks[0].id;
          setActiveOrderId(targetId);
          data = await decoratorService.fetchCakeDetail(targetId);
        }

        if (mounted && data) {
          setCakeDetail(data);
          const p1 = data.cake_pic && !data.cake_pic.includes("aida-public") ? data.cake_pic : "";
          const p2 = data.box_pic && !data.box_pic.includes("aida-public") ? data.box_pic : "";
          setPhoto1Url(p1);
          setPhoto2Url(p2);
          setPhoto1Meta(p1 ? "Saved in QA Inspection Repository" : "");
          setPhoto2Meta(p2 ? "Saved in QA Inspection Repository" : "");
        }
      } catch (err) {
        console.warn("[QaStation] Error loading cake detail:", err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    loadDetail();
    return () => {
      mounted = false;
    };
  }, [activeOrderId]);

  const compressQaImage = async (rawFile: File): Promise<File> => {
    // Fast client-side resize/JPEG compression (max 1280px, ~150KB) so upload + confirm finish in <0.5s
    if (!rawFile.type.startsWith("image/") || rawFile.size <= 350 * 1024) {
      return rawFile;
    }
    try {
      const bitmapUrl = URL.createObjectURL(rawFile);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = bitmapUrl;
        });
        const maxSide = 1280;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) return rawFile;
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", 0.82)
        );
        if (!blob) return rawFile;
        const baseName = (rawFile.name || "qa_photo").replace(/\.[^.]+$/, "");
        return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
      } finally {
        URL.revokeObjectURL(bitmapUrl);
      }
    } catch {
      return rawFile;
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, photoNumber: 1 | 2) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    const localUrl = URL.createObjectURL(rawFile);
    const nowLabel = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    if (photoNumber === 1) {
      setPhoto1Url(localUrl);
      setPhoto1Meta(`Preparing photo 1 • ${nowLabel}`);
      setIsUploading1(true);
    } else {
      setPhoto2Url(localUrl);
      setPhoto2Meta(`Preparing photo 2 • ${nowLabel}`);
      setIsUploading2(true);
    }

    const uploadTask = (async (): Promise<string | null> => {
      try {
        const optimizedFile = await compressQaImage(rawFile);
        if (photoNumber === 1) file1Ref.current = optimizedFile;
        else file2Ref.current = optimizedFile;

        const sizeKb = Math.max(1, Math.round(optimizedFile.size / 1024));
        const uploadRes = await decoratorService.uploadQaPhoto(optimizedFile);
        if (uploadRes.success && uploadRes.url) {
          if (photoNumber === 1) {
            setPhoto1Url(uploadRes.url);
            setPhoto1Meta(`Uploaded: ${nowLabel} • ${sizeKb} KB`);
          } else {
            setPhoto2Url(uploadRes.url);
            setPhoto2Meta(`Uploaded: ${nowLabel} • ${sizeKb} KB`);
          }
          showToast(`Photo ${photoNumber} uploaded (${sizeKb} KB)`);
          return uploadRes.url;
        }
        // Fallback to compressed base64 dataURL (~150KB) only if upload endpoint failed
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve((reader.result as string) || localUrl);
          reader.onerror = () => resolve(localUrl);
          reader.readAsDataURL(optimizedFile);
        });
        if (photoNumber === 1) {
          setPhoto1Url(dataUrl);
          setPhoto1Meta(`Ready: ${nowLabel} • ${sizeKb} KB`);
        } else {
          setPhoto2Url(dataUrl);
          setPhoto2Meta(`Ready: ${nowLabel} • ${sizeKb} KB`);
        }
        return dataUrl;
      } finally {
        if (photoNumber === 1) setIsUploading1(false);
        else setIsUploading2(false);
      }
    })();

    if (photoNumber === 1) upload1PromiseRef.current = uploadTask;
    else upload2PromiseRef.current = uploadTask;
    await uploadTask;
  };

  const showToast = (msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 2600);
  };

  const handleRetake = (photoNumber: number) => {
    if (photoNumber === 1) {
      fileInputRef1.current?.click();
    } else {
      fileInputRef2.current?.click();
    }
  };

  const resolveImagePayload = async (
    url: string,
    file: File | null,
    pendingUpload: Promise<string | null> | null
  ): Promise<string> => {
    if (pendingUpload) {
      const resolved = await pendingUpload;
      if (resolved && !resolved.startsWith("blob:")) return resolved;
    }
    if (!url.startsWith("blob:")) return url;
    if (file) {
      const up = await decoratorService.uploadQaPhoto(file);
      if (up.success && up.url) return up.url;
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve((reader.result as string) || url);
        reader.onerror = () => resolve(url);
        reader.readAsDataURL(file);
      });
    }
    return url;
  };

  const handleConfirmAndHandoff = async () => {
    if (isSubmitting) return;
    if (!photo1Url || !photo2Url) {
      showToast("Please upload both mandatory QA photos before confirming handoff.");
      return;
    }
    setIsSubmitting(true);
    showToast("Saving QA photos...");
    const targetTaskId = cakeDetail?.production_task_id || activeOrderId || orderId;

    try {
      const [finalPhoto1, finalPhoto2] = await Promise.all([
        resolveImagePayload(photo1Url, file1Ref.current, upload1PromiseRef.current),
        resolveImagePayload(photo2Url, file2Ref.current, upload2PromiseRef.current),
      ]);

      const res = await decoratorService.submitQaInspection({
        taskId: targetTaskId,
        cakePicUrl: finalPhoto1,
        boxPicUrl: finalPhoto2,
        notes: handoverNote,
      });
      if (res.success) {
        showToast("QA completed! Redirecting to Decor Board...");
        setTimeout(() => {
          router.push("/decorator/board");
        }, 350);
      } else {
        showToast("Notice: " + res.message);
        setIsSubmitting(false);
      }
    } catch (err: any) {
      showToast("Error: " + (err?.message || "Unable to submit data"));
      setIsSubmitting(false);
    }
  };

  const staffName = currentStaff?.fullName || "Tran Thi Mai";
  const staffRoleCode = currentStaff?.roleCode || "NV-DECOR";
  const staffCode = currentStaff?.staffCode || "NV-DECOR-01";
  const staffInitials = staffName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4] text-[#4C0816] text-xs font-bold">
        Verifying Decorator Workstation Authorization...
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#FFF8F4] font-sans text-[#1D1B19] flex flex-col">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#280006] text-[#FFF8F4] px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-[#C9A45C]">
          <CheckCircle className="w-5 h-5 text-[#C9A45C]" />
          <span className="text-sm font-bold">{toastMessage}</span>
        </div>
      )}

      {/* TOP HEADER: Context & Station Identity */}
      <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#7A3E2D]/20 shadow-sm">
        <div className="h-16 w-full max-w-7xl mx-auto px-4 sm:px-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/decorator/board"
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#71594D] hover:text-[#4C0816] transition-colors py-1.5 px-3 rounded-lg hover:bg-[#F3EDE9]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Decor Board</span>
            </Link>
            <div className="h-4 w-px bg-[#7A3E2D]/20 hidden sm:block"></div>
            <div className="hidden sm:flex items-center gap-2 text-[#71594D] text-xs font-bold uppercase tracking-wider">
              <Warehouse className="w-4 h-4 text-[#7A3E2D]" />
              <span>Decoration Workshop • Bay 2 (Station D-02)</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 bg-[#F9F2EE] py-1.5 px-3.5 rounded-full text-[#71594D] text-xs font-bold border border-[#7A3E2D]/15">
              <span className="w-2 h-2 rounded-full bg-[#2D6A4F] animate-pulse"></span>
              <span>
                {staffName} [{staffRoleCode}] • ID #{staffCode}
              </span>
            </div>
            <div className="w-8 h-8 rounded-full bg-[#280006] text-[#FFDEA4] flex items-center justify-center font-bold text-xs shadow-sm">
              {staffInitials}
            </div>
          </div>
        </div>
      </header>

      {/* MAIN VIEWPORT CONTAINER */}
      <main className="w-full flex-1 p-4 sm:p-6 lg:p-8 flex flex-col items-center">
        {/* Hidden Camera File Inputs for Dual Photo Capture */}
        <input
          ref={fileInputRef1}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFileChange(e, 1)}
        />
        <input
          ref={fileInputRef2}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFileChange(e, 2)}
        />
        <div className="w-full max-w-7xl bg-[#FFFFFF] rounded-2xl shadow-sm border border-[#7A3E2D]/20 p-6 sm:p-8 flex flex-col gap-6">
          {/* Top Order Meta & Title Context */}
          <div className="flex flex-col gap-3 pb-6 border-b border-[#7A3E2D]/15">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#4C0816] text-[#FFFFFF] font-mono text-xs font-bold px-3 py-1 rounded-md shadow-sm tracking-wide">
                #{cakeDetail?.order_code?.replace("#", "") || activeOrderId.replace("#", "")}
              </span>
              {availableTasks.length > 1 && (
                <select
                  value={activeOrderId}
                  onChange={(e) => setActiveOrderId(e.target.value)}
                  className="bg-[#F3EDE9] text-[#4C0816] font-mono text-xs font-bold px-2 py-1 rounded-md border border-[#7A3E2D]/20 cursor-pointer"
                >
                  {availableTasks.map((t: any) => (
                    <option key={t.id} value={t.id}>
                      {t.code} - {t.cakeName}
                    </option>
                  ))}
                </select>
              )}
              <span className="bg-[#FFDEA4] text-[#261900] text-xs font-bold px-3 py-1 rounded-full border border-[#C9A45C]">
                Stage 4: Mandatory QA Gate
              </span>
              <span className="bg-[#FFDAD6] text-[#93000A] text-xs font-bold px-3 py-1 rounded-lg border border-[#FFB4AB] flex items-center gap-1">
                <Schedule className="w-3.5 h-3.5" />
                <span>Due: {formatDueBadge(cakeDetail?.due_time)}</span>
              </span>
              <span className="bg-[#F3EDE9] text-[#71594D] text-xs font-bold px-3 py-1 rounded-full">
                {removeVietnameseTones(cakeDetail?.customer_name || 'Valued Patron')} ({cakeDetail?.customer_phone || '0905 123 456'})
              </span>
            </div>

            <div>
              <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#280006] tracking-tight">
                Upload 2 Mandatory QA Photos (Finished Cake &amp; Gift Box)
              </h1>
            </div>
          </div>

          {/* Two Mandatory Photo Capture Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
            <div className="bg-[#F9F2EE] rounded-2xl p-5 shadow-sm border border-[#7A3E2D]/20 flex flex-col justify-between gap-4 group">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-full bg-[#FFFFFF] flex items-center justify-center text-[#4C0816] shadow-sm">
                    <PhotoCamera className="w-4 h-4" />
                  </span>
                  <span className="font-bold text-xs sm:text-sm uppercase text-[#280006] tracking-wider">
                    1. Finished Cake on Turntable
                  </span>
                </div>
                {photo1Url ? (
                  <span className="bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold px-2.5 py-1 rounded-md flex items-center gap-1 border border-[#B7E4C7]">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Photo 1 Captured</span>
                  </span>
                ) : (
                  <span className="bg-[#FEF3C7] text-[#92400E] text-xs font-bold px-2.5 py-1 rounded-md border border-[#F59E0B]/30">
                    Awaiting Photo 1
                  </span>
                )}
              </div>

              <div
                onClick={() => handleRetake(1)}
                className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#FFFFFF] shadow-inner flex items-center justify-center border-2 border-dashed border-[#7A3E2D]/25 cursor-pointer group/frame"
                title="Click to Upload / Change Photo 1"
              >
                {photo1Url ? (
                  <>
                    <img
                      src={photo1Url}
                      alt="Finished cake on turntable"
                      className="w-full h-full object-cover group-hover/frame:scale-105 transition-transform duration-500"
                    />
                    {photo1Meta && (
                      <div className="absolute bottom-3 left-3 bg-[#280006]/90 backdrop-blur-sm text-[#FFF8F4] px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1.5 shadow pointer-events-none">
                        <span className="w-2 h-2 rounded-full bg-[#FFDEA4]"></span>
                        <span>{photo1Meta}</span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setZoomTarget({
                          url: photo1Url,
                          title: "1. Finished Cake on Turntable",
                        });
                      }}
                      className="absolute top-3 right-3 bg-[#4C0816]/90 hover:bg-[#4C0816] text-white w-8 h-8 rounded-lg flex items-center justify-center backdrop-blur-sm transition-all shadow"
                      title="Inspect Zoom"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 text-center p-6 text-[#71594D]">
                    <PhotoCamera className="w-8 h-8 text-[#4C0816]" />
                    <span className="text-xs font-bold text-[#280006]">
                      Click to Upload Photo 1 (Finished Cake on Turntable)
                    </span>
                    <span className="text-[11px]">
                      JPG, PNG or WEBP • High-resolution front angle showing inscription
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleRetake(1)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#FFFFFF] hover:bg-[#F3EDE9] text-[#280006] font-bold text-xs flex items-center justify-center gap-1.5 border border-[#7A3E2D]/20 transition-all shadow-sm active:translate-y-0.5"
                >
                  <RotateCw className="w-4 h-4 text-[#71594D]" />
                  <span>{photo1Url ? "Retake Photo 1" : "Select Photo 1"}</span>
                </button>
                <button
                  type="button"
                  disabled={!photo1Url}
                  onClick={() =>
                    photo1Url &&
                    setZoomTarget({
                      url: photo1Url,
                      title: "1. Finished Cake on Turntable",
                    })
                  }
                  className="min-h-[44px] px-4 rounded-xl bg-[#FFFFFF] hover:bg-[#F3EDE9] text-[#280006] font-bold text-xs flex items-center justify-center gap-1.5 border border-[#7A3E2D]/20 transition-all shadow-sm active:translate-y-0.5 disabled:opacity-40"
                >
                  <ZoomIn className="w-4 h-4 text-[#71594D]" />
                  <span>Inspect Zoom</span>
                </button>
              </div>
            </div>

            <div className="bg-[#F9F2EE] rounded-2xl p-5 shadow-sm border border-[#7A3E2D]/20 flex flex-col justify-between gap-4 group">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-full bg-[#FFFFFF] flex items-center justify-center text-[#4C0816] shadow-sm">
                    <Package className="w-4 h-4" />
                  </span>
                  <span className="font-bold text-xs sm:text-sm uppercase text-[#280006] tracking-wider">
                    2. Packaged Cake in Gift Box
                  </span>
                </div>
                {photo2Url ? (
                  <span className="bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold px-2.5 py-1 rounded-md flex items-center gap-1 border border-[#B7E4C7]">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Photo 2 Captured</span>
                  </span>
                ) : (
                  <span className="bg-[#FEF3C7] text-[#92400E] text-xs font-bold px-2.5 py-1 rounded-md border border-[#F59E0B]/30">
                    Awaiting Photo 2
                  </span>
                )}
              </div>

              <div
                onClick={() => handleRetake(2)}
                className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#FFFFFF] shadow-inner flex items-center justify-center border-2 border-dashed border-[#7A3E2D]/25 cursor-pointer group/frame"
                title="Click to Upload / Change Photo 2"
              >
                {photo2Url ? (
                  <>
                    <img
                      src={photo2Url}
                      alt="Packaged cake in luxury gift box"
                      className="w-full h-full object-cover group-hover/frame:scale-105 transition-transform duration-500"
                    />
                    {photo2Meta && (
                      <div className="absolute bottom-3 left-3 bg-[#280006]/90 backdrop-blur-sm text-[#FFF8F4] px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1.5 shadow pointer-events-none">
                        <span className="w-2 h-2 rounded-full bg-[#FFDEA4]"></span>
                        <span>{photo2Meta}</span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setZoomTarget({
                          url: photo2Url,
                          title: "2. Packaged Cake in Gift Box with Ribbon",
                        });
                      }}
                      className="absolute top-3 right-3 bg-[#4C0816]/90 hover:bg-[#4C0816] text-white w-8 h-8 rounded-lg flex items-center justify-center backdrop-blur-sm transition-all shadow"
                      title="Inspect Zoom"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 text-center p-6 text-[#71594D]">
                    <Package className="w-8 h-8 text-[#4C0816]" />
                    <span className="text-xs font-bold text-[#280006]">
                      Click to Upload Photo 2 (Sealed Gift Box &amp; Ribbon)
                    </span>
                    <span className="text-[11px]">
                      JPG, PNG or WEBP • Verification of sealed presentation box
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleRetake(2)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#FFFFFF] hover:bg-[#F3EDE9] text-[#280006] font-bold text-xs flex items-center justify-center gap-1.5 border border-[#7A3E2D]/20 transition-all shadow-sm active:translate-y-0.5"
                >
                  <RotateCw className="w-4 h-4 text-[#71594D]" />
                  <span>{photo2Url ? "Retake Photo 2" : "Select Photo 2"}</span>
                </button>
                <button
                  type="button"
                  disabled={!photo2Url}
                  onClick={() =>
                    photo2Url &&
                    setZoomTarget({
                      url: photo2Url,
                      title: "2. Packaged Cake in Gift Box with Ribbon",
                    })
                  }
                  className="min-h-[44px] px-4 rounded-xl bg-[#FFFFFF] hover:bg-[#F3EDE9] text-[#280006] font-bold text-xs flex items-center justify-center gap-1.5 border border-[#7A3E2D]/20 transition-all shadow-sm active:translate-y-0.5 disabled:opacity-40"
                >
                  <ZoomIn className="w-4 h-4 text-[#71594D]" />
                  <span>Inspect Zoom</span>
                </button>
              </div>
            </div>
          </div>

          {/* 3. Decorator Workshop Handover Note */}
          <div className="bg-[#FFFFFF] rounded-2xl p-4 border border-[#7A3E2D]/15 shadow-sm flex flex-col gap-2">
            <label className="text-xs font-bold text-[#71594D]">
              Decorator Handover Note for Sales &amp; Delivery Driver (Optional):
            </label>
            <input
              type="text"
              value={handoverNote}
              onChange={(e) => setHandoverNote(e.target.value)}
              className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-[#F9F2EE] text-xs text-[#1D1B19] focus:outline-none focus:ring-2 focus:ring-[#4C0816] border border-[#7A3E2D]/15 shadow-inner"
              placeholder="Enter delivery notes, cold storage guidance or fragile handling care..."
            />
          </div>

          {/* 4. Bottom Action Control Ribbon */}
          <div className="w-full bg-[#F9F2EE] rounded-2xl p-4 sm:p-5 border border-[#7A3E2D]/15 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 mt-2">
            <button
              type="button"
              onClick={() => setIsIssueModalOpen(true)}
              className="min-h-[48px] w-full sm:w-auto px-5 rounded-xl bg-[#FFDAD6] text-[#93000A] hover:bg-[#FFB4AB] font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm active:translate-y-0.5 border border-[#FFB4AB]"
            >
              <Flag className="w-4 h-4" />
              <span>Report Decor Issue to Sales</span>
            </button>

            <div className="flex flex-col items-center sm:items-end w-full sm:w-auto flex-1 max-w-xl">
              <button
                type="button"
                disabled={isSubmitting || isUploading1 || isUploading2 || !photo1Url || !photo2Url}
                onClick={handleConfirmAndHandoff}
                className="min-h-[52px] w-full bg-[#4C0816] hover:bg-[#280006] disabled:opacity-60 disabled:cursor-not-allowed text-[#FFFFFF] rounded-full font-bold text-sm shadow-md active:translate-y-0.5 transition-all flex items-center justify-center gap-2 group px-8 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin" />
                    <span>Saving &amp; Publishing Photos...</span>
                  </>
                ) : isUploading1 || isUploading2 ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin" />
                    <span>Uploading Photos...</span>
                  </>
                ) : (
                  <>
                    <span>Confirm Ready for Delivery &amp; Publish Photos</span>
                    <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>
              <p className="text-[11px] text-[#71594D] mt-1.5 text-center sm:text-right font-medium">
                ✓ Both QA photos captured • Instantly updates customer progress to “Ready for
                Delivery” and routes cake to Dispatch.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="w-full bg-[#FFFFFF] py-4 border-t border-[#7A3E2D]/15 text-center text-xs text-[#71594D]">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            © 2026 CustomCakeAI Haute Pâtisserie Atelier • Da Nang Kitchen Station D-02 • QA Protocol
            Standard v3.4
          </span>
          <span className="font-semibold text-emerald-800">Auto-Sync Station: ONLINE</span>
        </div>
      </footer>

      {/* ========================================================= */}
      {/* LIGHTBOX ZOOM MODAL */}
      {/* ========================================================= */}
      {zoomTarget && (
        <div className="fixed inset-0 z-50 bg-[#280006]/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] max-w-3xl w-full rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-[#C9A45C]">
            <div className="p-4 bg-[#F9F2EE] flex items-center justify-between border-b border-[#7A3E2D]/15">
              <span className="font-headline text-base text-[#280006] font-bold">
                {zoomTarget.title}
              </span>
              <button
                type="button"
                onClick={() => setZoomTarget(null)}
                className="w-7 h-7 rounded-full bg-[#F3EDE9] hover:bg-[#FFDAD6] text-[#280006] flex items-center justify-center transition-colors"
              >
                <Close className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 flex items-center justify-center bg-[#F3EDE9]">
              <img
                src={zoomTarget.url}
                alt={zoomTarget.title}
                className="max-h-[65vh] w-auto object-contain rounded-xl shadow-lg border border-[#7A3E2D]/20"
              />
            </div>
            <div className="p-4 bg-[#F9F2EE] flex items-center justify-between text-xs text-[#71594D]">
              <span>Station Bay 2 QA Inspection Viewport • Color Authenticity Verified</span>
              <button
                type="button"
                onClick={() => setZoomTarget(null)}
                className="px-4 py-1.5 rounded-lg bg-[#4C0816] text-white font-bold text-xs"
              >
                Close Inspection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* REPORT ISSUE MODAL */}
      {/* ========================================================= */}
      {isIssueModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#280006]/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] max-w-lg w-full rounded-2xl shadow-xl p-6 flex flex-col gap-4 border-2 border-[#FFB4AB]">
            <div className="flex items-center justify-between pb-3 border-b border-[#FFB4AB]">
              <div className="flex items-center gap-2 text-[#93000A]">
                <Warning className="w-5 h-5" />
                <h3 className="font-headline text-lg font-bold">Report Workshop Issue</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsIssueModalOpen(false)}
                className="w-7 h-7 rounded-full bg-[#FFDAD6] text-[#93000A] flex items-center justify-center"
              >
                <Close className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#71594D]">
              Notify the Front Desk Sales representative immediately regarding decoration adjustments
              or delays.
            </p>
            <div className="space-y-1.5 text-xs">
              <label className="font-bold text-[#280006]">Issue Category</label>
              <select
                value={issueCategory}
                onChange={(e) => setIssueCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#F9F2EE] text-xs text-[#1D1B19] border border-[#7A3E2D]/20 focus:outline-none"
              >
                <option>Color Mismatch / Tier Surface Imperfection</option>
                <option>Lettering Typo / Verbatim Correction Needed</option>
                <option>Topper or Candle Damage / Missing Part</option>
                <option>Piping Border Alignment Adjustment</option>
              </select>
            </div>
            <div className="space-y-1.5 text-xs">
              <label className="font-bold text-[#280006]">Description</label>
              <textarea
                rows={3}
                value={issueDescription}
                onChange={(e) => setIssueDescription(e.target.value)}
                placeholder="Provide clear details for the sales liaison team..."
                className="w-full p-3 rounded-xl bg-[#F9F2EE] text-xs text-[#1D1B19] border border-[#7A3E2D]/20 focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsIssueModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#F3EDE9] text-[#544243] font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsIssueModalOpen(false);
                  showToast("Urgent notification routed to Front Sales desk.");
                  setIssueDescription("");
                }}
                className="px-5 py-2 rounded-xl bg-[#BA1A1A] text-white font-bold text-xs flex items-center gap-1.5 shadow"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Dispatch Notice</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
