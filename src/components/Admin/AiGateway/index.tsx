"use client";

import React, { useState, useEffect, useCallback } from "react";
import apiClient from "@/utils/apiClient";
import OverviewPanel from "./OverviewPanel";
import OptionPanel from "./OptionPanel";
import {
  StudioOptionKey,
  StudioOverviewData,
  StudioRange,
  StudioTab,
} from "./types";

export interface AiGatewayConfigState {
  proxy_url: string;
  api_key: string;
  llm_model: string;
  image_model: string;
  fallback_llm_model: string;
  ai_microservice_url?: string;
  ai_service_online?: boolean;
}

export interface AiConnectionTestResult {
  reachable: boolean;
  proxy_url: string;
  llm_model: string;
  http_status: number;
  latency_ms: number;
  models_sample: string[];
  detail: string;
}

const STUDIO_TABS: { id: StudioTab; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "dashboard" },
  { id: "form", label: "Option 1: Form", icon: "tune" },
  { id: "voice", label: "Option 2: Voice & Prompt", icon: "mic" },
  { id: "sketch", label: "Option 3: 2D Canvas", icon: "palette" },
  { id: "gateway", label: "Gateway & Keys", icon: "hub" },
];

export default function AdminAiStudioView() {
  const [activeTab, setActiveTab] = useState<StudioTab>("overview");
  const [range, setRange] = useState<StudioRange>("7d");
  const [overview, setOverview] = useState<StudioOverviewData | null>(null);
  const [loadingOverview, setLoadingOverview] = useState<boolean>(true);

  const [config, setConfig] = useState<AiGatewayConfigState>({
    proxy_url: "http://127.0.0.1:20128/v1",
    api_key: "sk-9router-atelier-live",
    llm_model: "ag/gemini-3.8-flash-high",
    image_model: "ag/gemini-3.1-flash-image",
    fallback_llm_model: "gpt-4o-mini",
    ai_microservice_url: "http://127.0.0.1:8001",
    ai_service_online: true,
  });
  const [loadingConfig, setLoadingConfig] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [testing, setTesting] = useState<boolean>(false);
  const [showKey, setShowKey] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<AiConnectionTestResult | null>(
    null
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  const fetchOverview = useCallback(
    async (selectedRange: StudioRange = range) => {
      setLoadingOverview(true);
      try {
        const res: any = await apiClient.get(
          `/admin/ai-studio/overview?range=${selectedRange}`
        );
        const data = res?.data || res;
        if (data && data.summary && data.options) {
          setOverview(data as StudioOverviewData);
        }
      } catch (err: any) {
        showToast(err?.message || "Failed to load AI Studio overview metrics.");
      } finally {
        setLoadingOverview(false);
      }
    },
    [range, showToast]
  );

  const fetchAiConfig = useCallback(async () => {
    setLoadingConfig(true);
    try {
      const res: any = await apiClient.get("/admin/ai-config");
      const data = res?.data || res;
      if (data && data.proxy_url) {
        setConfig({
          proxy_url: data.proxy_url,
          api_key: data.api_key || "sk-9router-atelier-live",
          llm_model: data.llm_model || "ag/gemini-3.8-flash-high",
          image_model: data.image_model || "ag/gemini-3.1-flash-image",
          fallback_llm_model: data.fallback_llm_model || "gpt-4o-mini",
          ai_microservice_url:
            data.ai_microservice_url || "http://127.0.0.1:8001",
          ai_service_online: Boolean(data.ai_service_online),
        });
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to load AI Gateway configuration.");
    } finally {
      setLoadingConfig(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchOverview(range);
  }, [fetchOverview, range]);

  useEffect(() => {
    fetchAiConfig();
  }, [fetchAiConfig]);

  useEffect(() => {
    const onRefresh = () => {
      fetchOverview(range);
      fetchAiConfig();
    };
    window.addEventListener("admin-refresh", onRefresh);
    return () => window.removeEventListener("admin-refresh", onRefresh);
  }, [fetchOverview, fetchAiConfig, range]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res: any = await apiClient.put("/admin/ai-config", {
        proxy_url: config.proxy_url,
        api_key: config.api_key,
        llm_model: config.llm_model,
        image_model: config.image_model,
        fallback_llm_model: config.fallback_llm_model,
      });
      const payload = res?.data || res;
      await fetchAiConfig();
      await fetchOverview(range);
      const synced = payload?.synced_to_ai_service !== false;
      showToast(
        synced
          ? "Saved gateway config to PostgreSQL and hot-reloaded AI Microservice (Port 8001)."
          : "Saved gateway config to PostgreSQL."
      );
    } catch (err: any) {
      showToast(err?.message || "Could not save AI Gateway configuration.");
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    try {
      const res: any = await apiClient.post("/admin/ai-config/test", {
        proxy_url: config.proxy_url,
        api_key: config.api_key,
        llm_model: config.llm_model,
        image_model: config.image_model,
        fallback_llm_model: config.fallback_llm_model,
      });
      const result: AiConnectionTestResult = res?.data || res;
      setTestResult(result);
      showToast(result.detail || "Completed gateway endpoint diagnostic.");
    } catch (err: any) {
      showToast(err?.message || "Connection test failed.");
    } finally {
      setTesting(false);
    }
  };

  const handleResetDefaults = () => {
    setConfig((prev) => ({
      ...prev,
      proxy_url: "http://127.0.0.1:20128/v1",
      api_key: "sk-9router-atelier-live",
      llm_model: "ag/gemini-3.8-flash-high",
      image_model: "ag/gemini-3.1-flash-image",
      fallback_llm_model: "gpt-4o-mini",
    }));
    showToast("Loaded canonical local gateway defaults into form.");
  };

  const isOptionTab = (tab: StudioTab): tab is StudioOptionKey =>
    tab === "form" || tab === "voice" || tab === "sketch";

  return (
    <>
      <div className="w-full flex flex-col gap-5 text-[#1D1B19] animate-fade-in">
        {/* Page Header & 5 Compact Sub-Tabs */}
        <header className="flex flex-col gap-3.5 pb-3 border-b border-[#7A3E2D]/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="font-headline text-xl sm:text-2xl text-[#4C0816] font-bold tracking-tight">
                AI Studio Management
              </h1>
            </div>

            {activeTab === "gateway" && (
              <div className="flex items-center gap-2.5 self-start sm:self-center shrink-0">
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="h-9 px-3.5 rounded-xl bg-white border border-[#7A3E2D]/30 hover:bg-[#FFF8F4] text-[#4C0816] text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    restart_alt
                  </span>
                  <span>Reset Defaults</span>
                </button>

                <button
                  type="button"
                  disabled={testing}
                  onClick={handleTestConnection}
                  className="h-9 px-4 rounded-xl bg-[#2D6A4F] hover:bg-[#1B4332] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    network_check
                  </span>
                  <span>
                    {testing ? "Pinging Gateway..." : "Test Gateway Connection"}
                  </span>
                </button>
              </div>
            )}
          </div>

          <nav
            aria-label="AI Studio Sections"
            className="flex flex-wrap items-center gap-1.5 bg-[#F3EDE9] p-1.5 rounded-2xl border border-[#7A3E2D]/20 w-fit"
          >
            {STUDIO_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#4C0816] text-[#FFDEA4] shadow-sm"
                      : "text-[#71594D] hover:bg-white/70 hover:text-[#4C0816]"
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {tab.icon}
                  </span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* Tab 1: Overview */}
        {activeTab === "overview" && (
          <OverviewPanel
            overview={overview}
            loading={loadingOverview}
            range={range}
            onRangeChange={(next) => setRange(next)}
            onSelectOptionTab={(opt) => setActiveTab(opt)}
          />
        )}

        {/* Tabs 2–4: Option Panels */}
        {isOptionTab(activeTab) && (
          <OptionPanel
            option={activeTab}
            optionStats={overview?.options?.[activeTab]}
            summary={overview?.summary}
            onOptionUpdated={() => fetchOverview(range)}
            onShowToast={showToast}
          />
        )}

        {/* Tab 5: Gateway & Keys (Preserved 9Router Management) */}
        {activeTab === "gateway" && (
          <div className="flex flex-col gap-5">
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="bg-white rounded-xl border border-[#7A3E2D]/40 p-4 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
                    AI Gateway Endpoint
                  </span>
                  <span className="material-symbols-outlined text-[18px] text-[#4C0816]">
                    router
                  </span>
                </div>
                <div
                  className="mt-2 font-mono text-sm font-bold text-[#4C0816] truncate"
                  title={config.proxy_url}
                >
                  {config.proxy_url}
                </div>
                <span className="text-[11px] text-[#71594D] mt-1">
                  OpenAI-Compatible Gateway
                </span>
              </div>

              <div className="bg-white rounded-xl border border-[#7A3E2D]/40 p-4 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
                    AI Microservice (Port 8001)
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      config.ai_service_online
                        ? "bg-[#D8F3DC] text-[#2D6A4F]"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {config.ai_service_online ? "ONLINE" : "OFFLINE"}
                  </span>
                </div>
                <div className="mt-2 font-mono text-sm font-bold text-[#1D1B19]">
                  {config.ai_microservice_url || "http://127.0.0.1:8001"}
                </div>
                <span className="text-[11px] text-[#71594D] mt-1">
                  Hot-Reloads on Save
                </span>
              </div>

              <div className="bg-white rounded-xl border border-[#7A3E2D]/40 p-4 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
                    Active Studio Models
                  </span>
                  <span className="material-symbols-outlined text-[18px] text-[#B45309]">
                    hub
                  </span>
                </div>
                <div className="mt-2 font-mono text-xs font-bold text-[#4C0816] truncate">
                  LLM: {config.llm_model}
                </div>
                <span className="text-[11px] text-[#71594D] font-mono truncate mt-0.5">
                  IMG: {config.image_model}
                </span>
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <form
                onSubmit={handleSaveConfig}
                className="lg:col-span-7 bg-white rounded-xl border border-[#7A3E2D]/50 p-5 shadow-sm flex flex-col gap-4"
              >
                <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center">
                      <span className="material-symbols-outlined text-[18px]">
                        key
                      </span>
                    </div>
                    <div>
                      <h2 className="font-headline text-base font-bold text-[#4C0816]">
                        AI Gateway &amp; Keys
                      </h2>
                      <p className="text-[11px] text-[#71594D]">
                        Persisted in PostgreSQL system_settings and pushed live to the AI Microservice.
                      </p>
                    </div>
                  </div>
                  {loadingConfig && (
                    <span className="text-xs text-[#71594D]">Loading...</span>
                  )}
                </div>

                <div className="space-y-3.5 text-xs">
                  <div className="flex flex-col gap-1">
                    <label className="font-bold text-[#4C0816] uppercase tracking-wider text-[11px]">
                      Gateway Base Endpoint Address (URL)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={config.proxy_url}
                        onChange={(e) =>
                          setConfig({ ...config, proxy_url: e.target.value })
                        }
                        placeholder="http://127.0.0.1:20128/v1"
                        className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#7A3E2D]/35 bg-[#FFF8F4] font-mono font-bold text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                      />
                      <span className="material-symbols-outlined text-[16px] text-[#71594D] absolute left-3 top-1/2 -translate-y-1/2">
                        dns
                      </span>
                    </div>
                    <span className="text-[11px] text-[#71594D]">
                      Standard local gateway address:{" "}
                      <code className="font-mono font-bold">
                        http://127.0.0.1:20128/v1
                      </code>
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="font-bold text-[#4C0816] uppercase tracking-wider text-[11px]">
                      Gateway API Key / Bearer Token
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type={showKey ? "text" : "password"}
                        required
                        value={config.api_key}
                        onChange={(e) =>
                          setConfig({ ...config, api_key: e.target.value })
                        }
                        placeholder="sk-9router-..."
                        className="w-full h-10 pl-9 pr-20 rounded-xl border border-[#7A3E2D]/35 bg-[#FFF8F4] font-mono font-bold text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                      />
                      <span className="material-symbols-outlined text-[16px] text-[#71594D] absolute left-3">
                        vpn_key
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowKey((s) => !s)}
                        className="absolute right-2.5 px-2 py-1 rounded-lg bg-white border border-[#7A3E2D]/20 text-[10px] font-bold text-[#4C0816] cursor-pointer"
                      >
                        {showKey ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="font-bold text-[#4C0816] uppercase tracking-wider text-[11px]">
                        Multimodal NLP &amp; Feasibility Model (RQ1/RQ3)
                      </label>
                      <input
                        type="text"
                        required
                        value={config.llm_model}
                        onChange={(e) =>
                          setConfig({ ...config, llm_model: e.target.value })
                        }
                        placeholder="ag/gemini-3.8-flash-high"
                        className="w-full h-9 px-3 rounded-xl border border-[#7A3E2D]/35 bg-[#FFF8F4] font-mono font-bold text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="font-bold text-[#4C0816] uppercase tracking-wider text-[11px]">
                        2D Cake Concept Synthesis Model
                      </label>
                      <input
                        type="text"
                        required
                        value={config.image_model}
                        onChange={(e) =>
                          setConfig({ ...config, image_model: e.target.value })
                        }
                        placeholder="ag/gemini-3.1-flash-image"
                        className="w-full h-9 px-3 rounded-xl border border-[#7A3E2D]/35 bg-[#FFF8F4] font-mono font-bold text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="font-bold text-[#4C0816] uppercase tracking-wider text-[11px]">
                      Fallback NLP Model
                    </label>
                    <input
                      type="text"
                      required
                      value={config.fallback_llm_model}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          fallback_llm_model: e.target.value,
                        })
                      }
                      placeholder="gpt-4o-mini"
                      className="w-full h-9 px-3 rounded-xl border border-[#7A3E2D]/35 bg-[#FFF8F4] font-mono font-bold text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#7A3E2D]/15">
                  <button
                    type="submit"
                    disabled={saving}
                    className="h-10 px-5 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[16px] text-[#FFDEA4]">
                      save
                    </span>
                    <span>
                      {saving
                        ? "Saving & Syncing..."
                        : "Save & Push to AI Microservice"}
                    </span>
                  </button>
                </div>
              </form>

              <section className="lg:col-span-5 bg-white rounded-xl border border-[#7A3E2D]/50 p-5 shadow-sm flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
                  <div>
                    <h2 className="font-headline text-base font-bold text-[#4C0816]">
                      Live Gateway Diagnostic &amp; Model Discovery
                    </h2>
                    <p className="text-[11px] text-[#71594D]">
                      Verify connectivity to {config.proxy_url}/models
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-[20px] text-[#2D6A4F]">
                    speed
                  </span>
                </div>

                {!testResult ? (
                  <div className="p-6 rounded-xl bg-[#FFF8F4] border border-dashed border-[#7A3E2D]/30 text-center flex flex-col items-center gap-2">
                    <span className="material-symbols-outlined text-[28px] text-[#71594D]">
                      router
                    </span>
                    <p className="text-xs font-semibold text-[#4C0816]">
                      Click &ldquo;Test Gateway Connection&rdquo; to probe the endpoint
                    </p>
                    <p className="text-[11px] text-[#71594D]">
                      Verifies round-trip latency, HTTP status, and available model IDs from your gateway instance.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    <div
                      className={`p-3.5 rounded-xl border flex items-center justify-between ${
                        testResult.reachable
                          ? "bg-[#D8F3DC]/60 border-[#2D6A4F]/30 text-[#1B4332]"
                          : "bg-red-50 border-red-200 text-red-800"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[18px]">
                          {testResult.reachable ? "check_circle" : "error"}
                        </span>
                        <span className="font-bold">
                          {testResult.reachable
                            ? "Gateway Reachable"
                            : "Endpoint Unreachable"}
                        </span>
                      </div>
                      <span className="font-mono font-bold">
                        HTTP {testResult.http_status || "ERR"} •{" "}
                        {testResult.latency_ms} ms
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 text-[11px] text-[#544243]">
                      {testResult.detail}
                    </div>

                    {testResult.models_sample &&
                      testResult.models_sample.length > 0 && (
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
                            Discovered Gateway Models (Click to Assign LLM):
                          </span>
                          <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-1">
                            {testResult.models_sample.map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => {
                                  setConfig((prev) => ({
                                    ...prev,
                                    llm_model: m,
                                  }));
                                  showToast(
                                    `Selected '${m}' as Primary Multimodal LLM.`
                                  );
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] font-mono text-[11px] font-bold border border-[#7A3E2D]/20 cursor-pointer"
                              >
                                {m}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 text-[11px] text-[#544243] space-y-1">
                  <div className="font-bold text-[#4C0816]">
                    Architecture Routing Notes:
                  </div>
                  <p>
                    • <strong>Option 1 (Form)</strong>,{" "}
                    <strong>Option 2 (Voice &amp; Prompt)</strong>, and{" "}
                    <strong>Option 3 (2D Canvas)</strong> route through the AI
                    Microservice on Port 8001 to your configured gateway address.
                  </p>
                  <p>
                    • Updating the key or endpoint here immediately updates both
                    PostgreSQL (<code className="font-mono">system_settings</code>)
                    and the live AI runtime without restarting containers.
                  </p>
                </div>
              </section>
            </div>
          </div>
        )}
      </div>

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[10001] bg-[#280006] text-white px-4 py-2.5 rounded-xl shadow-xl border border-[#C9A45C]/50 flex items-center gap-2.5 text-xs">
          <span className="material-symbols-outlined text-[16px] text-[#FFDEA4]">
            check_circle
          </span>
          <span>{toastMessage}</span>
        </div>
      )}
    </>
  );
}
