export type LiveSyncTopic = "pricing" | "capacity" | "catalog";

const CHANNEL_NAME = "customcakeai_live_sync";
const STORAGE_KEY = "customcakeai_live_sync_v1";
const DOM_EVENT_NAME = "customcakeai-live-sync";

const LEGACY_TOPIC_EVENTS: Record<LiveSyncTopic, string> = {
  pricing: "pricing-updated",
  capacity: "capacity-updated",
  catalog: "catalog-updated",
};

export function broadcastLiveSync(topic: LiveSyncTopic): void {
  if (typeof window === "undefined") return;
  const payload = { topic, ts: Date.now(), nonce: Math.random() };

  try {
    window.dispatchEvent(new CustomEvent(DOM_EVENT_NAME, { detail: payload }));
    const legacyEvent = LEGACY_TOPIC_EVENTS[topic];
    if (legacyEvent) {
      window.dispatchEvent(new CustomEvent(legacyEvent, { detail: payload }));
    }
  } catch {
    // Ignore DOM event errors
  }

  try {
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage(payload);
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel errors
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function subscribeLiveSync(
  topics: LiveSyncTopic[],
  onUpdate: (topic?: LiveSyncTopic) => void | Promise<void>,
  pollMs = 3000
): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const topicSet = new Set<LiveSyncTopic>(topics);
  let lastTriggerAt = 0;

  const trigger = (topic?: LiveSyncTopic) => {
    const now = Date.now();
    // Tiny 150ms coalescing guard against simultaneous BroadcastChannel + storage + DOM events
    if (topic && now - lastTriggerAt < 150) {
      return;
    }
    lastTriggerAt = now;
    try {
      void onUpdate(topic);
    } catch {
      // Ignore callback errors
    }
  };

  let channel: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (event: MessageEvent) => {
        const topic = event?.data?.topic as LiveSyncTopic | undefined;
        if (!topic || topicSet.has(topic)) {
          trigger(topic);
        }
      };
    }
  } catch {
    channel = null;
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue);
      const topic = parsed?.topic as LiveSyncTopic | undefined;
      if (!topic || topicSet.has(topic)) {
        trigger(topic);
      }
    } catch {
      trigger();
    }
  };

  const handleDomSync = (event: Event) => {
    const detail = (event as CustomEvent)?.detail;
    const topic = detail?.topic as LiveSyncTopic | undefined;
    if (!topic || topicSet.has(topic)) {
      trigger(topic);
    }
  };

  const handleLegacyPricing = () => trigger("pricing");
  const handleLegacyCapacity = () => trigger("capacity");
  const handleLegacyCatalog = () => trigger("catalog");

  const handleFocus = () => trigger();
  const handleVisibility = () => {
    if (document.visibilityState === "visible") {
      trigger();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(DOM_EVENT_NAME, handleDomSync);
  if (topicSet.has("pricing")) {
    window.addEventListener("pricing-updated", handleLegacyPricing);
  }
  if (topicSet.has("capacity")) {
    window.addEventListener("capacity-updated", handleLegacyCapacity);
  }
  if (topicSet.has("catalog")) {
    window.addEventListener("catalog-updated", handleLegacyCatalog);
  }
  window.addEventListener("focus", handleFocus);
  document.addEventListener("visibilitychange", handleVisibility);

  const intervalId =
    pollMs > 0
      ? window.setInterval(() => {
          if (document.visibilityState === "visible") {
            trigger();
          }
        }, pollMs)
      : null;

  return () => {
    try {
      channel?.close();
    } catch {
      // Ignore close errors
    }
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(DOM_EVENT_NAME, handleDomSync);
    if (topicSet.has("pricing")) {
      window.removeEventListener("pricing-updated", handleLegacyPricing);
    }
    if (topicSet.has("capacity")) {
      window.removeEventListener("capacity-updated", handleLegacyCapacity);
    }
    if (topicSet.has("catalog")) {
      window.removeEventListener("catalog-updated", handleLegacyCatalog);
    }
    window.removeEventListener("focus", handleFocus);
    document.removeEventListener("visibilitychange", handleVisibility);
    if (intervalId !== null) {
      window.clearInterval(intervalId);
    }
  };
}
