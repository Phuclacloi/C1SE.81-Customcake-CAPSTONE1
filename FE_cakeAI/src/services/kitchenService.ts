/**
 * CUSTOMCAKEAI - KITCHEN BAKING SERVICE (NV-BEP)
 *
 * Connects the Kitchen station (Kanban Board, Sponge Detail, Oven Scheduling)
 * to Backend FastAPI Kitchen Endpoints:
 * - GET  /api/v1/kitchen/board/tasks
 * - POST /api/v1/kitchen/board/start
 * - POST /api/v1/kitchen/board/complete-sponge
 */

import { KitchenTask, KitchenTaskStatus, SpongeTierSpec } from "@/components/Kitchen/types";
import { removeVietnameseTones, formatEnglishCakeTitle } from "@/components/Shared/Kanban";
import { getStaffAuthToken } from "@/stores/staffAuthStore";

export interface BackendKitchenTask {
  production_task_id: string;
  order_id: string;
  station_type: string;
  task_status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  assigned_staff_id?: string | null;
  order_code: string;
  due_time?: string | null;
  fulfillment_type?: string;
  grand_total?: number;
  customer_name?: string;
  customer_phone?: string;
  diameter_cm?: number;
  tiers?: number;
  sponge_flavor?: string;
  frosting_color?: string;
  canvas_data?: any;
  concept_img_url?: string | null;
  prompt_text?: string | null;
  catalog_cake_name?: string | null;
  cake_name?: string | null;
  lettering_text?: string | null;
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
  items_summary?: string;
  item_count?: number;
  created_at?: string | null;
  updated_at?: string | null;
}

const getApiBaseUrl = () => {
  if (typeof window !== "undefined") {
    return (
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:8000/api/v1"
    );
  }
  return (
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://127.0.0.1:8000/api/v1"
  );
};

const getAuthHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (typeof window !== "undefined") {
    const token =
      getStaffAuthToken() ||
      localStorage.getItem("staff_access_token") ||
      localStorage.getItem("staff_token") ||
      localStorage.getItem("staffToken") ||
      sessionStorage.getItem("staff_access_token");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }
  return headers;
};

export const mapBackendTaskToKitchenTask = (t: BackendKitchenTask): KitchenTask => {
  let status: KitchenTaskStatus = "WAITING";
  if (t.task_status === "IN_PROGRESS") status = "IN_OVEN";

  const tierCount = t.tiers || 1;
  const baseDiameter = t.diameter_cm || 20;
  const flavor = t.sponge_flavor || "Madagascar Vanilla";

  const tiers: SpongeTierSpec[] = [];
  for (let i = 1; i <= tierCount; i++) {
    const dia = Math.max(14, baseDiameter - (i - 1) * 6);
    tiers.push({
      tierNumber: i,
      panDiameterCm: dia,
      layersCount: 3,
      flavor: flavor,
      panGeometry: "Round Springform",
      formulaNote: t.frosting_color
        ? `Calibrated 165°C deck oven baking. ${t.frosting_color} finish.`
        : "Calibrated 165°C deck oven baking. Standard catalog recipe.",
      targetHeightCm: 8,
    });
  }

  const code = t.order_code.startsWith("#") ? t.order_code : `#${t.order_code}`;
  const itemList = t.order_items || [];
  const rawTitle =
    t.cake_name ||
    t.catalog_cake_name ||
    (t.prompt_text ? t.prompt_text.replace(/^\[TEST\]\s*/i, "").trim() : `${tierCount}-Tier Artisanal (${flavor})`);
  const formattedBase = formatEnglishCakeTitle(rawTitle, tierCount, flavor);
  const cakeTitle =
    itemList.length > 1
      ? `${formattedBase} (+${itemList.length - 1} more)`
      : formattedBase;

  const noteParts: string[] = [];
  if (t.frosting_color) noteParts.push(`Frosting: ${t.frosting_color}`);
  if (itemList.length > 1) {
    noteParts.push(
      `All Items (${itemList.length}): ${itemList.map((it) => `${it.quantity}x ${it.cake_name}`).join(" + ")}`
    );
  }

  return {
    id: t.production_task_id || t.order_id,
    orderCode: code,
    customerName: removeVietnameseTones(t.customer_name || "Valued Patron"),
    customerPhone: t.customer_phone || "0905 123 456",
    dueTime: t.due_time || "",
    targetHandover: t.due_time || "",
    cakeTitle,
    tiers,
    customerNote: noteParts.length > 0 ? noteParts.join(" • ") : undefined,
    letteringText: (t.lettering_text || "").trim() || undefined,
    frontDeskNote: "Approved by Sales Staff (NV-BH) for deck oven baking",
    status,
    ovenChamber: status === "IN_OVEN" ? "Deck Oven 02" : undefined,
    ovenTotalSeconds: 1800,
    ovenStartTime: status === "IN_OVEN" ? (t.created_at || new Date().toISOString()) : undefined,
    ovenRemainingSeconds: 1800,
    blueprintImageUrl: t.concept_img_url || "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&auto=format&fit=crop&q=80",
    hasTierSupportStructure: tierCount > 1,
    orderItems: t.order_items || [],
  };
};

export const kitchenService = {
  /**
   * Fetches all Kitchen baking queue tasks from Backend.
   */
  async fetchTasks(): Promise<KitchenTask[]> {
    try {
      const res = await fetch(`${getApiBaseUrl()}/kitchen/board/tasks`, {
        method: "GET",
        cache: "no-store",
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        console.warn(`[kitchenService] fetchTasks returned status ${res.status}`);
        return [];
      }
      const body = await res.json();
      if (body.status === 1 && Array.isArray(body.data)) {
        return body.data.map(mapBackendTaskToKitchenTask);
      }
      return [];
    } catch (err) {
      console.warn("[kitchenService] fetchTasks network error:", err);
      return [];
    }
  },

  /**
   * Starts baking a sponge task (moves task to IN_PROGRESS, order to BAKING).
   */
  async startBaking(taskId: string): Promise<{ success: boolean; message: string }> {
    try {
      const res = await fetch(`${getApiBaseUrl()}/kitchen/board/start`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ task_id: taskId }),
      });
      const body = await res.json();
      const ok = body.status === 1;
      return {
        success: ok,
        message: body.message || (ok ? "Baking started successfully" : "Failed to claim baking task"),
      };
    } catch (err: any) {
      console.error("[kitchenService] startBaking error:", err);
      return { success: false, message: err?.message || "Server connection error" };
    }
  },

  /**
   * Completes sponge baking and transitions task to Decorator station.
   */
  async completeSponge(taskId: string): Promise<{ success: boolean; message: string }> {
    try {
      const res = await fetch(`${getApiBaseUrl()}/kitchen/board/complete-sponge`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ task_id: taskId }),
      });
      const body = await res.json();
      const ok = body.status === 1;
      return {
        success: ok,
        message: body.message || (ok ? "Sponge baking completed, handed off to Decorator station" : "Handoff error"),
      };
    } catch (err: any) {
      console.error("[kitchenService] completeSponge error:", err);
      return { success: false, message: err?.message || "Server connection error" };
    }
  },
};
