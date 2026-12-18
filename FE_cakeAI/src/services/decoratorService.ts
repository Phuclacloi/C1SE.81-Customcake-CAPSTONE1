/**
 * CUSTOMCAKEAI - DECORATOR ATELIER SERVICE (NV-DECOR)
 *
 * Connects the Decorator station (Board, Workbench Detail, QA Station, QA Modal)
 * to Backend FastAPI Decorator Endpoints:
 * - GET  /api/v1/decorator/board/tasks
 * - GET  /api/v1/decorator/cake/{identifier}
 * - POST /api/v1/decorator/board/start
 * - POST /api/v1/decorator/board/submit-qa
 */

import { formatQaTimestamp, removeVietnameseTones, formatEnglishCakeTitle } from "@/components/Shared/Kanban";
import { getStaffAuthToken } from "@/stores/staffAuthStore";

export interface BackendDecoratorTask {
  production_task_id: string;
  order_id: string;
  station_type: string;
  task_status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  assigned_staff_id?: string | null;
  order_code: string;
  due_time?: string | null;
  fulfillment_type: string;
  grand_total: number;
  customer_name: string;
  customer_phone: string;
  concept_img_url?: string | null;
  prompt_text?: string | null;
  cake_name?: string;
  diameter_cm: number;
  tiers: number;
  sponge_flavor: string;
  frosting_color?: string | null;
  lettering_text?: string;
  canvas_data?: any;
  cake_pic?: string | null;
  box_pic?: string | null;
  inspected_at?: string | null;
  order_items?: Array<{
    cake_name: string;
    quantity: number;
    selected_size_cm?: number | null;
    frosting_color?: string | null;
    lettering_text?: string | null;
    item_fulfillment_type?: string;
    image_url?: string | null;
    is_custom?: boolean;
  }>;
  item_count?: number;
}

export interface CakeTask {
  id: string;
  orderId?: string;
  code: string;
  status: "received" | "in_progress" | "qa_complete";
  customerName: string;
  customerPhone?: string;
  cakeName: string;
  dueTime: string;
  dueTagType: "urgent" | "normal" | "secondary";
  ratio?: string;
  sketchUrl?: string;
  specs: string[];
  tiersCount?: number;
  diameterCm?: number;
  spongeFlavor?: string;
  tiers?: Array<{ tierNumber: number; panDiameterCm: number; flavor?: string; layersCount?: number }>;
  boardLettering?: {
    text: string;
    style?: string;
  };
  accents?: string;
  turntable?: {
    bay: string;
    elapsed: string;
  };
  qaPhotos?: {
    turntableUrl: string;
    boxUrl: string;
    approvedAt: string;
  };
  rawTask?: BackendDecoratorTask;
}

export interface CakeDetailData {
  production_task_id?: string | null;
  order_id: string;
  order_code: string;
  station_type: string;
  task_status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  order_status: string;
  due_time?: string | null;
  fulfillment_type: string;
  delivery_address: string;
  grand_total: number;
  customer_name: string;
  customer_phone: string;
  cake_name: string;
  concept_img_url?: string | null;
  diameter_cm: number;
  tiers: number;
  sponge_flavor: string;
  frosting_color?: string | null;
  lettering_text: string;
  canvas_data?: any;
  cake_pic?: string | null;
  box_pic?: string | null;
  inspected_at?: string | null;
  order_items?: Array<{
    cake_name: string;
    quantity: number;
    selected_size_cm?: number | null;
    frosting_color?: string | null;
    lettering_text?: string | null;
    item_fulfillment_type?: string;
    image_url?: string | null;
    is_custom?: boolean;
  }>;
  item_count?: number;
}

const getApiBaseUrl = (): string => {
  return process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
};

const getAuthHeaders = (): HeadersInit => {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  if (typeof window !== "undefined") {
    const token =
      getStaffAuthToken() ||
      localStorage.getItem("staff_access_token") ||
      localStorage.getItem("staff_token") ||
      localStorage.getItem("staffToken");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }
  return headers;
};

const isResponseSuccess = (body: any): boolean => {
  if (!body) return false;
  return body.status === 1 || body.status === "1" || body.success === true || body.status === "success";
};

export const formatDueTime = (isoString?: string | null): string => {
  if (!isoString) return "Due: Today";
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return "Due: Today";
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    return `Due: ${hours}:${minutes} Today`;
  } catch {
    return "Due: Today";
  }
};

export const determineDueTag = (isoString?: string | null): "urgent" | "normal" | "secondary" => {
  if (!isoString) return "normal";
  try {
    const due = new Date(isoString).getTime();
    const now = Date.now();
    const diffHours = (due - now) / (1000 * 60 * 60);
    if (diffHours <= 2) return "urgent";
    if (diffHours <= 4) return "secondary";
    return "normal";
  } catch {
    return "normal";
  }
};

export const mapBackendTaskToCakeTask = (t: BackendDecoratorTask): CakeTask => {
  let status: "received" | "in_progress" | "qa_complete" = "received";
  if (t.task_status === "IN_PROGRESS") status = "in_progress";
  if (t.task_status === "COMPLETED") status = "qa_complete";

  const tierCount = t.tiers || 1;
  const baseDiameter = t.diameter_cm || 20;
  const flavor = (t.sponge_flavor || "").trim();

  const tiers: Array<{ tierNumber: number; panDiameterCm: number; flavor?: string; layersCount?: number }> = [];
  for (let i = 1; i <= tierCount; i++) {
    const dia = Math.max(14, baseDiameter - (i - 1) * 6);
    tiers.push({
      tierNumber: i,
      panDiameterCm: dia,
      flavor: flavor || undefined,
    });
  }

  const tiersStr = tiers.map((tier) => `T${tier.tierNumber} ${tier.panDiameterCm}cm`).join(" + ");
  const itemList = t.order_items || [];
  const rawCakeName = t.cake_name || (t.prompt_text ? t.prompt_text.replace(/^\[TEST\]\s*/i, "").trim() : "");
  const cakeName = rawCakeName || `${tierCount}-Tier Artisanal`;

  const flavorSuffix = flavor ? ` (${flavor})` : "";
  const specs: string[] = [
    tierCount > 1
      ? `${tierCount} Tiers: ${tiersStr}${flavorSuffix}`
      : `Single Tier: ${baseDiameter}cm${flavorSuffix}`,
    t.frosting_color ? `${t.frosting_color} Finish` : "Catalog Reference Recipe",
  ];
  if (itemList.length > 1) {
    specs.push(`Full Order (${itemList.length}): ${itemList.map((it) => `${it.quantity}x ${it.cake_name}`).join(" + ")}`);
  }

  let turntable = undefined;
  if (status === "in_progress") {
    turntable = {
      bay: "Turntable 02 Active",
      elapsed: "Active",
    };
  }

  let qaPhotos = undefined;
  if (t.cake_pic && t.box_pic) {
    qaPhotos = {
      turntableUrl: t.cake_pic,
      boxUrl: t.box_pic,
      approvedAt: t.inspected_at ? formatQaTimestamp(t.inspected_at) : "Passed QA Recently",
    };
  }

  let boardLettering = undefined;
  if (t.lettering_text && t.lettering_text.trim()) {
    boardLettering = {
      text: `“${t.lettering_text.trim()}”`,
      style: "Pastel Buttercream cursive",
    };
  }

  return {
    id: t.production_task_id || t.order_id,
    orderId: t.order_id,
    code: t.order_code.startsWith("#") ? t.order_code : `#${t.order_code}`,
    status,
    customerName: removeVietnameseTones(t.customer_name || "Valued Client"),
    customerPhone: t.customer_phone || "0905 123 456",
    cakeName: formatEnglishCakeTitle(cakeName),
    dueTime: status === "qa_complete" && qaPhotos ? qaPhotos.approvedAt : (t.due_time || ""),
    dueTagType: determineDueTag(t.due_time),
    ratio: tierCount > 1 ? `Ratio: ${tiersStr}` : `Single Tier: ${baseDiameter}cm`,
    sketchUrl:
      t.concept_img_url ||
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&auto=format&fit=crop&q=80",
    specs,
    tiersCount: tierCount,
    diameterCm: baseDiameter,
    spongeFlavor: flavor,
    tiers,
    boardLettering,
    accents: "Atelier Artisanal Finish",
    turntable,
    qaPhotos,
    rawTask: t,
  };
};

export const decoratorService = {
  /**
   * Fetches all Decorator station tasks from Backend.
   */
  async fetchTasks(): Promise<CakeTask[]> {
    try {
      const res = await fetch(`${getApiBaseUrl()}/decorator/board/tasks`, {
        method: "GET",
        cache: "no-store",
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        console.warn(`[decoratorService] fetchTasks returned status ${res.status}`);
        return [];
      }
      const body = await res.json();
      if (isResponseSuccess(body) && Array.isArray(body.data)) {
        const mapped = body.data.map(mapBackendTaskToCakeTask);
        const seenIds = new Set<string>();
        return mapped.filter((task: CakeTask) => {
          if (seenIds.has(task.id)) return false;
          seenIds.add(task.id);
          return true;
        });
      }
      return [];
    } catch (err) {
      console.warn("[decoratorService] fetchTasks network error:", err);
      return [];
    }
  },

  /**
   * Fetches detailed blueprint for a specific cake / order / task.
   */
  async fetchCakeDetail(identifier: string): Promise<CakeDetailData | null> {
    try {
      const cleanId = encodeURIComponent(identifier.trim().replace("#", ""));
      const res = await fetch(`${getApiBaseUrl()}/decorator/cake/${cleanId}`, {
        method: "GET",
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        console.warn(`[decoratorService] fetchCakeDetail returned status ${res.status}`);
        return null;
      }
      const body = await res.json();
      if (isResponseSuccess(body) && body.data) {
        const d = body.data;
        return {
          ...d,
          customer_name: removeVietnameseTones(d.customer_name || "Valued Client"),
          cake_name: formatEnglishCakeTitle(
            d.cake_name || (d.prompt_text ? d.prompt_text.replace(/^\[TEST\]\s*/i, "").trim() : ""),
            d.tiers,
            d.sponge_flavor
          ),
        } as CakeDetailData;
      }
      return null;
    } catch (err) {
      console.warn("[decoratorService] fetchCakeDetail network error:", err);
      return null;
    }
  },

  /**
   * Starts decorating a task (moves task to IN_PROGRESS, order to DECORATING).
   */
  async startDecorating(taskId: string): Promise<{ success: boolean; message: string }> {
    try {
      const res = await fetch(`${getApiBaseUrl()}/decorator/board/start`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ task_id: taskId }),
      });
      const body = await res.json();
      const ok = isResponseSuccess(body);
      return {
        success: ok,
        message: body.message || (ok ? "Decorating started successfully" : "Failed to claim cake task"),
      };
    } catch (err: any) {
      console.error("[decoratorService] startDecorating error:", err);
      return { success: false, message: err?.message || "Server connection error" };
    }
  },

  /**
   * Uploads a compressed photo file to backend static storage.
   * Returns relative URL like /uploads/qa/qa_inspect_....jpg
   */
  async uploadQaPhoto(file: File): Promise<{ success: boolean; url?: string; message?: string }> {
    const targetUrl = `${getApiBaseUrl()}/decorator/upload-qa-image`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);
    try {
      const formData = new FormData();
      formData.append("file", file, file.name || "qa_photo.jpg");
      const tok = getStaffAuthToken();
      const res = await fetch(targetUrl, {
        method: "POST",
        headers: tok ? { Authorization: `Bearer ${tok}` } : undefined,
        body: formData,
        signal: controller.signal,
      });
      if (!res.ok) {
        return { success: false, message: `Upload failed (HTTP ${res.status})` };
      }
      const body = await res.json();
      if (isResponseSuccess(body) && body.data?.url) {
        return { success: true, url: body.data.url };
      }
      return { success: false, message: body?.message || "Image upload failed" };
    } catch (err: any) {
      return { success: false, message: err?.message || "Image upload connection failed" };
    } finally {
      clearTimeout(timeoutId);
    }
  },

  /**
   * Submits photographic evidence (cake_pic + box_pic) for QA inspection.
   * Marks task COMPLETED, order READY_FOR_HANDOFF.
   */
  async submitQaInspection(payload: {
    taskId: string;
    cakePicUrl: string;
    boxPicUrl: string;
    notes?: string;
  }): Promise<{ success: boolean; message: string; inspectionId?: string }> {
    const targetUrl = `${getApiBaseUrl()}/decorator/board/submit-qa`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch(targetUrl, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          task_id: payload.taskId,
          cake_pic_url: payload.cakePicUrl,
          box_pic_url: payload.boxPicUrl,
          notes: payload.notes || "",
        }),
        signal: controller.signal,
      });
      const body = await res.json().catch(() => ({}));
      const ok = res.ok && isResponseSuccess(body);
      return {
        success: ok,
        message: body.message || body.detail || (ok ? "QA photo inspection submitted successfully" : "Failed to save QA inspection"),
        inspectionId: body.data?.inspection_id,
      };
    } catch (err: any) {
      return { success: false, message: err?.message || "Server connection error" };
    } finally {
      clearTimeout(timeoutId);
    }
  },
};
