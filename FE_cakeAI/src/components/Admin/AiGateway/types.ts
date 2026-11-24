export type StudioOptionKey = "form" | "voice" | "sketch";
export type StudioRange = "7d" | "30d" | "all";
export type StudioTab = "overview" | StudioOptionKey | "gateway";

export interface TopRejectionItem {
  reason: string;
  count: number;
}

export interface StudioOptionMetrics {
  key: StudioOptionKey;
  label: string;
  enabled: boolean;
  daily_limit: number;
  maintenance_message: string;
  today_sessions: number;
  remaining_today: number;
  sessions: number;
  rejections: number;
  errors: number;
  rejection_rate: number;
  orders_created: number;
  orders_paid: number;
  conversion_rate: number;
  top_rejections: TopRejectionItem[];
}

export interface StudioOverviewSummary {
  total_sessions: number;
  today_sessions: number;
  total_rejections: number;
  overall_conversion_rate: number;
  ai_service_online: boolean;
  ai_microservice_url: string;
  proxy_url: string;
  llm_model: string;
  image_model: string;
  fallback_llm_model: string;
}

export interface StudioOverviewData {
  range: StudioRange;
  summary: StudioOverviewSummary;
  options: Record<StudioOptionKey, StudioOptionMetrics>;
}

export interface StudioSessionItem {
  session_id: string;
  mode: StudioOptionKey | string;
  mode_label: string;
  prompt_text: string | null;
  voice_stt: string | null;
  concept_img_url: string | null;
  customer_name: string | null;
  diameter_cm: number | null;
  tiers: number | null;
  sponge_flavor: string | null;
  frosting_color: string | null;
  order_code: string | null;
  order_status: string | null;
  paid: boolean;
  created_at: string;
}
