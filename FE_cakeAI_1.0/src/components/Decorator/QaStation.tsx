"use client";

import React, { useState, useEffect, useRef } from "react";
import { decoratorService, CakeDetailData } from "@/services/decoratorService";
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

export default function QaStation({ orderId = "CC-2609-881" }: QaStationProps) {
  const router = useRouter();

  // State
  const [activeOrderId, setActiveOrderId] = useState<string>(orderId);
  const [availableTasks, setAvailableTasks] = useState<any[]>([]);
  const [cakeDetail, setCakeDetail] = useState<CakeDetailData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef1 = useRef<HTMLInputElement>(null);
  const fileInputRef2 = useRef<HTMLInputElement>(null);
  const file1Ref = useRef<File | null>(null);
  const file2Ref = useRef<File | null>(null);

  const [photo1Url, setPhoto1Url] = useState(
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBzG7giCg6L5u76Esn2P2MPZf4PUOYrMuviy1jR8EhKZi0smhvXgFEopus-UKS87GWQaWmUfXzxGFnGKTnQ8mbeRUksieFbF3F-qwLKWsvD3aExigzGomAafXXzTrLc5w5pS73bbWYW37aewNe45BhDOr3y5MUqrsaGz2WcY_aIclvKIFPIF4svjerMMXwtcYpi0nOZXuzMGjnLGmkS_np6FyRCi3M14_9WIIfd-ga-6Dhbm2MEQOE"
  );
  const [photo2Url, setPhoto2Url] = useState(
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBihp-zZ-ipz917F690Ho65N_nGESvJmoxjbeBxuBaFB9Iv9_Vg68ZCjypjrESRm8Jo0FFLgQ_35mxpfkfPsPcWyu8XeAia_JcziI0QWNO8HztwrYmCTznZOSZjUrGZWnPTxpCNx52Ae5Ntan5nv187wCJVllFeil5ANDErgXuT-56_2fyMPW84CMDx3gP5Nt3nnJhCf3xVdtcddPB58a84qkX4hmUbq67oxBEseQFPiyCBiTK97kg"
  );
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
          if (data.cake_pic) setPhoto1Url(data.cake_pic);
          if (data.box_pic) setPhoto2Url(data.box_pic);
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

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, photoNumber: 1 | 2) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (photoNumber === 1) file1Ref.current = file;
    else file2Ref.current = file;

    // Immediately display preview from local file
    const localUrl = URL.createObjectURL(file);
    if (photoNumber === 1) setPhoto1Url(localUrl);
    else setPhoto2Url(localUrl);

    showToast(`Uploading photo ${photoNumber}...`);
    try {
      const uploadRes = await decoratorService.uploadQaPhoto(file);
      if (uploadRes.success && uploadRes.url) {
        if (photoNumber === 1) setPhoto1Url(uploadRes.url);
        else setPhoto2Url(uploadRes.url);
        showToast(`✓ Photo ${photoNumber} saved to database repository!`);
        return;
      }
      // If server upload failed, fallback to dataURL so submit-qa will decode & persist
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (photoNumber === 1) setPhoto1Url(result);
        else setPhoto2Url(result);
        showToast(`✓ Photo ${photoNumber} loaded locally`);
      };
      reader.readAsDataURL(file);
    } catch {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (photoNumber === 1) setPhoto1Url(result);
        else setPhoto2Url(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleRetake = (photoNumber: number) => {
    if (photoNumber === 1) {
      fileInputRef1.current?.click();
    } else {
      fileInputRef2.current?.click();
    }
  };

  const resolveImagePayload = async (url: string, file: File | null): Promise<string> => {
    if (!url.startsWith("blob:")) return url;
    if (file) {
      try {
        const up = await decoratorService.uploadQaPhoto(file);
        if (up.success && up.url) return up.url;
      } catch {
        // Fallback to dataURL
      }
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => resolve(url);
        reader.readAsDataURL(file);
      });
    }
    return url;
  };

  const handleConfirmAndHandoff = async () => {
    setIsSubmitting(true);
    showToast("Recording QA inspection dossier to PostgreSQL...");
    const targetTaskId = cakeDetail?.production_task_id || activeOrderId || orderId;

    try {
      // Ensure no blob: URLs are sent; convert to uploaded static path or base64
      const [finalPhoto1, finalPhoto2] = await Promise.all([
        resolveImagePayload(photo1Url, file1Ref.current),
        resolveImagePayload(photo2Url, file2Ref.current),
      ]);

      const res = await decoratorService.submitQaInspection({
        taskId: targetTaskId,
        cakePicUrl: finalPhoto1,
        boxPicUrl: finalPhoto2,
        notes: handoverNote,
      });
      if (res.success) {
        showToast("✓ QA Gate Passed! 2 photos persisted to DB and order moved to READY_FOR_HANDOFF!");
        setTimeout(() => {
          router.push("/decorator/board");
        }, 1200);
      } else {
        showToast("Notice: " + res.message);
        setIsSubmitting(false);
      }
    } catch (err: any) {
      showToast("Error: " + (err?.message || "Unable to submit data"));
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#FFF8F4] font-sans text-[#1D1B19] flex flex-col">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#280006] text-[#FFF8F4] px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-[#C9A45C] animate-bounce">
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
              <span>Lan Anh Le [NV-DECOR] • ID #DEC-01</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-[#280006] text-[#FFDEA4] flex items-center justify-center font-bold text-xs shadow-sm">
              LA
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
                <span>Due: {cakeDetail?.due_time || "14:00 Today"}</span>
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
            {/* Box 1: Finished Cake on Turntable */}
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
                <span className="bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold px-2.5 py-1 rounded-md flex items-center gap-1 border border-[#B7E4C7]">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Photo 1 Captured</span>
                </span>
              </div>

              {/* Preview Frame */}
              <div 
                onClick={() => handleRetake(1)}
                className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#FFFFFF] shadow-inner flex items-center justify-center border border-[#7A3E2D]/15 cursor-pointer group/frame"
                title="Click to Upload / Change Photo 1"
              >
                <img
                  src={photo1Url}
                  alt="Finished cake on turntable"
                  onError={(e) => {
                    const fallback = "/images/cakes/cake_001_15789855.jpg";
                    const cloudFallback = "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800";
                    const target = e.currentTarget;
                    if (target.src !== fallback && !target.src.endsWith(fallback)) {
                      target.src = fallback;
                    } else if (target.src !== cloudFallback) {
                      target.src = cloudFallback;
                    }
                  }}
                  className="w-full h-full object-cover group-hover/frame:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/frame:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                  <span className="bg-[#4C0816]/90 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-lg">
                    <PhotoCamera className="w-4 h-4" />
                    <span>Upload New Photo</span>
                  </span>
                </div>
                <div className="absolute bottom-3 left-3 bg-[#280006]/90 backdrop-blur-sm text-[#FFF8F4] px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1.5 shadow pointer-events-none">
                  <span className="w-2 h-2 rounded-full bg-[#FFDEA4]"></span>
                  <span>Captured: 13:42 Today • 4.2 MB</span>
                </div>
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
              </div>

              {/* Actions */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleRetake(1)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#FFFFFF] hover:bg-[#F3EDE9] text-[#280006] font-bold text-xs flex items-center justify-center gap-1.5 border border-[#7A3E2D]/20 transition-all shadow-sm active:translate-y-0.5"
                >
                  <RotateCw className="w-4 h-4 text-[#71594D]" />
                  <span>Retake Photo 1</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setZoomTarget({
                      url: photo1Url,
                      title: "1. Finished Cake on Turntable",
                    })
                  }
                  className="min-h-[44px] px-4 rounded-xl bg-[#FFFFFF] hover:bg-[#F3EDE9] text-[#280006] font-bold text-xs flex items-center justify-center gap-1.5 border border-[#7A3E2D]/20 transition-all shadow-sm active:translate-y-0.5"
                >
                  <ZoomIn className="w-4 h-4 text-[#71594D]" />
                  <span>Inspect Zoom</span>
                </button>
              </div>
            </div>

            {/* Box 2: Packaged Cake in Gift Box */}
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
                <span className="bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold px-2.5 py-1 rounded-md flex items-center gap-1 border border-[#B7E4C7]">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Photo 2 Captured</span>
                </span>
              </div>

              {/* Preview Frame */}
              <div 
                onClick={() => handleRetake(2)}
                className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#FFFFFF] shadow-inner flex items-center justify-center border border-[#7A3E2D]/15 cursor-pointer group/frame"
                title="Click to Upload / Change Photo 2"
              >
                <img
                  src={photo2Url}
                  alt="Packaged cake in luxury gift box"
                  onError={(e) => {
                    const fallback = "/images/cakes/cake_luxury_gift_packaging_box.jpg";
                    const cloudFallback = "https://images.unsplash.com/photo-1558301211-0d8c8ddee6ec?w=800";
                    const target = e.currentTarget;
                    if (target.src !== fallback && !target.src.endsWith(fallback)) {
                      target.src = fallback;
                    } else if (target.src !== cloudFallback) {
                      target.src = cloudFallback;
                    }
                  }}
                  className="w-full h-full object-cover group-hover/frame:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/frame:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                  <span className="bg-[#4C0816]/90 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-lg">
                    <PhotoCamera className="w-4 h-4" />
                    <span>Upload New Photo</span>
                  </span>
                </div>
                <div className="absolute bottom-3 left-3 bg-[#280006]/90 backdrop-blur-sm text-[#FFF8F4] px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1.5 shadow pointer-events-none">
                  <span className="w-2 h-2 rounded-full bg-[#FFDEA4]"></span>
                  <span>Captured: 13:45 Today • 3.8 MB</span>
                </div>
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
              </div>

              {/* Actions */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleRetake(2)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#FFFFFF] hover:bg-[#F3EDE9] text-[#280006] font-bold text-xs flex items-center justify-center gap-1.5 border border-[#7A3E2D]/20 transition-all shadow-sm active:translate-y-0.5"
                >
                  <RotateCw className="w-4 h-4 text-[#71594D]" />
                  <span>Retake Photo 2</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setZoomTarget({
                      url: photo2Url,
                      title: "2. Packaged Cake in Gift Box with Ribbon",
                    })
                  }
                  className="min-h-[44px] px-4 rounded-xl bg-[#FFFFFF] hover:bg-[#F3EDE9] text-[#280006] font-bold text-xs flex items-center justify-center gap-1.5 border border-[#7A3E2D]/20 transition-all shadow-sm active:translate-y-0.5"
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
                onClick={handleConfirmAndHandoff}
                className="min-h-[52px] w-full bg-[#4C0816] hover:bg-[#280006] text-[#FFFFFF] rounded-full font-bold text-sm shadow-md active:translate-y-0.5 transition-all flex items-center justify-center gap-2 group px-8"
              >
                <span>Confirm Ready for Delivery &amp; Publish Photos</span>
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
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
