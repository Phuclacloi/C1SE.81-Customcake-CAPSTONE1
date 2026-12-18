"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import Icon from "@/components/Common/Icon";
import { useCartStore, DEFAULT_DELIVERY_INFO, isItemSnackOrBeverage } from "@/stores/cartStore";
import { useAuthStore, MOCK_MEMBER_USER, SavedAddress } from "@/stores/authStore";
import { PlaceSuggestion } from "@/app/api/places/route";
import DatePickerCalendar, { formatDateEnglish, toISODateString } from "./DatePickerCalendar";
import { useClientTranslation } from "@/i18n/useClientTranslation";
import { subscribeLiveSync } from "@/lib/liveSync";
import TimePicker, {
  parseTimeSlotTo24h,
  getVnNowClock,
  findNextValidMinutesToday,
  minutesTo24h,
  formatTimeToEnglish,
} from "./TimePicker";

interface DaNangLocation {
  name: string;
  address: string;
  district: string;
  distanceKm: number;
  lat: number;
  lng: number;
}

const BAKERY_ORIGIN = {
  address: "439 Phan Chau Trinh, Binh Thuan, Hai Chau, Da Nang",
  name: "CustomCakeAI Central Atelier",
  lat: 16.0544,
  lng: 108.2195,
};

const DA_NANG_LOCATIONS: DaNangLocation[] = [
  {
    name: "Cham Sculpture Museum",
    address: "02 2 Thang 9 Street, Binh Hien, Hai Chau, Da Nang",
    district: "Hai Chau District, Da Nang City",
    distanceKm: 1.3,
    lat: 16.0601,
    lng: 108.2227,
  },
  {
    name: "Dragon Bridge (West Gate)",
    address: "Dragon Bridge Entrance, Nguyen Van Linh, Hai Chau, Da Nang",
    district: "Hai Chau District, Da Nang City",
    distanceKm: 1.4,
    lat: 16.0611,
    lng: 108.2208,
  },
  {
    name: "Tran Phu High Street Center",
    address: "123 Tran Phu, Hai Chau 1, Hai Chau, Da Nang",
    district: "Hai Chau District, Da Nang City",
    distanceKm: 2.1,
    lat: 16.0682,
    lng: 108.2235,
  },
  {
    name: "Bach Dang Riverside Walk",
    address: "45 Bach Dang, Thach Thang, Hai Chau, Da Nang",
    district: "Hai Chau District, Da Nang City",
    distanceKm: 2.4,
    lat: 16.0715,
    lng: 108.2241,
  },
  {
    name: "Han River Bridge (East Side)",
    address: "Han River Bridge Entrance, An Hai Bac, Son Tra, Da Nang",
    district: "Son Tra District, Da Nang City",
    distanceKm: 3.3,
    lat: 16.0722,
    lng: 108.2289,
  },
  {
    name: "Con Market Trading Center",
    address: "290 Hung Vuong, Vinh Trung, Hai Chau, Da Nang",
    district: "Hai Chau District, Da Nang City",
    distanceKm: 2.2,
    lat: 16.0689,
    lng: 108.2134,
  },
  {
    name: "Dien Bien Phu Avenue",
    address: "234 Dien Bien Phu, Chinh Gian, Thanh Khe, Da Nang",
    district: "Thanh Khe District, Da Nang City",
    distanceKm: 3.8,
    lat: 16.0645,
    lng: 108.1912,
  },
  {
    name: "My Khe Beachfront Promenade",
    address: "Vo Nguyen Giap, Phuoc My, Son Tra, Da Nang",
    district: "Son Tra District, Da Nang City",
    distanceKm: 4.2,
    lat: 16.0605,
    lng: 108.2468,
  },
  {
    name: "Hoa Xuan Urban Residence",
    address: "29 Thang 3 Street, Hoa Xuan, Cam Le, Da Nang",
    district: "Cam Le District, Da Nang City",
    distanceKm: 5.9,
    lat: 16.0089,
    lng: 108.2156,
  },
  {
    name: "Marble Mountains (Ngu Hanh Son)",
    address: "81 Huyen Tran Cong Chua, Hoa Hai, Ngu Hanh Son, Da Nang",
    district: "Ngu Hanh Son District, Da Nang City",
    distanceKm: 9.7,
    lat: 16.0025,
    lng: 108.2635,
  },
  {
    name: "Da Nang University of Technology",
    address: "54 Nguyen Luong Bang, Hoa Khanh Bac, Lien Chieu, Da Nang",
    district: "Lien Chieu District, Da Nang City",
    distanceKm: 10.6,
    lat: 16.0748,
    lng: 108.1528,
  },
  {
    name: "Linh Ung Pagoda - Son Tra Peak",
    address: "Bai But, Son Tra Peninsula, Tho Quang, Son Tra, Da Nang",
    district: "Son Tra District, Da Nang City",
    distanceKm: 13.3,
    lat: 16.1012,
    lng: 108.2778,
  },
  {
    name: "Hai Van Pass Summit Lookout",
    address: "Hai Van Pass, Hoa Hiep Bac, Lien Chieu, Da Nang",
    district: "Lien Chieu District, Da Nang City",
    distanceKm: 29.4,
    lat: 16.1914,
    lng: 108.1345,
  },
  {
    name: "Ba Na Hills Resort Gateway",
    address: "Hoa Ninh, Hoa Vang, Da Nang",
    district: "Hoa Vang District, Da Nang City",
    distanceKm: 30.0,
    lat: 15.9989,
    lng: 107.9892,
  },
  {
    name: "Hoi An Ancient Heritage Town",
    address: "Tran Phu, Minh An, Hoi An, Quang Nam",
    district: "Quang Nam Province",
    distanceKm: 30.3,
    lat: 15.8801,
    lng: 108.338,
  },
];

export default function CheckoutView() {
  const { locale, t } = useClientTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    items: cartItems,
    expressItem,
    appliedVoucher,
    applyVoucherAsync,
    removeVoucher,
    deliveryInfo,
    setDeliveryInfo,
    clearCart,
    clearExpressItem,
  } = useCartStore();

  const [checkoutVoucherInput, setCheckoutVoucherInput] = useState("");
  const [checkoutVoucherFeedback, setCheckoutVoucherFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isApplyingVoucher, setIsApplyingVoucher] = useState(false);

  const isExpressMode = searchParams.get("mode") === "express" && Boolean(expressItem);
  const items = useMemo(
    () => (isExpressMode && expressItem ? [expressItem] : cartItems),
    [isExpressMode, expressItem, cartItems]
  );

  const clearCompletedStudioSession = (orderedBlueprintIds: string[] = []) => {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.removeItem("cakeai_studio_state_v1");
      window.sessionStorage.removeItem("cakeai_studio_active_job_v1");
      window.localStorage.setItem("cakeai_studio_last_ordered_at", String(Date.now()));
      const cleanIds = orderedBlueprintIds.filter((id): id is string => Boolean(id && id.trim()));
      if (cleanIds.length > 0) {
        const raw = window.localStorage.getItem("cakeai_studio_ordered_blueprints_v1");
        const prev: string[] = raw ? JSON.parse(raw) : [];
        const merged = Array.from(new Set([...cleanIds, ...(Array.isArray(prev) ? prev : [])])).slice(0, 30);
        window.localStorage.setItem("cakeai_studio_ordered_blueprints_v1", JSON.stringify(merged));
      }
    } catch {
      // Ignore storage quota errors
    }
  };

  const clearCheckedOutItems = () => {
    const bpIds = items
      .map((it) => it.customization?.blueprintId)
      .filter((id): id is string => Boolean(id));
    clearCompletedStudioSession(bpIds);
    if (isExpressMode) {
      clearExpressItem();
    } else {
      clearCart();
    }
  };

  const saveRecentOrderCode = (orderCode: string, phone: string) => {
    if (typeof window === "undefined" || !orderCode) return;
    try {
      const cleanCode = orderCode.replace(/^#/, "").trim();
      if (!cleanCode) return;
      const existingRaw = localStorage.getItem("customcakeai_recent_orders");
      const existing: Array<{ code: string; phone?: string; createdAt?: string }> = existingRaw
        ? JSON.parse(existingRaw)
        : [];
      const filtered = Array.isArray(existing)
        ? existing.filter((entry) => entry && entry.code !== cleanCode)
        : [];
      const next = [
        { code: cleanCode, phone: phone.trim(), createdAt: new Date().toISOString() },
        ...filtered,
      ].slice(0, 25);
      localStorage.setItem("customcakeai_recent_orders", JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const { user, token: storeToken, continueAsGuest, loginAsMember } = useAuthStore();

  const [fulfillmentType, setFulfillmentType] = useState<"delivery" | "pickup">(
    deliveryInfo?.fulfillmentType || "delivery"
  );
  const [paymentMethod, setPaymentMethod] = useState<"VIETQR" | "COD">("VIETQR");

  const handleFulfillmentChange = (type: "delivery" | "pickup") => {
    setFulfillmentType(type);
    setDeliveryInfo({ fulfillmentType: type });
  };

  const [customerName, setCustomerName] = useState(user?.name || "");
  const [customerPhone, setCustomerPhone] = useState(user?.phone || "");
  const [customerEmail, setCustomerEmail] = useState(user?.email || "");

  const [selectedSavedAddressId, setSelectedSavedAddressId] = useState<string | null>(
    user?.savedAddresses?.find((a) => a.isDefault)?.id || user?.savedAddresses?.[0]?.id || null
  );

  const [createAccountWithOrder, setCreateAccountWithOrder] = useState(false);
  const [accountPassword, setAccountPassword] = useState("");

  const initialAddress =
    deliveryInfo?.streetAddress ||
    user?.savedAddresses?.find((a) => a.isDefault)?.streetAddress ||
    DEFAULT_DELIVERY_INFO.streetAddress;
  const initialDistrict =
    deliveryInfo?.district ||
    user?.savedAddresses?.find((a) => a.isDefault)?.district ||
    DEFAULT_DELIVERY_INFO.district;
  const initialDistance =
    deliveryInfo?.distanceKm ??
    (user?.savedAddresses?.find((a) => a.isDefault)?.distanceKm ||
      DEFAULT_DELIVERY_INFO.distanceKm);

  const [streetAddress, setStreetAddress] = useState(initialAddress);
  const [district, setDistrict] = useState(initialDistrict);
  const [currentDistance, setCurrentDistance] = useState<number>(initialDistance);
  const [isAutocompleteOpen, setIsAutocompleteOpen] = useState(false);
  const [placesList, setPlacesList] = useState<PlaceSuggestion[]>([]);
  const [isLoadingPlaces, setIsLoadingPlaces] = useState(false);
  const [selectedPlaceInfo, setSelectedPlaceInfo] = useState<PlaceSuggestion | null>(
    initialAddress
      ? {
          id: deliveryInfo?.placeId || "dtu-1",
          iconType: "history",
          mainText: initialAddress.split(",")[0],
          secondaryText: initialDistrict,
          fullAddress: initialAddress,
          lat: deliveryInfo?.lat || DEFAULT_DELIVERY_INFO.lat,
          lng: deliveryInfo?.lng || DEFAULT_DELIVERY_INFO.lng,
          distanceKm: initialDistance,
          trafficCondition: deliveryInfo?.trafficCondition || "MODERATE",
          trafficStatusText:
            deliveryInfo?.trafficStatusText || "Moderate traffic in this sector",
          trafficSubtext:
            deliveryInfo?.trafficSubtext ||
            "Estimated 18-22 mins transit from 439 Phan Chau Trinh",
        }
      : null
  );
  const autocompleteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user) {
      setCustomerName(user.name || "");
      setCustomerPhone(user.phone || "");
      setCustomerEmail(user.email || "");
      const defaultAddr =
        user.savedAddresses?.find((a) => a.isDefault) || user.savedAddresses?.[0];
      if (defaultAddr && (!deliveryInfo?.streetAddress || deliveryInfo.placeId === "dtu-1")) {
        setSelectedSavedAddressId(defaultAddr.id);
        setStreetAddress(defaultAddr.streetAddress);
        setDistrict(defaultAddr.district);
        setCurrentDistance(defaultAddr.distanceKm);
        setSelectedPlaceInfo({
          id: defaultAddr.id,
          mainText: defaultAddr.streetAddress.split(",")[0],
          secondaryText: defaultAddr.district,
          fullAddress: defaultAddr.streetAddress,
          lat: defaultAddr.lat,
          lng: defaultAddr.lng,
          distanceKm: defaultAddr.distanceKm,
          durationMins: Math.round(defaultAddr.distanceKm * 1.3),
          iconType: "place",
          trafficCondition: "NORMAL",
          trafficStatusText: "",
          trafficSubtext: `${defaultAddr.distanceKm.toFixed(1)} km`,
        });
        setDeliveryInfo({
          streetAddress: defaultAddr.streetAddress,
          district: defaultAddr.district,
          distanceKm: defaultAddr.distanceKm,
          lat: defaultAddr.lat,
          lng: defaultAddr.lng,
          placeId: defaultAddr.id,
        });
      } else if (!defaultAddr && !deliveryInfo?.streetAddress) {
        setSelectedSavedAddressId(null);
        setStreetAddress("");
        setDistrict(DEFAULT_DELIVERY_INFO.district);
        setCurrentDistance(0);
        setSelectedPlaceInfo(null);
      }
    } else {
      setSelectedSavedAddressId(null);
      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
    }
  }, [user]);

  useEffect(() => {
    if (deliveryInfo) {
      if (deliveryInfo.fulfillmentType && deliveryInfo.fulfillmentType !== fulfillmentType) {
        setFulfillmentType(deliveryInfo.fulfillmentType);
      }
      if ((deliveryInfo.streetAddress || "") !== streetAddress) {
        setStreetAddress(deliveryInfo.streetAddress || "");
      }
      if (deliveryInfo.district && deliveryInfo.district !== district) {
        setDistrict(deliveryInfo.district);
      }
      if (
        typeof deliveryInfo.distanceKm === "number" &&
        deliveryInfo.distanceKm !== currentDistance
      ) {
        setCurrentDistance(deliveryInfo.distanceKm);
      }
      if (!deliveryInfo.streetAddress) {
        setSelectedPlaceInfo(null);
      } else if (deliveryInfo.placeId && deliveryInfo.placeId !== selectedPlaceInfo?.id) {
        setSelectedPlaceInfo({
          id: deliveryInfo.placeId,
          iconType: "history",
          mainText: deliveryInfo.streetAddress.split(",")[0],
          secondaryText: deliveryInfo.district,
          fullAddress: deliveryInfo.streetAddress,
          lat: deliveryInfo.lat,
          lng: deliveryInfo.lng,
          distanceKm: deliveryInfo.distanceKm,
          trafficCondition: deliveryInfo.trafficCondition || "MODERATE",
          trafficStatusText:
            deliveryInfo.trafficStatusText || "Moderate traffic in this sector",
          trafficSubtext:
            deliveryInfo.trafficSubtext ||
            "Estimated transit from 439 Phan Chau Trinh",
        });
      }
    }
  }, [deliveryInfo]);

  const [deliveryDateIso, setDeliveryDateIso] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return toISODateString(d);
  });
  const [deliveryDate, setDeliveryDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return formatDateEnglish(d);
  });
  const [capacityGate, setCapacityGate] = useState<{
    target_date: string;
    max_capacity: number;
    current_active_orders: number;
    remaining_slots: number;
    is_available: boolean;
    is_closed: boolean;
    emergency_pause: boolean;
    message: string;
  } | null>(null);
  const [timeSlot, setTimeSlot] = useState("14:00 – 15:00 (Afternoon)");
  const [specialNotes, setSpecialNotes] = useState(
    "Please call 15 minutes before arrival. Ring doorbell twice."
  );
  const emailReceiptIncluded = true;

  type CheckoutStage = "DETAILS_CONFIRMATION" | "VIETQR_PAYMENT" | "PAYMENT_SUCCESS";
  const [checkoutStage, setCheckoutStage] = useState<CheckoutStage>("DETAILS_CONFIRMATION");
  const [isPaymentConfirmed, setIsPaymentConfirmed] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [invoiceSnapshot, setInvoiceSnapshot] = useState<{
    orderCode: string;
    issuedDateLabel: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    fulfillmentType: "delivery" | "pickup";
    streetAddress: string;
    distanceKm: number;
    deliveryDate: string;
    timeSlot: string;
    paymentMethod: "COD" | "VIETQR";
    isPaid: boolean;
    items: Array<{
      id: string;
      cakeName: string;
      sizeLabel: string;
      spongeLabel: string;
      letteringText?: string;
      quantity: number;
      lineTotal: number;
    }>;
    subtotalItemsAndDelivery: number;
    taxAmount: number;
    totalAmount: number;
    shippingFee: number;
    isTestMode: boolean;
  } | null>(null);
  const [countdownSeconds, setCountdownSeconds] = useState(15 * 60); // 15:00
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isWebhookVerified, setIsWebhookVerified] = useState(false);

  const [createdOrderCode, setCreatedOrderCode] = useState<string>("");
  const [createdOrderId, setCreatedOrderId] = useState<string>("");
  const [vietQrInfo, setVietQrInfo] = useState<{
    qr_data_url?: string;
    vietqr_url: string;
    sepay_qr_url: string;
    bank_name: string;
    account_number: string;
    account_name: string;
    transfer_content: string;
    clean_memo?: string;
    amount: number;
  } | null>(null);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [orderSubmitError, setOrderSubmitError] = useState<string>("");
  const [isTest1dMode, setIsTest1dMode] = useState(false);
  const [testAmountChoice, setTestAmountChoice] = useState<number>(2000); // 2,000 VND (recommended) or 1 VND

  useEffect(() => {
    if (checkoutStage !== "VIETQR_PAYMENT") return;
    const timer = setInterval(() => {
      setCountdownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [checkoutStage]);

  const formatCountdown = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, "0")}:${remainingSecs.toString().padStart(2, "0")}`;
  };

  const handleCopyToast = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setToastMessage(label);
    setTimeout(() => setToastMessage(null), 2500);
  };

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        autocompleteRef.current &&
        !autocompleteRef.current.contains(e.target as Node)
      ) {
        setIsAutocompleteOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    let active = true;
    const fetchPlaces = async () => {
      if (!streetAddress.trim()) {
        setPlacesList([]);
        return;
      }
      setIsLoadingPlaces(true);
      try {
        const res = await fetch(
          `/api/places?q=${encodeURIComponent(streetAddress.trim())}`
        );
        if (res.ok) {
          const data: PlaceSuggestion[] = await res.json();
          if (active) {
            setPlacesList(data);
            if (data.length > 0 && streetAddress.trim().length >= 3) {
              const top = data[0];
              setCurrentDistance(top.distanceKm);
              setSelectedPlaceInfo(top);
              if (top.secondaryText) setDistrict(top.secondaryText);
            } else if (data.length === 0 && streetAddress.trim().length >= 5) {
              // Address not in quick dictionary, let Google Maps geocode the raw text
              setSelectedPlaceInfo(null);
            }
          }
        }
      } catch (err) {
        console.error("Places API fetch error:", err);
      } finally {
        if (active) setIsLoadingPlaces(false);
      }
    };

    const timer = setTimeout(fetchPlaces, 120);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [streetAddress]);

  const handleSelectLocation = (loc: PlaceSuggestion) => {
    setStreetAddress(loc.fullAddress);
    setDistrict(loc.secondaryText);
    setCurrentDistance(loc.distanceKm);
    setSelectedPlaceInfo(loc);
    setIsAutocompleteOpen(false);

    setDeliveryInfo({
      streetAddress: loc.fullAddress,
      district: loc.secondaryText,
      distanceKm: loc.distanceKm,
      lat: loc.lat,
      lng: loc.lng,
      placeId: loc.id,
      trafficCondition: loc.trafficCondition,
      trafficStatusText: loc.trafficStatusText,
      trafficSubtext: loc.trafficSubtext,
    });
  };

  const handleSelectSavedAddress = (addr: SavedAddress) => {
    setSelectedSavedAddressId(addr.id);
    setStreetAddress(addr.streetAddress);
    setDistrict(addr.district);
    setCurrentDistance(addr.distanceKm);
    if (addr.recipientName) setCustomerName(addr.recipientName);
    if (addr.phone) setCustomerPhone(addr.phone);
    setSelectedPlaceInfo({
      id: addr.id,
      mainText: addr.streetAddress.split(",")[0],
      secondaryText: addr.district,
      fullAddress: addr.streetAddress,
      lat: addr.lat,
      lng: addr.lng,
      distanceKm: addr.distanceKm,
      durationMins: Math.round(addr.distanceKm * 1.3),
      iconType: "place",
      trafficCondition: "NORMAL",
      trafficStatusText: "",
      trafficSubtext: `${addr.distanceKm.toFixed(1)} km`,
    });
    setDeliveryInfo({
      streetAddress: addr.streetAddress,
      district: addr.district,
      distanceKm: addr.distanceKm,
      lat: addr.lat,
      lng: addr.lng,
      placeId: addr.id,
    });
    setIsAutocompleteOpen(false);
  };

  const handleAddressChange = (val: string) => {
    setStreetAddress(val);
    setIsAutocompleteOpen(true);
    setDeliveryInfo({
      streetAddress: val,
    });
  };

  const handleTriggerLocate = async (targetAddr?: string) => {
    const q = (targetAddr || streetAddress).trim();
    if (!q) return;

    try {
      const res = await fetch(`/api/places?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data: PlaceSuggestion[] = await res.json();
        if (data.length > 0) {
          handleSelectLocation(data[0]);
          return;
        }
      }
      // If no specific suggestion matched, direct Google Maps to pin address text directly
      setSelectedPlaceInfo(null);
      setIsAutocompleteOpen(false);
    } catch (err) {
      console.error("Geocoding lookup error:", err);
      setSelectedPlaceInfo(null);
    }
  };

  const handleAddressKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      setIsAutocompleteOpen(false);
      if (placesList.length > 0) {
        handleSelectLocation(placesList[0]);
      } else {
        handleTriggerLocate();
      }
    }
  };

  const renderHighlightedText = (text: string, query: string) => {
    if (!query.trim()) return text;
    const cleanQ = query.trim().toLowerCase();
    const idx = text.toLowerCase().indexOf(cleanQ);
    if (idx === -1) {
      const words = cleanQ.split(/\s+/).filter((w) => w.length > 1);
      if (words.length === 0) return text;
      const regex = new RegExp(`(${words.join("|")})`, "gi");
      const parts = text.split(regex);
      return parts.map((part, i) =>
        words.some((w) => part.toLowerCase().includes(w)) ? (
          <strong key={i} className="font-extrabold text-[#202124]">
            {part}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        )
      );
    }
    const before = text.slice(0, idx);
    const match = text.slice(idx, idx + cleanQ.length);
    const after = text.slice(idx + cleanQ.length);
    return (
      <>
        <span>{before}</span>
        <strong className="font-extrabold text-[#202124]">{match}</strong>
        <span>{after}</span>
      </>
    );
  };

  const rawCakeSubtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );
  const cakeSubtotal = isTest1dMode ? testAmountChoice : (rawCakeSubtotal > 0 ? rawCakeSubtotal : 320000);
  const discountAmount = useMemo(() => {
    if (isTest1dMode || !appliedVoucher || rawCakeSubtotal <= 0) return 0;
    if (appliedVoucher.minOrderValue && rawCakeSubtotal < appliedVoucher.minOrderValue) return 0;
    if (appliedVoucher.type === "PERCENT") {
      const raw = Math.round((rawCakeSubtotal * appliedVoucher.value) / 100);
      return appliedVoucher.maxDiscountAmount
        ? Math.min(raw, appliedVoucher.maxDiscountAmount)
        : raw;
    }
    return Math.min(appliedVoucher.value, rawCakeSubtotal);
  }, [isTest1dMode, appliedVoucher, rawCakeSubtotal]);
  const taxableBase = Math.max(0, cakeSubtotal - discountAmount);
  const taxAmount = isTest1dMode ? 0 : Math.round(taxableBase - taxableBase / 1.1); // 10% VAT Included (Vietnamese B2C Retail Standard)

  const isDelivery = fulfillmentType === "delivery";
  const isOver10Km = isDelivery && currentDistance > 10.0;

  const isFreeShip500K = isDelivery && !isOver10Km && cakeSubtotal >= 500000;
  const freeShipRemaining = Math.max(0, 500000 - cakeSubtotal);

  // Consolidated Delivery Detection: cart has BOTH ready-to-eat/chilled snacks/cheesecakes AND bespoke/celebration cakes
  const isConsolidatedCart = useMemo(() => {
    if (!items || items.length === 0) return false;
    let hasReadyToEat = false;
    let hasBespokeOrCelebration = false;
    for (const it of items) {
      if (it.customization?.blueprintId || it.isCustomCake) {
        hasBespokeOrCelebration = true;
      }
      const name = (it.cakeName || "").toLowerCase();
      const cat = (it.category || "").toLowerCase();
      const fType = (it.fulfillmentType || "").toUpperCase();
      const isReady = (
        fType === "READY_TO_EAT" ||
        cat.includes("cheesecake") ||
        cat.includes("snack") ||
        cat.includes("beverage") ||
        name.includes("tiramisu") ||
        name.includes("cheesecake") ||
        name.includes("panna cotta") ||
        name.includes("macaron") ||
        name.includes("cookie") ||
        name.includes("financier")
      );
      if (isReady) {
        hasReadyToEat = true;
      } else {
        hasBespokeOrCelebration = true;
      }
    }
    return hasReadyToEat && hasBespokeOrCelebration;
  }, [items]);

  const isReadyToEatOnlyCart = useMemo(() => {
    if (!items || items.length === 0) return false;
    return items.every((it) => {
      if (it.customization?.blueprintId || it.isCustomCake) {
        return false;
      }
      const name = (it.cakeName || "").toLowerCase();
      const cat = (it.category || "").toLowerCase();
      const fType = (it.fulfillmentType || "").toUpperCase();
      return (
        fType === "READY_TO_EAT" ||
        cat.includes("cheesecake") ||
        cat.includes("snack") ||
        cat.includes("beverage") ||
        name.includes("tiramisu") ||
        name.includes("cheesecake") ||
        name.includes("panna cotta") ||
        name.includes("macaron") ||
        name.includes("cookie") ||
        name.includes("financier")
      );
    });
  }, [items]);

  const requestedOvenCakes = useMemo(() => {
    if (!items || items.length === 0) return 0;
    return items.reduce((sum, it) => {
      if (it.customization?.blueprintId || it.isCustomCake) {
        return sum + Math.max(1, Number(it.quantity || 1));
      }
      const name = (it.cakeName || "").toLowerCase();
      const cat = (it.category || "").toLowerCase();
      const fType = (it.fulfillmentType || "").toUpperCase();
      const isReady =
        fType === "READY_TO_EAT" ||
        cat.includes("cheesecake") ||
        cat.includes("snack") ||
        cat.includes("beverage") ||
        name.includes("tiramisu") ||
        name.includes("cheesecake") ||
        name.includes("panna cotta") ||
        name.includes("macaron") ||
        name.includes("cookie") ||
        name.includes("financier");
      return isReady ? sum : sum + Math.max(1, Number(it.quantity || 1));
    }, 0);
  }, [items]);

  const lastCapacityJsonRef = useRef<string>("");

  useEffect(() => {
    if (!deliveryDateIso) return;
    let active = true;
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
    const fetchCapacityGate = async () => {
      try {
        const res = await fetch(
          `${apiBase}/client/capacity?target_date=${encodeURIComponent(deliveryDateIso)}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (active && res.ok && json.status === 1 && json.data) {
          const serialized = JSON.stringify(json.data);
          if (serialized !== lastCapacityJsonRef.current) {
            lastCapacityJsonRef.current = serialized;
            setCapacityGate(json.data);
          }
        }
      } catch {
        // Keep last known gate status if offline
      }
    };
    fetchCapacityGate();
    const unsubscribe = subscribeLiveSync(["capacity", "pricing"], fetchCapacityGate, 3000);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [deliveryDateIso]);

  const exceedsRemainingCapacity = Boolean(
    capacityGate &&
      !isTest1dMode &&
      !isReadyToEatOnlyCart &&
      requestedOvenCakes > Number(capacityGate.remaining_slots ?? 0)
  );

  const isBlockedByCapacity = Boolean(
    capacityGate &&
      (capacityGate.emergency_pause ||
        capacityGate.is_closed ||
        (!isReadyToEatOnlyCart && (!capacityGate.is_available || exceedsRemainingCapacity)))
  );

  const capacityBlockMessage = capacityGate
    ? capacityGate.emergency_pause || capacityGate.is_closed || !capacityGate.is_available
      ? capacityGate.message
      : exceedsRemainingCapacity
      ? `Only ${capacityGate.remaining_slots}/${capacityGate.max_capacity} baking slot(s) remaining for ${capacityGate.target_date} (cart needs ${requestedOvenCakes} oven cake(s)). Please adjust quantity or choose another date.`
      : capacityGate.message
    : "Atelier baking capacity for this date is full or temporarily paused. Please choose another date.";

  const snackStatus = useMemo(() => {
    if (items.length === 0) {
      return {
        hasSnacksOrBeverages: false,
        isOnlySnacksOrBeverages: false,
        snackTotal: 0,
        hasMainCake: false,
        isUnderMinimum: false,
        minOrderRequired: 100000,
        remainingToMin: 0,
      };
    }

    let snackTotal = 0;
    let mainCakeCount = 0;
    let snackCount = 0;

    for (const item of items) {
      if (isItemSnackOrBeverage(item)) {
        snackTotal += item.price * item.quantity;
        snackCount += 1;
      } else {
        mainCakeCount += 1;
      }
    }

    const hasSnacksOrBeverages = snackCount > 0;
    const isOnlySnacksOrBeverages = snackCount > 0 && mainCakeCount === 0;
    const isUnderMinimum = isOnlySnacksOrBeverages && snackTotal < 100000;
    const remainingToMin = Math.max(0, 100000 - snackTotal);

    return {
      hasSnacksOrBeverages,
      isOnlySnacksOrBeverages,
      snackTotal,
      hasMainCake: mainCakeCount > 0,
      isUnderMinimum,
      minOrderRequired: 100000,
      remainingToMin,
    };
  }, [items]);
  const isSnackUnder100kDeliveryBlocked =
    !isTest1dMode && isDelivery && items.length > 0 && snackStatus.isUnderMinimum;

  const standardDistanceFee = isDelivery && !isTest1dMode ? 15000 : 0;
  let calculatedShippingFee = 0;

  if (isDelivery && !isTest1dMode) {
    if (isOver10Km || isFreeShip500K || currentDistance <= 2.0) {
      calculatedShippingFee = 0;
    } else {
      calculatedShippingFee = standardDistanceFee;
    }
  }

  const totalAmount = isTest1dMode ? testAmountChoice : (taxableBase + calculatedShippingFee);

  const displayOrderCode = createdOrderCode || "#CC-2609-881";
  const orderCode = displayOrderCode;

  const handlePrintOrDownloadInvoice = async (mode: "print" | "pdf") => {
    const cleanCode = (invoiceSnapshot?.orderCode || orderCode).replace("#", "");
    const invItems =
      invoiceSnapshot?.items && invoiceSnapshot.items.length > 0
        ? invoiceSnapshot.items
        : items && items.length > 0
        ? items.map((it) => ({
            id: it.id,
            cakeName: it.cakeName,
            sizeLabel: it.customization?.size ? `${it.customization.size}cm` : "Artisan Size",
            spongeLabel: it.customization?.spongeFlavor || "Vanilla Chiffon",
            letteringText: it.customization?.letteringText || undefined,
            quantity: it.quantity || 1,
            lineTotal: Number(it.price || 0) * Number(it.quantity || 1),
          }))
        : [
            {
              id: "item-1",
              cakeName: "Artisanal Celebration Cake",
              sizeLabel: "Artisan Size",
              spongeLabel: "Vanilla Chiffon",
              quantity: 1,
              lineTotal: cakeSubtotal,
            },
          ];

    const invCustomer = invoiceSnapshot?.customerName || customerName || "Atelier Guest";
    const invPhone = invoiceSnapshot?.customerPhone || customerPhone || "";
    const invEmail = invoiceSnapshot?.customerEmail || customerEmail || "";
    const invFulfillment = invoiceSnapshot?.fulfillmentType || (isDelivery ? "delivery" : "pickup");
    const invAddress = invoiceSnapshot?.streetAddress || streetAddress;
    const invDistance = invoiceSnapshot?.distanceKm ?? currentDistance;
    const invDate = invoiceSnapshot?.deliveryDate || deliveryDate;
    const invSlot = invoiceSnapshot?.timeSlot || timeSlot;
    const invMethod = invoiceSnapshot?.paymentMethod || paymentMethod;
    const invPaid = invoiceSnapshot?.isPaid ?? isPaymentConfirmed;
    const invSubtotal = invoiceSnapshot?.subtotalItemsAndDelivery ?? taxableBase;
    const invTax = invoiceSnapshot?.taxAmount ?? taxAmount;
    const invTotal = invoiceSnapshot?.totalAmount ?? totalAmount;
    const invShipping = invoiceSnapshot?.shippingFee ?? calculatedShippingFee;
    const invIssued =
      invoiceSnapshot?.issuedDateLabel ||
      new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

    const esc = (v: string) =>
      String(v || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const rowsHtml = invItems
      .map(
        (it) => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid #eadfd9;">
          <div style="font-weight:700;color:#4C0816;font-size:12px;">${esc(it.cakeName)}</div>
          <div style="font-size:10.5px;color:#544243;">${esc(it.sizeLabel)} &bull; ${esc(it.spongeLabel)}</div>
          ${it.letteringText ? `<div style="font-size:10.5px;color:#9A7630;font-style:italic;">Message: "${esc(it.letteringText)}"</div>` : ""}
        </td>
        <td style="padding:8px 8px;border-bottom:1px solid #eadfd9;text-align:center;font-size:12px;">${it.quantity}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #eadfd9;text-align:right;font-weight:700;color:#4C0816;font-size:12px;">${Number(it.lineTotal).toLocaleString("vi-VN")}</td>
      </tr>`
      )
      .join("");

    const paymentBadgeHtml = invPaid
      ? `<div style="background:#D8F3DC;color:#2D6A4F;padding:8px 12px;border-radius:8px;font-size:11.5px;font-weight:600;">&#10003; Paid in Full via VietQR VPBank</div>`
      : invMethod === "COD"
      ? `<div style="background:#FEF3C7;color:#92400E;padding:8px 12px;border-radius:8px;font-size:11.5px;font-weight:600;">&#9679; Cash on Delivery (COD) &mdash; Due Upon Handover</div>`
      : `<div style="background:#FEF3C7;color:#92400E;padding:8px 12px;border-radius:8px;font-size:11.5px;font-weight:600;">&#9679; Awaiting VietQR Settlement</div>`;

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>CustomCakeAI-Invoice-${esc(cleanCode)}</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; color: #1D1B19; background: #fff; }
  .sheet { width: 100%; max-width: 176mm; margin: 0 auto; border: 1.5px solid #7A3E2D; border-radius: 12px; overflow: hidden; page-break-inside: avoid; }
  .header { background: #F9F2EE; padding: 14px 18px; border-bottom: 1px solid #eadfd9; }
  .body { padding: 16px 18px; }
</style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div style="font-size:16px;font-weight:700;color:#4C0816;">CustomCakeAI Atelier</div>
      <div style="font-size:11px;color:#71594D;margin-top:2px;">Haute Confectionery &bull; 439 Phan Chau Trinh, Hai Chau, Da Nang</div>
      <div style="font-size:11px;color:#544243;">Hotline: (+84) 905 123 456 &bull; Tax ID: 0401889211</div>
    </div>
    <div class="body">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:12px;">
        <div>
          <div style="font-size:10px;text-transform:uppercase;font-weight:700;color:#71594D;letter-spacing:0.06em;">Official Receipt</div>
          <div style="font-size:17px;font-weight:700;color:#4C0816;">CUSTOMER ORDER INVOICE</div>
        </div>
        <div style="text-align:right;font-family:monospace;font-size:11.5px;color:#544243;">
          <div style="font-weight:700;color:#1D1B19;">#INV-2026-${esc(cleanCode)}</div>
          <div>Issued ${esc(invIssued)}</div>
        </div>
      </div>

      <div style="background:#F9F2EE;border:1px solid #eadfd9;border-radius:10px;padding:10px 12px;display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:11.5px;margin-bottom:12px;">
        <div>
          <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;color:#71594D;margin-bottom:3px;">Recipient Details</div>
          <div style="font-weight:700;">${esc(invCustomer)}</div>
          <div style="color:#544243;">${esc(invPhone)}</div>
          ${invEmail ? `<div style="color:#544243;">${esc(invEmail)}</div>` : ""}
        </div>
        <div>
          <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;color:#71594D;margin-bottom:3px;">${invFulfillment === "pickup" ? "Atelier Pickup Desk" : "Delivery Destination"}</div>
          <div style="font-weight:600;">${esc(invFulfillment === "pickup" ? "439 Phan Chau Trinh, Hai Chau, Da Nang" : invAddress)}</div>
          <div style="color:#544243;">${invFulfillment === "pickup" ? "Flagship Desk A • 439 Phan Chau Trinh" : `Distance: ${invDistance.toFixed(1)} km from kitchen`}</div>
          <div style="color:#71594D;font-weight:600;">Slot: ${esc(invDate)} &bull; ${esc(invSlot)}</div>
        </div>
      </div>

      <table style="width:100%;border-collapse:collapse;margin-bottom:12px;">
        <thead>
          <tr style="background:#F3EDE9;color:#71594D;font-size:10px;text-transform:uppercase;letter-spacing:0.05em;">
            <th style="padding:7px 10px;text-align:left;">Item Description &amp; Specifications</th>
            <th style="padding:7px 8px;text-align:center;">Qty</th>
            <th style="padding:7px 10px;text-align:right;">Amount (VND)</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
          <tr>
            <td style="padding:8px 10px;border-bottom:1px solid #eadfd9;">
              <div style="font-weight:600;font-size:11.5px;">Complimentary Atelier Display Box &amp; Silk Ribbon</div>
              <div style="font-size:10.5px;color:#71594D;">Standard luxury packaging included</div>
            </td>
            <td style="padding:8px 8px;border-bottom:1px solid #eadfd9;text-align:center;font-size:11.5px;">1</td>
            <td style="padding:8px 10px;border-bottom:1px solid #eadfd9;text-align:right;color:#2D6A4F;font-weight:700;font-size:11.5px;">FREE</td>
          </tr>
          <tr>
            <td style="padding:8px 10px;border-bottom:1px solid #eadfd9;">
              <div style="font-weight:600;font-size:11.5px;">${invFulfillment === "pickup" ? "Atelier Counter Self-Pickup (Desk A)" : "Atelier Metro Handover Delivery"}</div>
              <div style="font-size:10.5px;color:#544243;">${invFulfillment === "pickup" ? "439 Phan Chau Trinh Flagship Boutique" : `${invDistance.toFixed(1)} km from 439 Phan Chau Trinh`}</div>
            </td>
            <td style="padding:8px 8px;border-bottom:1px solid #eadfd9;text-align:center;font-size:11.5px;">1</td>
            <td style="padding:8px 10px;border-bottom:1px solid #eadfd9;text-align:right;color:${invShipping === 0 ? "#2D6A4F" : "#4C0816"};font-weight:700;font-size:11.5px;">${invShipping === 0 ? "FREE" : `+${Number(invShipping).toLocaleString("vi-VN")} VND`}</td>
          </tr>
        </tbody>
      </table>

      <div style="background:#F9F2EE;border-radius:10px;padding:10px 12px;font-size:11.5px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;color:#544243;margin-bottom:4px;">
          <span>Confectionery Subtotal</span>
          <strong>${Number(invSubtotal).toLocaleString("vi-VN")} VND</strong>
        </div>
        <div style="display:flex;justify-content:space-between;color:#2D6A4F;margin-bottom:4px;">
          <span>10% Confectionery VAT (Included)</span>
          <strong>Included in Subtotal (${Number(invTax).toLocaleString("vi-VN")} VND)</strong>
        </div>
        <div style="display:flex;justify-content:space-between;color:#544243;margin-bottom:6px;">
          <span>Atelier Delivery Fee</span>
          <strong>${invShipping === 0 ? "Complimentary (0 VND)" : `+${Number(invShipping).toLocaleString("vi-VN")} VND`}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;padding-top:7px;border-top:1px solid #d9c5bd;font-weight:700;color:#4C0816;font-size:14px;">
          <span>${invPaid ? "Total Amount Paid" : invMethod === "COD" ? "Total Amount Due (COD)" : "Total Amount Due"}</span>
          <span>${Number(invTotal).toLocaleString("vi-VN")} VND</span>
        </div>
      </div>

      ${paymentBadgeHtml}
    </div>
  </div>
</body>
</html>`;

    // 1. PDF DOWNLOAD MODE: Pure client-side PDF document generation directly to file
    if (mode === "pdf") {
      try {
        const { jsPDF } = await import("jspdf");
        const doc = new jsPDF({
          orientation: "portrait",
          unit: "mm",
          format: "a4",
        });

        // Safe ASCII-compatible transliteration for standard PDF fonts (prevents ??? or encoding errors)
        const toPdf = (val: string) =>
          String(val || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/đ/g, "d")
            .replace(/Đ/g, "D")
            .trim();

        // 1. Header Banner
        doc.setFillColor(249, 242, 238);
        doc.roundedRect(14, 12, 182, 20, 2, 2, "F");
        doc.setDrawColor(218, 197, 189);
        doc.roundedRect(14, 12, 182, 20, 2, 2, "S");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(76, 8, 22);
        doc.text("CustomCakeAI Atelier", 18, 20);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(113, 89, 77);
        doc.text("Haute Confectionery - 439 Phan Chau Trinh, Hai Chau, Da Nang", 18, 25);
        doc.text("Hotline: (+84) 905 123 456  -  Tax ID: 0401889211", 18, 29);

        // 2. Invoice Meta Bar
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.setTextColor(76, 8, 22);
        doc.text("CUSTOMER ORDER INVOICE", 14, 40);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(29, 27, 25);
        doc.text(`#INV-2026-${cleanCode}`, 196, 38, { align: "right" });
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(113, 89, 77);
        doc.text(`Issued: ${toPdf(invIssued)}`, 196, 43, { align: "right" });

        // 3. Recipient & Fulfillment Details Box
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(220, 210, 205);
        doc.roundedRect(14, 47, 182, 28, 2, 2, "FD");

        // Customer Column
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(113, 89, 77);
        doc.text("RECIPIENT DETAILS", 18, 53);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(29, 27, 25);
        doc.text(toPdf(invCustomer), 18, 59);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(84, 66, 67);
        doc.text(toPdf(invPhone) + (invEmail ? ` - ${toPdf(invEmail)}` : ""), 18, 64);
        doc.text(`Payment: ${invPaid ? "Paid via VietQR" : invMethod}`, 18, 69);

        // Fulfillment Column
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(113, 89, 77);
        doc.text(invFulfillment === "pickup" ? "ATELIER PICKUP DESK" : "DELIVERY DESTINATION", 108, 53);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(29, 27, 25);
        const destLine = invFulfillment === "pickup" ? "439 Phan Chau Trinh, Hai Chau, Da Nang" : toPdf(invAddress);
        doc.text(doc.splitTextToSize(destLine, 84), 108, 59);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(84, 66, 67);
        doc.text(
          invFulfillment === "pickup"
            ? "Flagship Desk A - 439 Phan Chau Trinh"
            : `Distance: ${invDistance.toFixed(1)} km from kitchen`,
          108,
          67
        );
        doc.text(`Slot: ${toPdf(invDate)} - ${toPdf(invSlot)}`, 108, 71);

        // 4. Items Table Header
        let curY = 82;
        doc.setFillColor(243, 237, 233);
        doc.rect(14, curY, 182, 7, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(113, 89, 77);
        doc.text("ITEM DESCRIPTION & SPECIFICATIONS", 18, curY + 5);
        doc.text("QTY", 140, curY + 5, { align: "center" });
        doc.text("AMOUNT (VND)", 192, curY + 5, { align: "right" });

        curY += 7;
        doc.setFont("helvetica", "normal");
        doc.setTextColor(29, 27, 25);

        // Rows
        for (const it of invItems) {
          curY += 6;
          doc.setFont("helvetica", "bold");
          doc.setFontSize(9);
          doc.setTextColor(76, 8, 22);
          doc.text(toPdf(it.cakeName), 18, curY);

          doc.setFont("helvetica", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(29, 27, 25);
          doc.text(String(it.quantity), 140, curY, { align: "center" });
          doc.text(`${Number(it.lineTotal).toLocaleString("vi-VN")}`, 192, curY, { align: "right" });

          curY += 4.5;
          doc.setFontSize(7.5);
          doc.setTextColor(84, 66, 67);
          doc.text(`${toPdf(it.sizeLabel)} - ${toPdf(it.spongeLabel)}`, 18, curY);

          if (it.letteringText) {
            curY += 4;
            doc.setTextColor(154, 118, 48);
            doc.text(`Message: "${toPdf(it.letteringText)}"`, 18, curY);
          }

          curY += 2;
          doc.setDrawColor(234, 223, 217);
          doc.line(14, curY, 196, curY);
        }

        // Complimentary Box Row
        curY += 5;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(29, 27, 25);
        doc.text("Complimentary Atelier Display Box & Silk Ribbon", 18, curY);
        doc.text("1", 140, curY, { align: "center" });
        doc.setTextColor(45, 106, 79);
        doc.text("FREE", 192, curY, { align: "right" });
        curY += 4;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(113, 89, 77);
        doc.text("Standard luxury packaging included", 18, curY);
        curY += 2;
        doc.setDrawColor(234, 223, 217);
        doc.line(14, curY, 196, curY);

        // Handover / Delivery Row
        curY += 5;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(29, 27, 25);
        doc.text(
          invFulfillment === "pickup"
            ? "Atelier Counter Self-Pickup (Desk A)"
            : "Atelier Metro Handover Delivery",
          18,
          curY
        );
        doc.text("1", 140, curY, { align: "center" });
        if (invShipping === 0) {
          doc.setTextColor(45, 106, 79);
          doc.text("FREE", 192, curY, { align: "right" });
        } else {
          doc.setTextColor(76, 8, 22);
          doc.text(`+${Number(invShipping).toLocaleString("vi-VN")} VND`, 192, curY, { align: "right" });
        }
        curY += 4;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(84, 66, 67);
        doc.text(
          invFulfillment === "pickup"
            ? "439 Phan Chau Trinh Flagship Boutique"
            : `${invDistance.toFixed(1)} km from 439 Phan Chau Trinh`,
          18,
          curY
        );
        curY += 2;
        doc.setDrawColor(234, 223, 217);
        doc.line(14, curY, 196, curY);

        // 5. Totals Box
        curY += 6;
        doc.setFillColor(249, 242, 238);
        doc.roundedRect(14, curY, 182, 30, 2, 2, "F");
        doc.setDrawColor(218, 197, 189);
        doc.roundedRect(14, curY, 182, 30, 2, 2, "S");

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(84, 66, 67);
        doc.text("Confectionery Subtotal", 20, curY + 6);
        doc.text(`${Number(invSubtotal).toLocaleString("vi-VN")} VND`, 190, curY + 6, { align: "right" });

        doc.setTextColor(45, 106, 79);
        doc.text("10% Confectionery VAT (Included)", 20, curY + 11.5);
        doc.text(`(Included: ${Number(invTax).toLocaleString("vi-VN")} VND)`, 190, curY + 11.5, { align: "right" });

        doc.setTextColor(84, 66, 67);
        doc.text("Atelier Delivery Fee", 20, curY + 17);
        doc.text(invShipping === 0 ? "Complimentary (0 VND)" : `+${Number(invShipping).toLocaleString("vi-VN")} VND`, 190, curY + 17, { align: "right" });

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10.5);
        doc.setTextColor(76, 8, 22);
        const totalLabel = invPaid ? "Total Amount Paid" : invMethod === "COD" ? "Total Due (COD)" : "Total Amount Due";
        doc.text(totalLabel, 20, curY + 24.5);
        doc.text(`${Number(invTotal).toLocaleString("vi-VN")} VND`, 190, curY + 24.5, { align: "right" });

        // 6. Payment Badge
        curY += 35;
        if (invPaid) {
          doc.setFillColor(216, 243, 220);
          doc.setDrawColor(183, 228, 199);
          doc.roundedRect(14, curY, 182, 9, 2, 2, "FD");
          doc.setFont("helvetica", "bold");
          doc.setFontSize(8.5);
          doc.setTextColor(45, 106, 79);
          doc.text("Paid in Full via VietQR VPBank (Instant Automated Settlement)", 20, curY + 6);
        } else if (invMethod === "COD") {
          doc.setFillColor(254, 243, 199);
          doc.setDrawColor(253, 230, 138);
          doc.roundedRect(14, curY, 182, 9, 2, 2, "FD");
          doc.setFont("helvetica", "bold");
          doc.setFontSize(8.5);
          doc.setTextColor(146, 64, 14);
          doc.text("Cash on Delivery (COD) - Payable to Courier Upon Handover", 20, curY + 6);
        } else {
          doc.setFillColor(254, 243, 199);
          doc.setDrawColor(253, 230, 138);
          doc.roundedRect(14, curY, 182, 9, 2, 2, "FD");
          doc.setFont("helvetica", "bold");
          doc.setFontSize(8.5);
          doc.setTextColor(146, 64, 14);
          doc.text("Awaiting VietQR Settlement Confirmation", 20, curY + 6);
        }

        // 7. Footer note
        curY += 16;
        doc.setFont("helvetica", "italic");
        doc.setFontSize(7.5);
        doc.setTextColor(113, 89, 77);
        doc.text("Thank you for choosing CustomCakeAI Atelier. Each artisanal creation is handcrafted with culinary passion.", 105, curY, { align: "center" });

        // Save file directly to user disk as a real PDF
        doc.save(`Invoice-${cleanCode}.pdf`);
        setToastMessage(`Saved Invoice-${cleanCode}.pdf to your device.`);
        setTimeout(() => setToastMessage(null), 3000);
      } catch (pdfErr) {
        console.error("PDF generation error:", pdfErr);
        setToastMessage("Unable to download PDF file. Please try again.");
        setTimeout(() => setToastMessage(null), 3000);
      }
      return;
    }

    // 2. BROWSER PRINT MODE ONLY (cleanly separated, executes when mode === 'print')
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.visibility = "hidden";
    document.body.appendChild(iframe);

    const frameDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!frameDoc || !iframe.contentWindow) {
      if (iframe.parentNode) document.body.removeChild(iframe);
      return;
    }
    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 1200);
      }
    }, 180);
  };

  const handleConfirmOrder = async () => {
    setOrderSubmitError("");
    const cleanPhone = (customerPhone || "").replace(/\D/g, "");
    if (!customerName || !customerName.trim()) {
      setOrderSubmitError(
        locale === "vi"
          ? "Vui lòng nhập họ và tên người nhận."
          : "Please enter the recipient's full name."
      );
      return;
    }
    if (!cleanPhone || cleanPhone.length < 10) {
      setOrderSubmitError(
        locale === "vi"
          ? "Vui lòng nhập số điện thoại 10 chữ số (vd: 0796314574)."
          : "Please enter your 10-digit phone number (e.g. 0796314574)."
      );
      return;
    }
    const resolvedEmail = (customerEmail || user?.email || "").trim();
    if (!resolvedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resolvedEmail)) {
      setOrderSubmitError(
        locale === "vi"
          ? "Vui lòng nhập email hợp lệ để nhận hóa đơn và ảnh bánh."
          : "Please enter a valid email address to receive your invoice and cake photos."
      );
      return;
    }
    if (fulfillmentType === "delivery" && (!streetAddress || !streetAddress.trim())) {
      setOrderSubmitError(
        locale === "vi"
          ? "Vui lòng nhập địa chỉ giao bánh tại Đà Nẵng."
          : "Please enter your delivery street address in Da Nang."
      );
      return;
    }
    if (!isTest1dMode && (isOver10Km || isSnackUnder100kDeliveryBlocked)) {
      setOrderSubmitError(
        locale === "vi"
          ? "Địa chỉ giao vượt quá 10 km hoặc chưa đạt giá trị đơn tối thiểu."
          : "Delivery address is over 10 km from atelier or under minimum order threshold."
      );
      return;
    }
    if (isBlockedByCapacity) {
      setOrderSubmitError(capacityBlockMessage);
      handleCopyToast(capacityBlockMessage, locale === "vi" ? "Giới hạn đơn" : "Capacity Gate");
      return;
    }
    const startTimeStr = parseTimeSlotTo24h(timeSlot);
    const vnNow = getVnNowClock();
    if (deliveryDateIso === vnNow.dateIso) {
      const [sh, sm] = startTimeStr.split(":").map(Number);
      const selectedMins = sh * 60 + sm;
      if (vnNow.totalMinutes > 19 * 60) {
        const msg =
          locale === "vi"
            ? "Giờ phục vụ hôm nay (07:30 – 19:00) đã kết thúc. Vui lòng chọn ngày mai hoặc ngày khác."
            : "Today's service hours (07:30 – 19:00 UTC+7) have ended. Please choose tomorrow or a future date.";
        setOrderSubmitError(msg);
        handleCopyToast(msg, locale === "vi" ? "Hết giờ nhận đơn" : "Time Cutoff");
        return;
      }
      if (selectedMins < vnNow.totalMinutes) {
        const msg =
          locale === "vi"
            ? `Giờ đã chọn (${startTimeStr}) đã qua (hiện tại là ${minutesTo24h(vnNow.totalMinutes)}). Vui lòng chọn khung giờ sắp tới.`
            : `Selected time (${startTimeStr}) has already passed (current time is ${minutesTo24h(vnNow.totalMinutes)} UTC+7). Please choose an upcoming time slot.`;
        setOrderSubmitError(msg);
        handleCopyToast(msg, locale === "vi" ? "Hết giờ nhận đơn" : "Time Cutoff");
        return;
      }
    }
    setIsSubmittingOrder(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

      // Live capacity pre-flight verification before order submission
      try {
        const capRes = await fetch(
          `${apiBase}/client/capacity?target_date=${encodeURIComponent(deliveryDateIso)}`,
          { cache: "no-store" }
        );
        const capJson = await capRes.json().catch(() => null);
        if (capRes.ok && capJson?.status === 1 && capJson.data) {
          const latestCap = capJson.data;
          setCapacityGate(latestCap);
          const exceedsLatest =
            !isTest1dMode &&
            !isReadyToEatOnlyCart &&
            requestedOvenCakes > Number(latestCap.remaining_slots ?? 0);
          const blockedNow =
            latestCap.emergency_pause ||
            latestCap.is_closed ||
            (!isReadyToEatOnlyCart && (!latestCap.is_available || exceedsLatest));
          if (blockedNow) {
            const liveBlockMsg =
              latestCap.emergency_pause || latestCap.is_closed || !latestCap.is_available
                ? latestCap.message
                : `Only ${latestCap.remaining_slots}/${latestCap.max_capacity} baking slot(s) remaining for ${latestCap.target_date} (cart needs ${requestedOvenCakes} oven cake(s)). Please adjust quantity or choose another date.`;
            setOrderSubmitError(liveBlockMsg);
            handleCopyToast(liveBlockMsg, locale === "vi" ? "Giới hạn đơn" : "Capacity Gate");
            setIsSubmittingOrder(false);
            return;
          }
        }
      } catch {
        // Proceed to backend enforcement if pre-flight fails
      }
      const cookieToken =
        typeof document !== "undefined"
          ? document.cookie
              .split("; ")
              .find((row) => row.startsWith("cakeai_token="))
              ?.split("=")[1] || null
          : null;
      const rawToken =
        storeToken ||
        (typeof window !== "undefined"
          ? localStorage.getItem("cakeai_token") ||
            localStorage.getItem("access_token") ||
            localStorage.getItem("accessToken") ||
            localStorage.getItem("auth_token")
          : null) ||
        cookieToken;
      const token = rawToken && rawToken !== "mock-cust-token" ? rawToken : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const bpId = items?.find((it) => it.customization?.blueprintId)?.customization?.blueprintId;
      const targetDueIso = deliveryDateIso
        ? `${deliveryDateIso}T${startTimeStr}:00+07:00`
        : new Date(Date.now() + 86400000).toISOString();
      const payload = {
        blueprint_id: bpId || undefined,
        fulfillment_type: fulfillmentType === "delivery" ? "DELIVERY" : "PICKUP",
        delivery_address:
          fulfillmentType === "pickup"
            ? "439 Phan Chau Trinh, Hai Chau, Da Nang"
            : (district && !streetAddress.toLowerCase().includes(district.toLowerCase().trim())
                ? `${streetAddress}, ${district}`
                : streetAddress),
        distance_km: isDelivery ? currentDistance : 0.0,
        due_time: targetDueIso,
        test_amount: isTest1dMode ? testAmountChoice : null,
        payment_method: paymentMethod,
        voucher_code: appliedVoucher?.code || null,
        recipient_name: customerName.trim(),
        recipient_phone: cleanPhone,
        recipient_email: (customerEmail || user?.email || "").trim(),
        send_email_updates: emailReceiptIncluded,
        items: (items && items.length > 0) ? items.map((it) => ({
          cake_id: it.cakeId || undefined,
          cake_name: it.cakeName,
          image_url: it.customization?.customConceptImageUrl || it.cakeImage || undefined,
          quantity: it.quantity || 1,
          selected_size_cm: it.customization?.size ? Number(it.customization.size) : 16.0,
          tiers: it.customization?.tiers ? Number(it.customization.tiers) : 1,
          sponge_flavor: it.customization?.spongeFlavor || undefined,
          frosting_color: it.customization?.frostingColor || undefined,
          lettering_text: it.customization?.letteringText || undefined,
          blueprint_id: it.customization?.blueprintId || undefined,
        })) : [
          {
            cake_name: "Artisanal Tasting Cake",
            quantity: 1,
            selected_size_cm: 16.0
          }
        ]
      };

      const res = await fetch(`${apiBase}/client/orders`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));
      if (res.ok && json.status === 1 && json.data) {
        const snapshotItems =
          items && items.length > 0
            ? items.map((cartItem) => ({
                id: cartItem.id,
                cakeName: cartItem.cakeName,
                sizeLabel: cartItem.customization?.size ? `${cartItem.customization.size}cm` : "Artisan Size",
                spongeLabel: cartItem.customization?.spongeFlavor || "Vanilla Chiffon",
                letteringText: cartItem.customization?.letteringText || undefined,
                quantity: cartItem.quantity || 1,
                lineTotal: Number(cartItem.price || 0) * Number(cartItem.quantity || 1),
              }))
            : [
                {
                  id: "default-tasting",
                  cakeName: "Artisanal Tasting Cake",
                  sizeLabel: "16cm",
                  spongeLabel: "Vanilla Chiffon",
                  quantity: 1,
                  lineTotal: cakeSubtotal,
                },
              ];

        const serverTotal =
          json.data.grand_total !== undefined && json.data.grand_total !== null
            ? Number(json.data.grand_total)
            : totalAmount;

        setInvoiceSnapshot({
          orderCode: json.data.order_code,
          issuedDateLabel: new Date().toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
          customerName: customerName || "Atelier Guest",
          customerPhone: cleanPhone,
          customerEmail: (customerEmail || user?.email || "").trim(),
          fulfillmentType: isDelivery ? "delivery" : "pickup",
          streetAddress: isDelivery ? streetAddress : "439 Phan Chau Trinh, Hai Chau, Da Nang",
          distanceKm: isDelivery ? currentDistance : 0.0,
          deliveryDate,
          timeSlot,
          paymentMethod,
          isPaid: false,
          items: snapshotItems,
          subtotalItemsAndDelivery: taxableBase,
          taxAmount,
          totalAmount: serverTotal,
          shippingFee: calculatedShippingFee,
          isTestMode: isTest1dMode,
        });

        setCreatedOrderCode(json.data.order_code);
        setCreatedOrderId(json.data.order_id);
        setVietQrInfo(json.data.payment_vietqr);
        saveRecentOrderCode(json.data.order_code, cleanPhone);
        const orderedBpIds = items
          .map((it) => it.customization?.blueprintId)
          .filter((id): id is string => Boolean(id));
        clearCompletedStudioSession(orderedBpIds);

        if (paymentMethod === "VIETQR") {
          setCountdownSeconds(15 * 60);
          setCheckoutStage("VIETQR_PAYMENT");
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          setIsPaymentConfirmed(true);
          setCheckoutStage("PAYMENT_SUCCESS");
          window.scrollTo({ top: 0, behavior: "smooth" });
          if (!user && createAccountWithOrder) {
            loginAsMember(
              {
                name: customerName,
                email: customerEmail,
                phone: customerPhone,
                authProvider: "LOCAL",
              },
              "mock-cust-token"
            );
          }
          clearCheckedOutItems();
        }
      } else {
        // Refresh capacity gate immediately in case slot cap or pause state just blocked this order
        try {
          const capRes = await fetch(
            `${apiBase}/client/capacity?target_date=${encodeURIComponent(deliveryDateIso)}`,
            { cache: "no-store" }
          );
          const capJson = await capRes.json().catch(() => null);
          if (capRes.ok && capJson?.status === 1 && capJson.data) {
            setCapacityGate(capJson.data);
          }
        } catch {}

        const errDetail =
          typeof json?.detail === "object" && json.detail?.message
            ? json.detail.message
            : typeof json?.detail === "string"
            ? json.detail
            : json?.message;
        throw new Error(errDetail || "Failed to create order on server.");
      }
    } catch (err: any) {
      console.warn("Order creation error:", err);
      const msg = err?.message || "Unable to connect to backend server. Please make sure the backend is running.";
      setOrderSubmitError(msg);
      handleCopyToast(msg, "Order Notice");
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  const [isSimulatingPayment, setIsSimulatingPayment] = useState(false);

  const handleSimulateWebhook = async () => {
    setIsSimulatingPayment(true);
    setIsWebhookVerified(true);
    const targetCode = (createdOrderCode || displayOrderCode).replace("#", "");
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

    try {
      if (targetCode) {
        await fetch(`${apiBase}/client/orders/${encodeURIComponent(targetCode)}/simulate-payment`, {
          method: "POST",
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (e) {
      console.warn("Simulate payment error (fallback local):", e);
    }

    setTimeout(() => {
      setIsPaymentConfirmed(true);
      setCheckoutStage("PAYMENT_SUCCESS");
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (!user && createAccountWithOrder) {
        loginAsMember(
          {
            name: customerName,
            email: customerEmail,
            phone: customerPhone,
            authProvider: "LOCAL",
          },
          "mock-cust-token"
        );
      }
      clearCheckedOutItems();
      setIsSimulatingPayment(false);
    }, 1200);
  };

  const isQrExpired = countdownSeconds <= 0 && !isPaymentConfirmed;

  const handleRecheckPayment = async () => {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
    const targetCode = (createdOrderCode || displayOrderCode).replace("#", "");
    try {
      const resp = await fetch(`${apiBase}/client/orders/track/${encodeURIComponent(targetCode)}`, {
        cache: "no-store",
      });
      const json = await resp.json();
      if (json.status === 1 && json.data) {
        const st = json.data.order_status;
        if (
          json.data.is_paid === true ||
          st === "PAID_PENDING_APPROVAL" ||
          st === "APPROVED_FOR_PRODUCTION" ||
          st === "BAKING" ||
          st === "DECORATING" ||
          st === "READY_FOR_HANDOFF" ||
          st === "DELIVERED" ||
          st === "COMPLETED"
        ) {
          setIsWebhookVerified(true);
          setIsPaymentConfirmed(true);
          setInvoiceSnapshot((prev) => (prev ? { ...prev, isPaid: true } : prev));
          setCheckoutStage("PAYMENT_SUCCESS");
          window.scrollTo({ top: 0, behavior: "smooth" });
          clearCheckedOutItems();
          return;
        }
      }
      handleCopyToast("Checking: No incoming transfer detected yet from SePay.", "Notice");
    } catch (e) {
      handleCopyToast("Connecting to SePay gateway...", "Notice");
    }
  };

  useEffect(() => {
    const targetCode = (createdOrderCode || displayOrderCode).replace("#", "");
    if (checkoutStage !== "VIETQR_PAYMENT" || !targetCode || isPaymentConfirmed || isQrExpired) return;
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
    let cancelled = false;

    const pollOnce = async () => {
      try {
        const resp = await fetch(`${apiBase}/client/orders/track/${encodeURIComponent(targetCode)}`, {
          cache: "no-store",
        });
        const json = await resp.json();
        if (cancelled) return;
        if (json.status === 1 && json.data) {
          const status = json.data.order_status;
          if (
            json.data.is_paid === true ||
            status === "PAID_PENDING_APPROVAL" ||
            status === "APPROVED_FOR_PRODUCTION" ||
            status === "BAKING" ||
            status === "DECORATING" ||
            status === "READY_FOR_HANDOFF" ||
            status === "DELIVERED" ||
            status === "COMPLETED"
          ) {
            setIsWebhookVerified(true);
            setIsPaymentConfirmed(true);
            setInvoiceSnapshot((prev) => (prev ? { ...prev, isPaid: true } : prev));
            setCheckoutStage("PAYMENT_SUCCESS");
            window.scrollTo({ top: 0, behavior: "smooth" });
            clearCheckedOutItems();
          }
        }
      } catch (e) {
      }
    };

    void pollOnce();
    const pollTimer = setInterval(pollOnce, 1500);

    return () => {
      cancelled = true;
      clearInterval(pollTimer);
    };
  }, [checkoutStage, createdOrderCode, displayOrderCode, isPaymentConfirmed, isQrExpired]);

  if (checkoutStage === "VIETQR_PAYMENT") {
    return (
      <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-[#4C0816] text-[#FFF8F4] px-4 py-2.5 rounded-xl shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200">
            <Icon name="check_circle" className="text-[18px] text-[#C9A45C]" />
            <span className="text-xs font-semibold">{toastMessage}</span>
          </div>
        )}

        
        <section className="w-full bg-[#F9F2EE] py-3.5 border-b border-[#7A3E2D]/10 px-4 sm:px-6 lg:px-12">
          <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center flex-wrap gap-2 text-xs font-medium text-[#71594D]">
              <button
                type="button"
                onClick={() => setCheckoutStage("DETAILS_CONFIRMATION")}
                className="inline-flex items-center gap-1 font-bold text-[#4C0816] hover:underline mr-2 cursor-pointer"
              >
                <Icon name="arrow_back" className="text-[16px]" />
                <span>{locale === "vi" ? "Quay lại chi tiết đơn" : "Back to Order Details"}</span>
              </button>
              <span className="text-[#dac1c1]">/</span>
              <Link href="/home" className="hover:text-[#4C0816]">
                {t.header.navHome}
              </Link>
              <Icon name="chevron_right" className="text-[14px]" />
              <Link href="/menu" className="hover:text-[#4C0816]">
                {t.header.navMenu}
              </Link>
              <Icon name="chevron_right" className="text-[14px]" />
              <span className="font-bold text-[#4C0816]">
                {locale === "vi" ? "Thanh toán VietQR" : "VietQR Payment"}
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5 bg-[#D8F3DC] text-[#2D6A4F] px-3.5 py-1 rounded-full text-xs font-semibold shadow-xs border border-[#2D6A4F]/20">
              <Icon name="lock" className="text-[15px]" />
              <span>
                {locale === "vi"
                  ? "Chuyển khoản bảo mật • Tự động xác nhận qua SePay"
                  : "Encrypted 256-Bit TLS Bank Transfer • Automated SePay Webhook Verification"}
              </span>
            </div>
          </div>
        </section>

        
        <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-8 pb-12 flex flex-col items-center">
          
          <div className="w-full text-center mb-6">
            <div className="inline-flex items-center gap-2 bg-[#F3EDE9] px-4 py-1.5 rounded-full mb-3 border border-[#7A3E2D]/20">
              <span className="text-xs font-bold text-[#71594D] tracking-wider uppercase">
                {locale === "vi" ? "MÃ ĐƠN HÀNG:" : "ORDER REFERENCE:"}
              </span>
              <span className="font-mono text-sm font-bold text-[#4C0816]">
                {orderCode}
              </span>
              <button
                type="button"
                aria-label={locale === "vi" ? "Sao chép mã đơn" : "Copy order reference"}
                onClick={() =>
                  handleCopyToast(
                    orderCode.replace("#", ""),
                    locale === "vi" ? "Đã sao chép mã đơn!" : "Order Reference copied!"
                  )
                }
                className="text-[#4C0816] hover:text-[#280006] transition-colors inline-flex items-center cursor-pointer"
              >
                <Icon name="content_copy" className="text-[15px]" />
              </button>
            </div>

            <h1 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-bold text-[#4C0816] tracking-tight">
              {Number(invoiceSnapshot?.totalAmount ?? vietQrInfo?.amount ?? totalAmount).toLocaleString("vi-VN")} VND
            </h1>
            <p className="text-xs sm:text-sm text-[#544243] max-w-lg mx-auto mt-2 leading-relaxed">
              {locale === "vi"
                ? "Quét mã VietQR bằng ứng dụng ngân hàng hoặc ví điện tử (Vietcombank, MB Bank, Techcombank, VPBank, MoMo...)."
                : "Scan the dynamic VietQR code using your mobile banking application or e-wallet (Vietcombank, MB Bank, Techcombank, VPBank, MoMo, etc.)."}
            </p>
          </div>

          
          <div className="w-full bg-white rounded-2xl p-6 sm:p-8 shadow-[0_12px_32px_-4px_rgba(76,8,22,0.08)] relative overflow-hidden border-[1.5px] border-[#7A3E2D] space-y-6">
            
            <div className="w-full bg-[#F9F2EE] rounded-xl px-4 py-2.5 flex items-center justify-between overflow-x-auto gap-4 border border-[#7A3E2D]/15">
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-bold text-[#4C0816] tracking-wider">VietQR</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#71594D]"></span>
                <span className="text-xs text-[#71594D] font-medium">NAPAS 24/7 Real-Time</span>
              </div>
              <div className="flex items-center gap-2 shrink-0 text-xs font-bold">
                <span className="px-2 py-0.5 rounded bg-white text-[#008744] border border-[#7A3E2D]/15">VCB</span>
                <span className="px-2 py-0.5 rounded bg-white text-[#003B70] border border-[#7A3E2D]/15">MB</span>
                <span className="px-2 py-0.5 rounded bg-white text-[#DA291C] border border-[#7A3E2D]/15">TCB</span>
                <span className="px-2 py-0.5 rounded bg-white text-[#008744] border border-[#7A3E2D]/15">VPB</span>
                <span className="px-2 py-0.5 rounded bg-[#FDDCCC] text-[#4C0816] border border-[#7A3E2D]/20">MoMo</span>
              </div>
            </div>

            
            <div className="flex flex-col items-center justify-center">
              <div className="relative p-5 bg-white rounded-2xl shadow-md border-[2px] border-[#7A3E2D]/30 group">
                <div className="w-64 h-64 sm:w-72 sm:h-72 bg-white rounded-xl flex items-center justify-center relative p-2 overflow-hidden">
                  <img
                    src={
                      vietQrInfo?.qr_data_url ||
                      vietQrInfo?.sepay_qr_url ||
                      `https://qr.sepay.vn/img?acc=0909322844&bank=VPBank&amount=${Number(invoiceSnapshot?.totalAmount ?? vietQrInfo?.amount ?? totalAmount)}&des=${(createdOrderCode || displayOrderCode).replace(/#/g, "").replace(/-/g, "")}&template=qr_only`
                    }
                    alt="VietQR Napas 24/7 Payment Code"
                    className={`w-full h-full object-contain transition-all duration-300 ${
                      isQrExpired ? "opacity-20 blur-[2px] grayscale pointer-events-none select-none" : ""
                    }`}
                  />
                  {isQrExpired && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#FFF8F4]/85 backdrop-blur-[1px] px-4 text-center rounded-xl">
                      <div className="w-12 h-12 rounded-full bg-red-100 text-red-700 flex items-center justify-center mb-2 border border-red-200">
                        <Icon name="timer_off" className="text-[24px]" />
                      </div>
                      <p className="text-sm font-bold text-red-800">
                        {locale === "vi" ? "Mã QR đã hết hạn" : "QR Code Expired"}
                      </p>
                      <p className="text-[11px] text-[#544243] mt-1 leading-snug">
                        {locale === "vi"
                          ? "Phiên thanh toán 15 phút đã kết thúc. Vui lòng quay lại để tạo mã mới."
                          : "The 15-minute payment window has ended. Return to checkout to generate a fresh QR code."}
                      </p>
                    </div>
                  )}
                </div>

                {!isQrExpired && (
                  <div className="flex items-center justify-center gap-3 mt-3 pt-2 border-t border-[#7A3E2D]/10">
                    <a
                      href={
                        vietQrInfo?.qr_data_url ||
                        vietQrInfo?.sepay_qr_url ||
                        `https://qr.sepay.vn/img?acc=0909322844&bank=VPBank&amount=${Number(invoiceSnapshot?.totalAmount ?? vietQrInfo?.amount ?? totalAmount)}&des=${(createdOrderCode || displayOrderCode).replace(/#/g, "").replace(/-/g, "")}&template=qr_only`
                      }
                      target="_blank"
                      rel="noreferrer"
                      download={`VietQR_${(createdOrderCode || displayOrderCode).replace(/#/g, "")}.png`}
                      className="flex items-center gap-1.5 text-xs font-bold text-[#4C0816] bg-[#F3EDE9] px-4 py-2 rounded-full hover:bg-[#EDCDBE] transition-all border border-[#7A3E2D]/20 cursor-pointer"
                    >
                      <Icon name="download" className="text-[16px]" />
                      <span>{locale === "vi" ? "Lưu mã QR" : "Save QR Code"}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        const payable = Number(invoiceSnapshot?.totalAmount ?? vietQrInfo?.amount ?? totalAmount);
                        if (navigator.share) {
                          navigator.share({
                            title: "CustomCakeAI VietQR Invoice",
                            text:
                              locale === "vi"
                                ? `Chuyển khoản thanh toán đơn ${orderCode} (${payable.toLocaleString("vi-VN")} VND)`
                                : `Payment transfer for Order ${orderCode} (${payable.toLocaleString("vi-VN")} VND)`,
                            url: window.location.href,
                          }).catch(() => {});
                        } else {
                          handleCopyToast(
                            orderCode.replace("#", ""),
                            locale === "vi" ? "Đã sao chép mã đơn!" : "Order code copied!"
                          );
                        }
                      }}
                      className="flex items-center gap-1.5 text-xs font-bold text-[#4C0816] bg-[#F3EDE9] px-4 py-2 rounded-full hover:bg-[#EDCDBE] transition-all border border-[#7A3E2D]/20 cursor-pointer"
                    >
                      <Icon name="share" className="text-[16px]" />
                      <span>{locale === "vi" ? "Chia sẻ" : "Share"}</span>
                    </button>
                  </div>
                )}
              </div>

              {isQrExpired ? (
                <div className="mt-4 flex flex-col items-center text-center space-y-3 w-full max-w-md">
                  <div className="inline-flex items-center gap-2 bg-red-50 text-red-700 px-4 py-1.5 rounded-full text-xs font-bold border border-red-200">
                    <Icon name="error_outline" className="text-[16px]" />
                    <span>
                      {locale === "vi"
                        ? "Phiên thanh toán đã hết hạn (00:00)"
                        : "Payment session expired (00:00)"}
                    </span>
                  </div>
                  <p className="text-xs text-[#544243] leading-snug">
                    {locale === "vi"
                      ? "Đừng quét mã cũ này nữa. Bạn có thể quay lại trang thanh toán để tạo mã VietQR mới hoặc kiểm tra lại nếu bạn vừa chuyển khoản xong."
                      : "Please do not scan this expired code. Go back to Checkout to create a new VietQR payment, or click Verify if you already completed the transfer."}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setCountdownSeconds(15 * 60);
                        setCheckoutStage("DETAILS_CONFIRMATION");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#4C0816] text-[#FFF8F4] text-xs font-bold hover:bg-[#6A0F22] transition-colors cursor-pointer shadow-sm"
                    >
                      <Icon name="arrow_back" className="text-[15px]" />
                      <span>
                        {locale === "vi" ? "Quay lại trang thanh toán" : "Back to Checkout"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRecheckPayment}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#4C0816] text-xs font-bold border border-[#7A3E2D]/30 hover:bg-[#F9F2EE] transition-colors cursor-pointer"
                    >
                      <Icon name="refresh" className="text-[15px]" />
                      <span>
                        {locale === "vi" ? "Tôi đã chuyển — Kiểm tra lại" : "Already Paid — Verify Now"}
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex flex-col items-center text-center space-y-1.5">
                  <div className="inline-flex items-center gap-2 bg-[#FEF3C7] text-[#B45309] px-4 py-1.5 rounded-full text-xs font-bold shadow-xs border border-[#B45309]/20">
                    <span className="w-2 h-2 rounded-full bg-[#B45309] animate-ping"></span>
                    <Icon name="schedule" className="text-[16px]" />
                    <span>
                      {locale === "vi" ? "Đang chờ xác nhận chuyển khoản... (Mã hết hạn sau " : "Waiting for SePay webhook... (Code valid for "}
                      <span className="font-mono">{formatCountdown(countdownSeconds)}</span>)
                    </span>
                  </div>
                  <p className="text-xs text-[#544243] max-w-sm leading-snug">
                    {locale === "vi"
                      ? "Vui lòng giữ nguyên trang này. Ngay khi nhận được tiền, hệ thống sẽ tự động xác nhận và xuất hóa đơn cho bạn."
                      : "Do not close this window. As soon as our SePay banking webhook detects your transfer, this page will automatically confirm and load your official invoice."}
                  </p>
                </div>
              )}
            </div>

            
            <div className="bg-[#F9F2EE] rounded-xl p-4 border-[1.5px] border-[#7A3E2D] space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/15">
                <span className="font-headline font-bold text-sm text-[#4C0816]">
                  {locale === "vi" ? "Thông tin chuyển khoản thủ công" : "Manual Transfer Details"}
                </span>
                <span className="text-xs text-[#71594D] font-medium">VPBank Napas 24/7</span>
              </div>

              <div className="divide-y divide-[#7A3E2D]/10 text-xs">
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#544243]">{locale === "vi" ? "Ngân hàng" : "Bank Name"}</span>
                  <span className="font-bold text-[#1D1B19] text-right">{vietQrInfo?.bank_name || "VPBank"}</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#544243]">{locale === "vi" ? "Chủ tài khoản" : "Account Holder"}</span>
                  <span className="font-bold text-[#1D1B19] uppercase tracking-wide text-right">{vietQrInfo?.account_name || "NGO THI PHUONG UYEN"}</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#544243]">{locale === "vi" ? "Số tài khoản" : "Account Number"}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#4C0816] text-sm">{vietQrInfo?.account_number || "0909322844"}</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyToast(
                          vietQrInfo?.account_number || "0909322844",
                          locale === "vi" ? "Đã sao chép số tài khoản!" : "Account number copied!"
                        )
                      }
                      className="inline-flex items-center text-xs font-bold text-[#4C0816] bg-white px-2 py-0.5 rounded shadow-xs border border-[#7A3E2D]/20 cursor-pointer hover:bg-[#FFF8F4]"
                    >
                      <Icon name="content_copy" className="text-[14px] mr-1" />
                      <span>{locale === "vi" ? "Sao chép" : "Copy"}</span>
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between py-2">
                  <div className="flex flex-col">
                    <span className="text-[#544243]">{locale === "vi" ? "Nội dung chuyển khoản" : "Transfer Memo"}</span>
                    <span className="text-[10px] text-[#BA1A1A] font-semibold">
                      {locale === "vi" ? "Nhập chính xác từng ký tự" : "Must be entered verbatim"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-[#4C0816] bg-white px-2.5 py-0.5 rounded shadow-xs border border-[#7A3E2D]/20">
                      {vietQrInfo?.clean_memo || (createdOrderCode || displayOrderCode).replace(/#/g, "").replace(/-/g, "")}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyToast(
                          vietQrInfo?.clean_memo || (createdOrderCode || displayOrderCode).replace(/#/g, "").replace(/-/g, ""),
                          locale === "vi" ? "Đã sao chép nội dung!" : "Transfer memo copied!"
                        )
                      }
                      className="inline-flex items-center text-xs font-bold text-[#4C0816] bg-white px-2 py-0.5 rounded shadow-xs border border-[#7A3E2D]/20 cursor-pointer hover:bg-[#FFF8F4]"
                    >
                      <Icon name="content_copy" className="text-[14px] mr-1" />
                      <span>{locale === "vi" ? "Sao chép" : "Copy"}</span>
                    </button>
                  </div>
                </div>
              </div>

              
              <div className="p-3 bg-[#FFDAD6]/40 rounded-lg flex items-start gap-2 border border-[#BA1A1A]/20">
                <Icon name="error" className="text-[18px] text-[#BA1A1A] shrink-0 mt-0.5" />
                <p className="text-xs text-[#544243] leading-relaxed">
                  {locale === "vi" ? (
                    <>
                      <strong className="text-[#BA1A1A]">Quan trọng:</strong> Vui lòng ghi đúng nội dung{" "}
                      <code className="bg-white px-1 py-0.5 rounded font-mono font-bold text-[#BA1A1A] border border-[#BA1A1A]/20">
                        {vietQrInfo?.clean_memo || (createdOrderCode || displayOrderCode).replace(/#/g, "").replace(/-/g, "")}
                      </code>
                      . Hệ thống sẽ tự động đối soát và xác nhận đơn hàng ngay khi nhận được thanh toán.
                    </>
                  ) : (
                    <>
                      <strong className="text-[#BA1A1A]">Important:</strong> Please ensure your payment description contains strictly{" "}
                      <code className="bg-white px-1 py-0.5 rounded font-mono font-bold text-[#BA1A1A] border border-[#BA1A1A]/20">
                        {vietQrInfo?.clean_memo || (createdOrderCode || displayOrderCode).replace(/#/g, "").replace(/-/g, "")}
                      </code>
                      . Our instant SePay automated webhook listener checks incoming balances to verify your reservation automatically.
                    </>
                  )}
                </p>
              </div>
            </div>

            
            <div className="w-full bg-[#F4FBF7] border-[1.5px] border-[#2D6A4F] rounded-2xl p-5 flex flex-col items-center justify-center text-center shadow-xs relative overflow-hidden space-y-3">
              {isWebhookVerified ? (
                <div className="p-4 bg-[#D8F3DC] border border-[#2D6A4F] rounded-xl text-center text-[#2D6A4F] w-full animate-in fade-in">
                  <div className="flex items-center justify-center gap-2 font-bold text-sm">
                    <Icon name="verified" className="text-[20px]" />
                    <span>
                      {locale === "vi"
                        ? "Đã nhận thanh toán! Đang mở hóa đơn..."
                        : "Payment Verified! Loading official invoice..."}
                    </span>
                  </div>
                  <p className="text-xs text-[#2D6A4F]/90 mt-1">
                    {locale === "vi"
                      ? "Đang chuyển sang trang hóa đơn & theo dõi đơn trong 2 giây..."
                      : "Redirecting to invoice & atelier tracker in 2 seconds..."}
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-center gap-2 text-[#2D6A4F] font-bold text-sm">
                    <Icon name="sync" className="text-[18px] animate-spin text-[#2D6A4F]" />
                    <span>
                      {locale === "vi" ? "Đang chờ xác nhận thanh toán..." : "Awaiting payment confirmation..."}
                    </span>
                  </div>
                  <p className="text-xs text-[#544243] max-w-md">
                    {locale === "vi"
                      ? "Giao dịch chuyển khoản sẽ được tự động xác nhận sau vài giây."
                      : "Transfers are automatically detected within a few seconds."}
                  </p>
                  
                  
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleSimulateWebhook}
                      disabled={isSimulatingPayment}
                      className="px-6 py-2.5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer border border-[#C9A45C]/40 active:scale-95 disabled:opacity-60"
                      title="Simulate bank transfer confirmation for testing"
                    >
                      <Icon name="check_circle" className="text-[18px] text-[#C9A45C]" />
                      <span>
                        {isSimulatingPayment
                          ? locale === "vi"
                            ? "Đang xác nhận..."
                            : "Verifying..."
                          : locale === "vi"
                          ? "Giả lập chuyển khoản thành công"
                          : "Simulate Bank Transfer (Pass Order)"}
                      </span>
                    </button>
                  </div>
                </>
              )}
            </div>

            
            <div className="pt-3 border-t border-[#7A3E2D]/10 flex flex-col items-center gap-1.5 text-xs text-[#71594D]">
              <a
                href="tel:+84905123456"
                className="inline-flex items-center gap-1.5 font-bold hover:text-[#4C0816] transition-colors"
              >
                <Icon name="support_agent" className="text-[16px] text-[#4C0816]" />
                <span>
                  {locale === "vi"
                    ? "Gặp khó khăn khi thanh toán? Gọi hotline (+84) 905 123 456"
                    : "Having trouble paying? Call Atelier Hotline (+84) 905 123 456"}
                </span>
              </a>
              <button
                type="button"
                onClick={handleRecheckPayment}
                className="hover:underline text-[#544243] hover:text-[#4C0816] cursor-pointer"
              >
                {locale === "vi"
                  ? "Đã chuyển khoản nhưng trang chưa cập nhật? Kiểm tra lại"
                  : "Transfer completed but page hasn't updated? Re-check payment status"}
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (checkoutStage === "PAYMENT_SUCCESS") {
    return (
      <main className="w-full pt-6 pb-20 bg-[#FFF8F4] min-h-[calc(100vh-5rem)]">
        
        <section className="w-full px-4 sm:px-6 lg:px-12 max-w-7xl mx-auto mb-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-[#71594D]">
              <Link href="/home" className="hover:text-[#4C0816] transition-colors">
                {t.header.navHome}
              </Link>
              <span>/</span>
              <Link href="/menu" className="hover:text-[#4C0816] transition-colors">
                {t.header.navMenu}
              </Link>
              <span>/</span>
              <span>{locale === "vi" ? "Thanh toán" : "Checkout"}</span>
              <span>/</span>
              <span className="text-[#4C0816] font-bold">
                {locale === "vi" ? "Đặt bánh thành công" : "Payment Success"}
              </span>
            </nav>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-[#D8F3DC] text-[#2D6A4F] rounded-full text-xs font-bold shadow-xs">
              <Icon name="verified_user" className="text-[15px]" />
              <span>
                {locale === "vi"
                  ? "Đã xác nhận đơn hàng an toàn"
                  : "Encrypted 256-Bit SSL • Order Confirmed via Webhook"}
              </span>
            </div>
          </div>
        </section>

        
        <section className="w-full px-4 sm:px-6 flex items-center justify-center">
          <div className="max-w-lg w-full bg-white rounded-3xl p-7 sm:p-9 text-center relative overflow-hidden shadow-[0_16px_40px_-6px_rgba(76,8,22,0.08)] border border-[#7A3E2D]/20 space-y-5">
            
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#FDDCCC] via-[#C9A45C] to-[#FDDCCC]"></div>

            
            <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
              <span className="absolute top-2 left-3 text-[#C9A45C] text-lg animate-bounce select-none">✦</span>
              <span className="absolute top-4 right-4 text-[#71594D] text-sm animate-pulse select-none">✧</span>
              <span className="absolute bottom-6 left-1 text-[#4C0816] text-xs select-none">✦</span>
              <span className="absolute top-8 left-1/4 text-[#FDDCCC] text-sm select-none">●</span>
              <span className="absolute top-10 right-2 text-[#C9A45C] text-xs select-none">▲</span>

              
              <svg className="w-full h-full drop-shadow-md" fill="none" viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg">
                <ellipse cx="80" cy="142" fill="#4C0816" fillOpacity="0.08" rx="55" ry="8"></ellipse>
                <ellipse cx="80" cy="136" fill="#F3EDE9" rx="56" ry="6" stroke="#71594D" strokeWidth="2"></ellipse>
                <path d="M68 136L72 144H88L92 136" fill="#E8E1DD" stroke="#71594D" strokeWidth="1.5"></path>
                <rect fill="#71594D" height="3" rx="1.5" width="28" x="66" y="144"></rect>
                <rect fill="#FDDCCC" height="38" rx="8" stroke="#71594D" strokeWidth="2" width="88" x="36" y="96"></rect>
                <path d="M38 108C42 112 46 112 50 108C54 112 58 112 62 108C66 112 70 112 74 108C78 112 82 112 86 108C90 112 94 112 98 108C102 112 106 112 110 108C114 112 118 112 122 108" fill="none" stroke="#4C0816" strokeLinecap="round" strokeWidth="1.5"></path>
                <circle cx="50" cy="120" fill="#4C0816" fillOpacity="0.3" r="2.5"></circle>
                <circle cx="80" cy="120" fill="#4C0816" fillOpacity="0.3" r="2.5"></circle>
                <circle cx="110" cy="120" fill="#4C0816" fillOpacity="0.3" r="2.5"></circle>
                <rect fill="#FFF8F4" height="32" rx="6" stroke="#71594D" strokeWidth="2" width="56" x="52" y="66"></rect>
                <path d="M53 74C56 77 59 77 62 74C65 77 68 77 71 74C74 77 77 77 80 74C83 77 86 77 89 74C92 77 95 77 98 74C101 77 104 77 107 74" fill="none" stroke="#71594D" strokeLinecap="round" strokeWidth="1.5"></path>
                <circle cx="72" cy="84" fill="#4C0816" r="2"></circle>
                <circle cx="88" cy="84" fill="#4C0816" r="2"></circle>
                <path d="M78 88C79.5 90 80.5 90 82 88" fill="none" stroke="#4C0816" strokeLinecap="round" strokeWidth="1.5"></path>
                <ellipse cx="68" cy="86" fill="#CF6F78" fillOpacity="0.5" rx="2" ry="1.2"></ellipse>
                <ellipse cx="92" cy="86" fill="#CF6F78" fillOpacity="0.5" rx="2" ry="1.2"></ellipse>
                <rect fill="#C9A45C" height="22" rx="1.5" width="4" x="78" y="44"></rect>
                <line stroke="#4C0816" strokeWidth="1" x1="78" x2="82" y1="50" y2="48"></line>
                <line stroke="#4C0816" strokeWidth="1" x1="78" x2="82" y1="56" y2="54"></line>
                <line stroke="#4C0816" strokeWidth="1" x1="78" x2="82" y1="62" y2="60"></line>
                <line stroke="#4C0816" strokeLinecap="round" strokeWidth="1.5" x1="80" x2="80" y1="44" y2="40"></line>
                <path className="animate-pulse" d="M80 28C77 34 76 36 80 40C84 36 83 34 80 28Z" fill="#E8C176"></path>
                <circle className="animate-ping" cx="80" cy="35" fill="#FFDEA4" fillOpacity="0.4" r="7" style={{ animationDuration: "3s" }}></circle>
              </svg>
            </div>

            
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816] tracking-tight">
              {locale === "vi" ? "Thanh toán thành công!" : "Payment Received Successfully!"}
            </h1>

            
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold rounded-full shadow-xs">
              <Icon name="check_circle" className="text-[16px]" />
              <span>
                {locale === "vi"
                  ? `Đơn #${orderCode.replace("#", "")} • ${Number(invoiceSnapshot?.totalAmount ?? vietQrInfo?.amount ?? totalAmount).toLocaleString("vi-VN")} VND • Đã xác nhận`
                  : `Order #${orderCode.replace("#", "")} • ${Number(invoiceSnapshot?.totalAmount ?? vietQrInfo?.amount ?? totalAmount).toLocaleString("vi-VN")} VND • Confirmed via SePay Webhook`}
              </span>
            </div>

            
            <p className="text-xs sm:text-sm text-[#544243] leading-relaxed px-2">
              {locale === "vi" ? (
                <>
                  Cảm ơn <strong className="text-[#1D1B19] font-semibold">{customerName}</strong>! Đơn bánh của bạn đã được ghi nhận và chuyển đến nhân viên bán hàng (NV-BH) của tiệm để kiểm tra trước khi làm bánh.
                </>
              ) : (
                <>
                  Thank you, <strong className="text-[#1D1B19] font-semibold">{customerName}</strong>! Your payment has been securely confirmed. Your custom design has been dispatched to our sales team (NV-BH) for technical review before baking.
                </>
              )}
            </p>

            
            <div className="w-full bg-[#F9F2EE] rounded-xl p-3.5 flex items-start gap-3 text-left border border-[#7A3E2D]/15">
              <div className="w-8 h-8 rounded-lg bg-[#F3EDE9] text-[#71594D] flex items-center justify-center shrink-0">
                <Icon name="local_shipping" className="text-[18px]" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase tracking-wide text-[#4C0816]">
                  {locale === "vi" ? "Thời gian giao / nhận dự kiến" : "Estimated Atelier Dispatch"}
                </span>
                <span className="text-xs text-[#544243] mt-0.5">
                  {deliveryDate} • {timeSlot} {locale === "vi" ? "tại" : "at"} {streetAddress} ({currentDistance.toFixed(1)} {locale === "vi" ? "km từ tiệm 439 Phan Châu Trinh" : "km from atelier at 439 Phan Chau Trinh"}).
                </span>
              </div>
            </div>

            
            <div className="w-full bg-[#FFF8F4] rounded-xl p-3 flex items-center justify-center gap-2 text-xs font-medium text-[#71594D] border border-[#7A3E2D]/15">
              <Icon name="mark_email_read" className="text-[18px] text-[#4C0816]" />
              <span>
                {emailReceiptIncluded && (customerEmail || user?.email) ? (
                  locale === "vi" ? (
                    <>
                      Hóa đơn và thông báo tiến độ làm bánh đã được gửi tới{" "}
                      <strong className="text-[#1D1B19]">{customerEmail || user?.email}</strong>.
                    </>
                  ) : (
                    <>
                      Your cinema-ticket invoice &amp; live stage updates have been dispatched to{" "}
                      <strong className="text-[#1D1B19]">{customerEmail || user?.email}</strong>.
                    </>
                  )
                ) : locale === "vi" ? (
                  <>Bạn có thể theo dõi tiến độ làm bánh bất cứ lúc nào tại mục Theo dõi đơn.</>
                ) : (
                  <>Email stage alerts opted out. You can track live progress anytime via Track Orders.</>
                )}
              </span>
            </div>

            
            <div className="flex flex-col gap-2.5 pt-2">
              <Link
                href={`/track?code=${encodeURIComponent(orderCode.replace("#", ""))}&phone=${encodeURIComponent(customerPhone)}`}
                className="w-full h-[50px] bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-sm rounded-full shadow-md active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{locale === "vi" ? "Theo dõi tiến độ làm bánh" : "Track My Cake Progress"}</span>
                <Icon name="arrow_forward" className="text-[18px]" />
              </Link>

              <button
                type="button"
                onClick={() => setIsInvoiceModalOpen(true)}
                className="w-full h-[48px] bg-[#F3EDE9] text-[#4C0816] hover:bg-[#EDCDBE] font-bold text-sm rounded-full transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs border border-[#7A3E2D]/20"
              >
                <Icon name="receipt_long" className="text-[18px]" />
                <span>{locale === "vi" ? "Xem hóa đơn" : "View Invoice"}</span>
              </button>

              <Link
                href="/home"
                className="text-xs font-semibold text-[#71594D] hover:text-[#4C0816] underline transition-colors pt-1"
              >
                {locale === "vi" ? "Quay về trang chủ" : "Return to Homepage"}
              </Link>
            </div>
          </div>
        </section>

        
        {isInvoiceModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 bg-[#280006]/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-all duration-300"
          >
            <div className="bg-white rounded-2xl p-6 sm:p-7 max-w-xl w-full shadow-2xl relative text-left max-h-[90vh] overflow-y-auto border-[1.5px] border-[#7A3E2D] space-y-4">
              
              <div className="flex items-start justify-between pb-3 bg-[#F9F2EE] -mx-6 -mt-6 p-6 rounded-t-2xl border-b border-[#7A3E2D]/15">
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <Icon name="cake" className="text-[#4C0816] text-[20px]" />
                    <span className="font-headline font-bold text-[#4C0816] text-base">CustomCakeAI Atelier</span>
                  </div>
                  <p className="text-[11px] text-[#71594D] mt-0.5">Haute Confectionery • 439 Phan Chau Trinh, Hai Chau, Da Nang</p>
                  <p className="text-[11px] text-[#544243]">Hotline: (+84) 905 123 456 • Tax ID: 0401889211</p>
                </div>
                <button
                  type="button"
                  aria-label="Close invoice dialog"
                  onClick={() => setIsInvoiceModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#71594D] hover:text-[#4C0816] transition-colors cursor-pointer border border-[#7A3E2D]/20"
                >
                  <Icon name="close" className="text-[18px]" />
                </button>
              </div>

              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-1">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-[#71594D] block">
                    {locale === "vi" ? "Biên nhận chính thức" : "Official Receipt"}
                  </span>
                  <h2 className="font-headline font-bold text-lg text-[#4C0816]">
                    {locale === "vi" ? "HÓA ĐƠN ĐẶT BÁNH" : "CUSTOMER ORDER INVOICE"}
                  </h2>
                </div>
                <div className="text-left sm:text-right font-mono text-xs text-[#544243]">
                  <div><strong className="text-[#1D1B19]">#INV-2026-{(invoiceSnapshot?.orderCode || orderCode).replace("#", "")}</strong></div>
                  <div>{invoiceSnapshot?.issuedDateLabel || new Date().toLocaleDateString(locale === "vi" ? "vi-VN" : "en-US", { month: "short", day: "numeric", year: "numeric" })}</div>
                </div>
              </div>

              
              <div className="bg-[#F9F2EE] rounded-xl p-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border border-[#7A3E2D]/15">
                <div>
                  <span className="text-[10px] font-bold text-[#71594D] uppercase block mb-0.5">
                    {locale === "vi" ? "Thông tin người nhận" : "Recipient Details"}
                  </span>
                  <p className="font-bold text-[#1D1B19]">{invoiceSnapshot?.customerName || customerName}</p>
                  <p className="text-[#544243]">{invoiceSnapshot?.customerPhone || customerPhone}</p>
                  <p className="text-[#544243]">{invoiceSnapshot?.customerEmail || customerEmail}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-[#71594D] uppercase block mb-0.5">
                    {(invoiceSnapshot?.fulfillmentType || (isDelivery ? "delivery" : "pickup")) === "pickup"
                      ? locale === "vi"
                        ? "Nhận tại quầy tiệm"
                        : "Atelier Pickup Desk"
                      : locale === "vi"
                      ? "Địa chỉ giao bánh"
                      : "Delivery Destination"}
                  </span>
                  <p className="font-semibold text-[#1D1B19]">
                    {(invoiceSnapshot?.fulfillmentType || (isDelivery ? "delivery" : "pickup")) === "pickup"
                      ? "439 Phan Chau Trinh, Hai Chau, Da Nang"
                      : (invoiceSnapshot?.streetAddress || streetAddress)}
                  </p>
                  <p className="text-[#544243]">
                    {(invoiceSnapshot?.fulfillmentType || (isDelivery ? "delivery" : "pickup")) === "pickup"
                      ? locale === "vi"
                        ? "Cửa hàng chính • 439 Phan Châu Trinh"
                        : "Flagship Boutique • 439 Phan Chau Trinh"
                      : locale === "vi"
                      ? `Khoảng cách: ${(invoiceSnapshot?.distanceKm ?? currentDistance).toFixed(1)} km từ tiệm`
                      : `Distance: ${(invoiceSnapshot?.distanceKm ?? currentDistance).toFixed(1)} km from kitchen`}
                  </p>
                  <p className="text-[#71594D] font-medium">
                    {locale === "vi" ? "Khung giờ:" : "Slot:"} {invoiceSnapshot?.deliveryDate || deliveryDate} • {invoiceSnapshot?.timeSlot || timeSlot}
                  </p>
                </div>
              </div>

              
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-[#F3EDE9] text-[#71594D] font-bold uppercase tracking-wider">
                      <th className="py-2 px-3 rounded-l-lg">
                        {locale === "vi" ? "Món bánh & Chi tiết" : "Item Description & Specifications"}
                      </th>
                      <th className="py-2 px-2 text-center">{locale === "vi" ? "SL" : "Qty"}</th>
                      <th className="py-2 px-3 text-right rounded-r-lg">
                        {locale === "vi" ? "Thành tiền (VND)" : "Amount (VND)"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#7A3E2D]/10">
                    {(invoiceSnapshot?.items && invoiceSnapshot.items.length > 0 ? invoiceSnapshot.items : items.map((cartItem) => ({
                      id: cartItem.id,
                      cakeName: cartItem.cakeName,
                      sizeLabel: cartItem.customization?.size ? `${cartItem.customization.size}cm` : "Artisan Size",
                      spongeLabel: cartItem.customization?.spongeFlavor || "Vanilla Chiffon",
                      letteringText: cartItem.customization?.letteringText || undefined,
                      quantity: cartItem.quantity,
                      lineTotal: cartItem.price * cartItem.quantity,
                    }))).length > 0 ? (
                      (invoiceSnapshot?.items && invoiceSnapshot.items.length > 0 ? invoiceSnapshot.items : items.map((cartItem) => ({
                        id: cartItem.id,
                        cakeName: cartItem.cakeName,
                        sizeLabel: cartItem.customization?.size ? `${cartItem.customization.size}cm` : "Artisan Size",
                        spongeLabel: cartItem.customization?.spongeFlavor || "Vanilla Chiffon",
                        letteringText: cartItem.customization?.letteringText || undefined,
                        quantity: cartItem.quantity,
                        lineTotal: cartItem.price * cartItem.quantity,
                      }))).map((invItem) => (
                        <tr key={invItem.id}>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-[#4C0816]">{invItem.cakeName}</div>
                            <div className="text-[11px] text-[#544243]">
                              {invItem.sizeLabel} • {invItem.spongeLabel}
                            </div>
                            {invItem.letteringText && (
                              <div className="text-[11px] text-[#C9A45C] italic">Message: &quot;{invItem.letteringText}&quot;</div>
                            )}
                          </td>
                          <td className="py-2.5 px-2 text-center text-[#544243]">{invItem.quantity}</td>
                          <td className="py-2.5 px-3 text-right font-bold text-[#4C0816]">
                            {Number(invItem.lineTotal).toLocaleString("vi-VN")}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-[#4C0816]">Artisanal Celebration Cake</div>
                          <div className="text-[11px] text-[#544243]">Handcrafted Signature Tier</div>
                        </td>
                        <td className="py-2.5 px-2 text-center text-[#544243]">1</td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#4C0816]">
                          {cakeSubtotal.toLocaleString("vi-VN")}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td className="py-2.5 px-3">
                        <span className="font-medium text-[#1D1B19]">Complimentary Atelier Display Box &amp; Silk Ribbon</span>
                        <span className="block text-[11px] text-[#71594D]">Standard luxury packaging included</span>
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#544243]">1</td>
                      <td className="py-2.5 px-3 text-right text-[#2D6A4F] font-bold">FREE</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3">
                        <span className="font-medium text-[#1D1B19]">
                          {(invoiceSnapshot?.fulfillmentType || (isDelivery ? "delivery" : "pickup")) === "pickup"
                            ? "Atelier Counter Self-Pickup (Desk A)"
                            : "Atelier Metro Handover Delivery"}
                        </span>
                        <span className="block text-[11px] text-[#544243]">
                          {(invoiceSnapshot?.fulfillmentType || (isDelivery ? "delivery" : "pickup")) === "pickup"
                            ? "439 Phan Chau Trinh Flagship Boutique"
                            : `${(invoiceSnapshot?.distanceKm ?? currentDistance).toFixed(1)} km from 439 Phan Chau Trinh`}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-center text-[#544243]">1</td>
                      <td className={`py-2.5 px-3 text-right font-bold ${
                        (invoiceSnapshot?.shippingFee ?? calculatedShippingFee) === 0
                          ? "text-[#2D6A4F]"
                          : "text-[#4C0816]"
                      }`}>
                        {(invoiceSnapshot?.shippingFee ?? calculatedShippingFee) === 0
                          ? (locale === "vi" ? "MIỄN PHÍ" : "FREE")
                          : `+${Number(invoiceSnapshot?.shippingFee ?? calculatedShippingFee).toLocaleString("vi-VN")} VND`}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              
              <div className="bg-[#F9F2EE] rounded-xl p-3 space-y-1.5 text-xs">
                <div className="flex justify-between items-center text-[#544243]">
                  <span>{locale === "vi" ? "Tiền bánh (Tạm tính)" : "Confectionery Subtotal"}</span>
                  <span className="font-semibold">
                    {Number(invoiceSnapshot?.subtotalItemsAndDelivery ?? taxableBase).toLocaleString("vi-VN")} VND
                  </span>
                </div>
                <div className="flex justify-between items-center text-[#2D6A4F]">
                  <span>{locale === "vi" ? "Thuế GTGT 10% (Đã gồm)" : "10% Confectionery VAT (Included)"}</span>
                  <span className="font-semibold">
                    {locale === "vi"
                      ? `(Đã gồm: ${Number(invoiceSnapshot?.taxAmount ?? taxAmount).toLocaleString("vi-VN")} VND)`
                      : `Included in Subtotal (${Number(invoiceSnapshot?.taxAmount ?? taxAmount).toLocaleString("vi-VN")} VND)`}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[#544243]">
                  <span>{locale === "vi" ? "Phí giao hàng" : "Atelier Delivery Fee"}</span>
                  <span className="font-semibold">
                    {(invoiceSnapshot?.shippingFee ?? calculatedShippingFee) === 0
                      ? locale === "vi"
                        ? "Miễn phí (0 VND)"
                        : "Complimentary (0 VND)"
                      : `+${Number(invoiceSnapshot?.shippingFee ?? calculatedShippingFee).toLocaleString("vi-VN")} VND`}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-[#7A3E2D]/15 font-bold text-[#4C0816] text-sm">
                  <span>
                    {(invoiceSnapshot?.isPaid ?? isPaymentConfirmed) && (invoiceSnapshot?.paymentMethod || paymentMethod) !== "COD"
                      ? locale === "vi"
                        ? "Tổng đã thanh toán"
                        : "Total Amount Paid"
                      : (invoiceSnapshot?.paymentMethod || paymentMethod) === "COD"
                      ? locale === "vi"
                        ? "Tổng cần thanh toán (COD)"
                        : "Total Amount Due (COD)"
                      : locale === "vi"
                      ? "Tổng cần thanh toán"
                      : "Total Amount Due"}
                  </span>
                  <span className="text-base">{Number(invoiceSnapshot?.totalAmount ?? totalAmount).toLocaleString("vi-VN")} VND</span>
                </div>
              </div>

              
              {(invoiceSnapshot?.isPaid ?? (isPaymentConfirmed && paymentMethod === "VIETQR")) && (invoiceSnapshot?.paymentMethod || paymentMethod) === "VIETQR" ? (
                <div className="flex items-center gap-2 text-[#2D6A4F] bg-[#D8F3DC] px-3 py-1.5 rounded-lg text-xs font-semibold">
                  <Icon name="check_circle" className="text-[16px]" />
                  <span>{locale === "vi" ? "Đã thanh toán đủ qua VietQR VPBank" : "Paid in Full via VietQR VPBank"}</span>
                </div>
              ) : (invoiceSnapshot?.paymentMethod || paymentMethod) === "COD" ? (
                <div className="flex items-center gap-2 text-[#92400E] bg-[#FEF3C7] px-3 py-1.5 rounded-lg text-xs font-semibold">
                  <Icon name="payments" className="text-[16px]" />
                  <span>
                    {locale === "vi"
                      ? "Thanh toán tiền mặt khi nhận bánh (COD)"
                      : "Cash on Delivery (COD) — Collect Upon Handover"}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-[#92400E] bg-[#FEF3C7] px-3 py-1.5 rounded-lg text-xs font-semibold">
                  <Icon name="schedule" className="text-[16px]" />
                  <span>{locale === "vi" ? "Đang chờ thanh toán VietQR" : "Awaiting VietQR Transfer Settlement"}</span>
                </div>
              )}

              
              <div className="flex items-center justify-between pt-2 border-t border-[#7A3E2D]/15">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handlePrintOrDownloadInvoice("print")}
                    className="px-3.5 py-1.5 rounded-full bg-[#F3EDE9] text-[#4C0816] text-xs font-bold hover:bg-[#EDCDBE] transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Icon name="print" className="text-[15px]" />
                    <span>{locale === "vi" ? "In hóa đơn" : "Print Invoice"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintOrDownloadInvoice("pdf")}
                    className="px-3.5 py-1.5 rounded-full bg-[#F3EDE9] text-[#71594D] text-xs font-bold hover:bg-[#EDCDBE] transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Icon name="download" className="text-[15px]" />
                    <span>{locale === "vi" ? "Tải PDF" : "Download PDF"}</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setIsInvoiceModalOpen(false)}
                  className="px-5 py-1.5 rounded-full bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006] transition-colors cursor-pointer"
                >
                  {locale === "vi" ? "Xong" : "Done"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  }

  return (
    <div className="w-full bg-[#FFF8F4] min-h-screen py-6 sm:py-10 px-4 sm:px-6 lg:px-12">
      <div className="max-w-[1440px] mx-auto space-y-8">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs sm:text-sm text-[#71594D] font-medium"
          >
            <Link href="/home" className="hover:text-[#4C0816] transition-colors">
              Home
            </Link>
            <Icon name="chevron_right" className="text-[16px] text-[#dac1c1]" />
            <Link href="/menu" className="hover:text-[#4C0816] transition-colors">
              {t.header.navMenu}
            </Link>
            <Icon name="chevron_right" className="text-[16px] text-[#dac1c1]" />
            <Link href="/cart" className="hover:text-[#4C0816] transition-colors">
              {locale === "vi" ? "Giỏ hàng" : "Cart"}
            </Link>
            <Icon name="chevron_right" className="text-[16px] text-[#dac1c1]" />
            <span className="text-[#4C0816] font-bold">
              {locale === "vi" ? "Thanh toán" : "Checkout"}
            </span>
          </nav>
        </div>

        
        <div className="w-full bg-[#f8f2ee] border border-[#ecd8ce] rounded-2xl shadow-sm px-4 sm:px-10 py-5">
          <div className="relative w-full max-w-[1200px] mx-auto">
            <div className="absolute top-5 left-[5%] right-[5%] h-[2.5px] -translate-y-1/2 z-0 pointer-events-none">
              <div className="absolute left-0 top-0 h-full w-full bg-[#4C0816]" />
            </div>

            <div className="relative z-10 grid grid-cols-5 text-center">
              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-[#4C0816] text-white flex items-center justify-center shadow-sm ring-4 ring-[#f8f2ee]">
                  <Icon name="check" className="text-[19px] font-bold" />
                </div>
                <span className="text-xs sm:text-[13px] text-[#280006] font-semibold mt-2.5 whitespace-nowrap">
                  {locale === "vi" ? "1. Thực đơn" : "1. Menu"}
                </span>
              </div>

              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-[#4C0816] text-white flex items-center justify-center shadow-sm ring-4 ring-[#f8f2ee]">
                  <Icon name="check" className="text-[19px] font-bold" />
                </div>
                <span className="text-xs sm:text-[13px] text-[#280006] font-semibold mt-2.5 whitespace-nowrap">
                  {locale === "vi" ? "2. Tùy chỉnh" : "2. Customize"}
                </span>
              </div>

              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-[#4C0816] text-white flex items-center justify-center shadow-sm ring-4 ring-[#f8f2ee]">
                  <Icon name="check" className="text-[19px] font-bold" />
                </div>
                <span className="text-xs sm:text-[13px] text-[#280006] font-semibold mt-2.5 whitespace-nowrap">
                  {locale === "vi" ? "3. Giỏ hàng" : "3. Cart"}
                </span>
              </div>

              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-[#4C0816] text-white flex items-center justify-center shadow-sm ring-4 ring-[#f8f2ee]">
                  <Icon name="check" className="text-[19px] font-bold" />
                </div>
                <span className="text-xs sm:text-[13px] text-[#280006] font-semibold mt-2.5 whitespace-nowrap">
                  {locale === "vi" ? "4. Thông tin" : "4. Details"}
                </span>
              </div>

              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-[#fde8e1] border-[1.5px] border-[#4C0816] text-[#4C0816] flex items-center justify-center shadow-sm ring-4 ring-[#f8f2ee]">
                  <Icon name="verified" className="text-[20px]" />
                </div>
                <span className="text-xs sm:text-[13px] text-[#4C0816] font-bold mt-2.5 whitespace-nowrap">
                  {locale === "vi" ? "5. Thanh toán" : "5. Payment"}
                </span>
              </div>
            </div>
          </div>
        </div>

        
        <div className="w-full bg-[#ffeed9] border border-[#f5c79e] rounded-2xl p-4 flex items-center gap-3.5 shadow-sm">
          <div className="w-9 h-9 rounded-full bg-[#8f4900]/10 flex items-center justify-center shrink-0 text-[#8f4900]">
            <Icon name="oven_gen" className="text-[20px]" />
          </div>
          <p className="text-xs sm:text-sm text-[#523300] leading-snug">
            {locale === "vi" ? (
              <>
                <strong className="font-bold text-[#8f4900]">Địa điểm xuất phát của tiệm:</strong> 439 Phan Châu Trinh, Hải Châu, Đà Nẵng. Miễn phí giao trong bán kính ≤ 2,0 km. Trên 2 km phụ thu phí giao cố định 15.000đ. Tiệm nhận giao tối đa trong bán kính 10 km để giữ bánh luôn tươi ngon.
              </>
            ) : (
              <>
                <strong className="font-bold text-[#8f4900]">Bakery Dispatch Origin:</strong> 439 Phan
                Chau Trinh, Hai Chau, Da Nang. Free delivery for addresses &le; 2.0 km. Deliveries over 2 km
                carry a flat 15,000 VND courier fee. Maximum freshness dispatch radius is strictly 10 km.
              </>
            )}
          </p>
        </div>

        
        {/* Express Buy Now Banner */}
        {isExpressMode && expressItem && (
          <div className="w-full bg-white border border-[#4C0816]/25 rounded-2xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#4C0816] text-white flex items-center justify-center shrink-0">
                <Icon name="bolt" className="text-[18px]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-[#4C0816]">
                  {locale === "vi" ? "Mua ngay (Thanh toán nhanh)" : "Express Buy Now Checkout"}
                </p>
                <p className="text-xs text-[#71594D] truncate">
                  {locale === "vi" ? (
                    <>
                      Đang thanh toán trực tiếp <strong className="text-[#280006]">{expressItem.cakeName}</strong>. Giỏ hàng hiện tại của bạn ({cartItems.length} món) vẫn được giữ nguyên.
                    </>
                  ) : (
                    <>
                      Checking out <strong className="text-[#280006]">{expressItem.cakeName}</strong> directly. Your saved bag ({cartItems.length} item{cartItems.length === 1 ? "" : "s"}) remains untouched.
                    </>
                  )}
                </p>
              </div>
            </div>
            {cartItems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearExpressItem();
                  router.replace("/checkout");
                }}
                className="shrink-0 px-3.5 py-2 rounded-full border border-[#7A3E2D]/30 bg-[#FFF8F4] hover:bg-[#4C0816] hover:text-white text-[#4C0816] text-xs font-bold transition-colors cursor-pointer"
              >
                {locale === "vi" ? `Chuyển sang giỏ hàng (${cartItems.length})` : `Switch to Full Cart (${cartItems.length})`}
              </button>
            )}
          </div>
        )}

        {/* Stepper */}

        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border-[1.5px] border-[#7A3E2D]/20 shadow-sm space-y-6">
              
              <div className="flex items-center justify-between pb-4 border-b border-[#7A3E2D]/15">
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                    {locale === "vi" ? "Bước 1 / 2" : "Step 1 of 2"}
                  </span>
                  <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#4C0816] mt-0.5">
                    1. {t.checkout.fulfillmentHeading}
                  </h2>
                </div>
                <div className="w-10 h-10 rounded-full bg-[#FFF8F4] flex items-center justify-center text-[#4C0816]">
                  <Icon name="local_shipping" className="text-[22px]" />
                </div>
              </div>

              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                <button
                  type="button"
                  onClick={() => handleFulfillmentChange("delivery")}
                  className={`relative flex flex-col justify-between p-5 rounded-2xl text-left cursor-pointer transition-all ${
                    fulfillmentType === "delivery"
                      ? "border-2 border-[#4C0816] bg-[#FFF8F4] shadow-sm"
                      : "border border-[#7A3E2D]/25 bg-white hover:bg-[#FFF8F4]/50"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="w-11 h-11 rounded-xl bg-[#4C0816]/10 flex items-center justify-center text-[#4C0816]">
                        <Icon name="local_shipping" className="text-[24px]" />
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center ${
                          fulfillmentType === "delivery" ? "bg-[#4C0816]" : "bg-[#EDCDBE]"
                        }`}
                      >
                        <Icon
                          name="check"
                          className={`text-[14px] ${
                            fulfillmentType === "delivery" ? "text-white" : "text-transparent"
                          }`}
                        />
                      </div>
                    </div>
                    <h3 className="font-headline text-base font-bold text-[#4C0816] mb-1">
                      {t.checkout.deliveryOption}
                    </h3>
                    <p className="text-xs text-[#544243] leading-tight mb-3">
                      {locale === "vi"
                        ? "Tính khoảng cách từ tiệm 439 Phan Châu Trinh qua Google Maps"
                        : "Calculated via Google Maps Distance API from 439 Phan Chau Trinh"}
                    </p>
                  </div>
                  <div className="pt-2 flex items-center justify-between border-t border-[#7A3E2D]/15">
                    <span className="px-2.5 py-1 rounded-full bg-[#4C0816] text-white text-[11px] font-bold">
                      {currentDistance <= 2.0
                        ? locale === "vi"
                          ? "MIỄN PHÍ (< 2 km)"
                          : "FREE (< 2 km)"
                        : isOver10Km
                        ? locale === "vi"
                          ? "QUÁ 10KM"
                          : "EXCEEDS 10KM"
                        : isFreeShip500K
                        ? locale === "vi"
                          ? "MIỄN PHÍ (≥ 500k)"
                          : "FREE (≥ 500k)"
                        : calculatedShippingFee === 0
                        ? locale === "vi"
                          ? "MIỄN PHÍ (0 VND)"
                          : "FREE (0 VND)"
                        : `+${calculatedShippingFee.toLocaleString("vi-VN")} VND`}
                    </span>
                    <span className="text-xs text-[#71594D] font-medium">
                      {locale === "vi" ? "Giao tận nhà" : "Doorstep Courier"}
                    </span>
                  </div>
                </button>

                
                <button
                  type="button"
                  onClick={() => handleFulfillmentChange("pickup")}
                  className={`relative flex flex-col justify-between p-5 rounded-2xl text-left cursor-pointer transition-all ${
                    fulfillmentType === "pickup"
                      ? "border-2 border-[#4C0816] bg-[#FFF8F4] shadow-sm"
                      : "border border-[#7A3E2D]/25 bg-white hover:bg-[#FFF8F4]/50"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="w-11 h-11 rounded-xl bg-[#FFF8F4] flex items-center justify-center text-[#7A3E2D] border border-[#7A3E2D]/20">
                        <Icon name="storefront" className="text-[24px]" />
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center ${
                          fulfillmentType === "pickup" ? "bg-[#4C0816]" : "bg-[#EDCDBE]"
                        }`}
                      >
                        <Icon
                          name="check"
                          className={`text-[14px] ${
                            fulfillmentType === "pickup" ? "text-white" : "text-transparent"
                          }`}
                        />
                      </div>
                    </div>
                    <h3 className="font-headline text-base font-bold text-[#1D1B19] mb-1">
                      {t.checkout.pickupOption}
                    </h3>
                    <p className="text-xs text-[#544243] leading-tight mb-3">
                      {locale === "vi"
                        ? "Nhận trực tiếp tại 439 Phan Châu Trinh • Miễn phí (0đ)"
                        : "Collect directly at atelier 439 Phan Chau Trinh • Free (0 VND)"}
                    </p>
                  </div>
                  <div className="pt-2 flex items-center justify-between border-t border-[#7A3E2D]/15">
                    <span className="px-2.5 py-1 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[11px] font-bold">
                      {locale === "vi" ? "Miễn phí (0 ₫)" : "Free Pickup (0 ₫)"}
                    </span>
                    <span className="text-xs text-[#71594D] font-medium">
                      {locale === "vi" ? "Không giới hạn km" : "No Distance Limit"}
                    </span>
                  </div>
                </button>
              </div>

              
              {user ? (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-[#FFF8F4] to-[#FBF4EE] border border-[#C9A45C]/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#4C0816] text-[#C9A45C] flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                      👑
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-headline font-bold text-sm text-[#4C0816]">
                          {user.name}
                        </span>
                        <span className="text-[10px] bg-[#C9A45C]/20 text-[#4C0816] px-2 py-0.5 rounded-full font-bold">
                          {user.tier} {locale === "vi" ? "Thành viên" : "Member"}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#71594D] mt-0.5">
                        {locale === "vi"
                          ? "Đã tải thông tin liên hệ & địa chỉ đã lưu tại Đà Nẵng."
                          : "Member contact & saved Da Nang addresses loaded."}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => continueAsGuest()}
                    className="px-3.5 py-1.5 rounded-full border border-[#7A3E2D]/30 text-[#71594D] text-xs hover:border-[#4C0816] hover:text-[#4C0816] transition-colors cursor-pointer shrink-0"
                  >
                    {locale === "vi" ? "Đặt với tư cách khách" : "Switch to Guest Checkout"}
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#7A3E2D]/20 space-y-3">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white border border-[#7A3E2D]/20 flex items-center justify-center text-[#7A3E2D] shrink-0">
                        <Icon name="person_outline" className="text-[22px]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-headline font-bold text-sm text-[#4C0816]">
                            {locale === "vi" ? "Khách đặt bánh" : "Guest Customer"}
                          </span>
                          <span className="text-[10px] bg-[#EDCDBE]/60 text-[#4C0816] px-2 py-0.5 rounded-full font-bold">
                            {locale === "vi" ? "Không cần đăng nhập" : "No Login Required"}
                          </span>
                          <span className="text-[10px] bg-[#BA1A1A]/10 text-[#BA1A1A] border border-[#BA1A1A]/20 px-2 py-0.5 rounded-full font-semibold">
                            {locale === "vi" ? "Không lưu lịch sử" : "Ephemeral (No History Retained)"}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#71594D] mt-0.5">
                          {locale === "vi"
                            ? "Đặt bánh trực tiếp không cần tài khoản. Theo dõi bằng Mã đơn + Số điện thoại."
                            : "Order directly without an account. Track live baking via Order Code + Phone during active fulfillment."}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href="/login?redirect=/checkout"
                        className="px-3.5 py-1.5 rounded-full bg-[#4C0816] text-[#FFF8F4] text-xs font-bold hover:bg-[#280006] transition-all shadow-xs"
                      >
                        {t.auth.signInBtn}
                      </Link>
                      <Link
                        href="/register?redirect=/checkout"
                        className="px-3.5 py-1.5 rounded-full border border-[#4C0816] text-[#4C0816] hover:bg-[#4C0816] hover:text-white text-xs font-bold transition-all shadow-xs"
                      >
                        {t.header.registerBtn}
                      </Link>
                    </div>
                  </div>

                  
                  <div className="p-2.5 rounded-xl bg-white/80 border border-[#7A3E2D]/15 flex items-start gap-2 text-[11px] text-[#544243] leading-relaxed">
                    <Icon name="info" className="text-[16px] text-[#7A3E2D] shrink-0 mt-0.5" />
                    <p>
                      {locale === "vi" ? (
                        <>
                          <strong className="text-[#4C0816]">Lưu ý cho khách vãng lai:</strong> Đơn đặt không đăng nhập sẽ <strong>không được lưu lại lịch sử</strong> sau khi giao bánh xong. Để lưu hóa đơn và đặt lại nhanh, bạn có thể đăng ký tài khoản thành viên.
                        </>
                      ) : (
                        <>
                          <strong className="text-[#4C0816]">Guest Order Policy:</strong> As a guest customer, your order details and purchase history will <strong>NOT be saved or retained</strong> after fulfillment (once delivered or picked up at the atelier). To save recurring receipts, re-order favorites, and retain order history, please consider registering an Atelier Member Account.
                        </>
                      )}
                    </p>
                  </div>
                </div>
              )}

              
              {user && user.savedAddresses?.length > 0 && fulfillmentType === "delivery" && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#202124] uppercase tracking-wider flex items-center gap-1.5">
                      <Icon name="bookmark" className="text-[#C9A45C] text-[16px]" />
                      <span>{t.profile.savedAddressesHeading}</span>
                    </label>
                    <Link
                      href="/profile?tab=addresses"
                      className="text-[11px] text-[#4C0816] hover:underline font-semibold"
                    >
                      {locale === "vi" ? "Quản lý địa chỉ →" : "Manage Addresses ➔"}
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {user.savedAddresses.map((addr) => {
                      const isSelected = selectedSavedAddressId === addr.id;
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => handleSelectSavedAddress(addr)}
                          className={`p-3 rounded-2xl text-left border transition-all cursor-pointer ${
                            isSelected
                              ? "border-2 border-[#4C0816] bg-[#FFF8F4] shadow-xs"
                              : "border border-[#7A3E2D]/20 bg-white hover:bg-[#FFF8F4]/50"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="text-xs font-bold text-[#4C0816] flex items-center gap-1 truncate">
                              <Icon name="place" className="text-[14px]" />
                              <span>{addr.label}</span>
                            </span>
                            {addr.isDefault && (
                              <span className="text-[9px] bg-[#4C0816] text-white px-1.5 py-0.2 rounded-full font-bold">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#544243] line-clamp-1">{addr.streetAddress}</p>
                          <span className="text-[10px] text-[#71594D] mt-1 block">
                            {addr.distanceKm} km from Atelier
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
                    {t.profile.fullNameLabel} <span className="text-[#BA1A1A]">*</span>
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={locale === "vi" ? "Họ và tên người nhận" : "Recipient's full name"}
                    className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#7A3E2D]/30 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#C9A45C]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
                    {t.profile.phoneLabel} <span className="text-[#BA1A1A]">*</span>
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="090X XXX XXX"
                    className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#7A3E2D]/30 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#C9A45C]"
                  />
                </div>
              </div>

              
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
                  {t.profile.emailLabel} <span className="text-[#BA1A1A]">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none text-[#71594D]">
                    <Icon name="mail" className="text-[18px]" />
                  </span>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="your.name@domain.com"
                    className="w-full h-11 pl-11 pr-3.5 rounded-xl bg-white border border-[#7A3E2D]/30 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#C9A45C]"
                  />
                </div>
                <span className="text-[11px] text-[#71594D] block">
                  {locale === "vi"
                    ? "Hóa đơn điện tử và ảnh bánh hoàn thiện sẽ được gửi về email này."
                    : "Automated electronic invoice receipt and baking QA photos will be sent to this email."}
                </span>
              </div>

              
              {!user && (
                <div className="p-3.5 rounded-2xl bg-[#FFF8F4]/80 border border-[#7A3E2D]/20 space-y-2">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={createAccountWithOrder}
                      onChange={(e) => setCreateAccountWithOrder(e.target.checked)}
                      className="w-4 h-4 mt-0.5 rounded border-[#7A3E2D] text-[#4C0816] focus:ring-[#4C0816]"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-[#4C0816] block">
                        {locale === "vi"
                          ? "Tạo tài khoản thành viên cùng đơn này (Lưu lịch sử đơn)"
                          : "Create an Atelier Member Account with this order (Retain purchase history)"}
                      </span>
                      <span className="text-[#71594D] text-[11px]">
                        {locale === "vi"
                          ? "Lưu lại mẫu bánh yêu thích, địa chỉ giao hàng và đặt lại chỉ với 1 lần chạm."
                          : "Prevents order data from expiring upon fulfillment: permanently saves your cake blueprints, delivery addresses, and enables 1-click re-ordering."}
                      </span>
                    </div>
                  </label>

                  {createAccountWithOrder && (
                    <div className="pt-2 pl-6 space-y-2 animate-in fade-in slide-in-from-top-1">
                      <label className="text-[10px] font-bold text-[#71594D] uppercase tracking-wider block">
                        {locale === "vi" ? "Đặt mật khẩu tài khoản" : "Set Account Password"}
                      </label>
                      <input
                        type="password"
                        value={accountPassword}
                        onChange={(e) => setAccountPassword(e.target.value)}
                        placeholder={locale === "vi" ? "•••••••• (Tối thiểu 6 ký tự)" : "•••••••• (Min 6 characters)"}
                        className="w-full sm:w-72 h-10 px-3 rounded-xl bg-white border border-[#7A3E2D]/30 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                      />
                    </div>
                  )}
                </div>
              )}

              
              {fulfillmentType === "delivery" ? (
                <div className="space-y-5 pt-3 border-t border-[#7A3E2D]/15">
                  
                  <div className="space-y-1.5 relative" ref={autocompleteRef}>
                    <div className="flex items-center justify-between pb-1">
                      <label className="text-xs font-bold text-[#202124] uppercase tracking-wider flex items-center gap-1.5">
                        <Icon name="search" className="text-[#1A73E8] text-[18px]" />
                        <span>
                          {t.checkout.deliveryAddressLabel} <span className="text-[#BA1A1A]">*</span>
                        </span>
                      </label>
                      <span className="text-xs font-bold text-[#4C0816]">
                        {locale === "vi" ? "Xuất phát: 439 Phan Châu Trinh, Hải Châu" : "Origin: 439 Phan Chau Trinh, Hai Chau"}
                      </span>
                    </div>

                    
                    <div className="relative flex items-center bg-white rounded-2xl sm:rounded-full border border-[#dadce0] shadow-md hover:shadow-lg transition-all px-4 py-2.5 gap-2.5 group focus-within:ring-2 focus-within:ring-[#1A73E8]/30 focus-within:border-[#1A73E8]">
                      <span className="text-[#5f6368] shrink-0">
                        <Icon name="search" className="text-[20px]" />
                      </span>

                      <input
                        type="text"
                        value={streetAddress}
                        onChange={(e) => handleAddressChange(e.target.value)}
                        onKeyDown={handleAddressKeyDown}
                        onFocus={() => setIsAutocompleteOpen(true)}
                        onClick={() => setIsAutocompleteOpen(true)}
                        placeholder={
                          locale === "vi"
                            ? "Nhập địa chỉ tại Đà Nẵng (vd: 228 Hàn Thuyên, 45 Bạch Đằng)..."
                            : "Enter Da Nang street address (e.g. 228 Han Thuyen, 45 Bach Dang)..."
                        }
                        className="flex-1 bg-transparent text-[#202124] text-xs sm:text-sm font-medium outline-none placeholder:text-[#5f6368]"
                      />

                      {streetAddress && (
                        <button
                          type="button"
                          onClick={() => {
                            setStreetAddress("");
                            setIsAutocompleteOpen(true);
                          }}
                          className="text-[#5f6368] hover:text-[#202124] p-1 cursor-pointer"
                          title={locale === "vi" ? "Xóa địa chỉ" : "Clear address"}
                        >
                          <Icon name="close" className="text-[18px]" />
                        </button>
                      )}

                      
                      <button
                        type="button"
                        onClick={() => handleTriggerLocate()}
                        className="h-8 px-3 rounded-full bg-[#1A73E8] hover:bg-[#1557b0] text-white flex items-center justify-center gap-1 shrink-0 shadow-sm transition-transform active:scale-95 cursor-pointer text-xs font-bold"
                        title={locale === "vi" ? "Định vị trên bản đồ" : "Locate & Pin Address on Google Maps"}
                      >
                        <Icon name="near_me" className="text-[16px]" />
                        <span>{locale === "vi" ? "Định vị" : "Locate"}</span>
                      </button>
                    </div>

                    
                    {isAutocompleteOpen && (
                      <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-2xl border border-[#dadce0] shadow-2xl z-40 overflow-hidden divide-y divide-[#f1f3f4] max-h-80 overflow-y-auto animate-in fade-in zoom-in-95">
                        
                        {streetAddress.trim().length > 0 ? (
                          <>
                            <div className="p-2.5 bg-[#f8f9fa] flex items-center justify-between text-[11px] font-bold text-[#5f6368]">
                              <span className="flex items-center gap-1.5">
                                <Icon name="search" className="text-[14px] text-[#1A73E8]" />
                                <span>Suggested Addresses (Da Nang)</span>
                              </span>
                              <span>Distance from Atelier</span>
                            </div>

                            {isLoadingPlaces && (
                              <div className="p-4 text-center text-xs text-[#5f6368] flex items-center justify-center gap-2">
                                <Icon name="sync" className="text-[16px] animate-spin text-[#1A73E8]" />
                                <span>Searching address in Da Nang...</span>
                              </div>
                            )}

                            {placesList.length > 0 ? (
                              placesList.map((loc) => {
                                const isOver = loc.distanceKm > 10.0;
                                return (
                                  <button
                                    key={loc.id}
                                    type="button"
                                    onClick={() => handleSelectLocation(loc)}
                                    className="w-full p-3 text-left hover:bg-[#f8f9fa] transition-colors flex items-center justify-between gap-3 cursor-pointer group"
                                  >
                                    <div className="flex items-start gap-2.5 min-w-0">
                                      <span className="text-[#EA4335] mt-0.5 shrink-0 group-hover:scale-110 transition-transform">
                                        <Icon name="place" className="text-[18px]" />
                                      </span>
                                      <div className="min-w-0">
                                        <span className="text-xs sm:text-sm font-medium text-[#202124] block truncate">
                                          {renderHighlightedText(loc.mainText, streetAddress)}
                                        </span>
                                        <span className="text-[11px] text-[#5f6368] block truncate">
                                          {loc.secondaryText}
                                        </span>
                                      </div>
                                    </div>

                                    <span
                                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 whitespace-nowrap ${
                                        loc.distanceKm <= 2.0
                                          ? "bg-[#e6f4ea] text-[#137333]"
                                          : isOver
                                          ? "bg-[#fce8e6] text-[#c5221f]"
                                          : "bg-[#feefe3] text-[#b06000]"
                                      }`}
                                    >
                                      {loc.distanceKm <= 2.0
                                        ? `${loc.distanceKm.toFixed(1)} km (FREE)`
                                        : isOver
                                        ? `⚠️ ${loc.distanceKm.toFixed(1)} km (>10km)`
                                        : `${loc.distanceKm.toFixed(1)} km (+15k)`}
                                    </span>
                                  </button>
                                );
                              })
                            ) : (
                              !isLoadingPlaces && (
                                <div className="p-4 text-center text-xs text-[#5f6368]">
                                  No matching address found. Press Enter or click Locate to pin directly.
                                </div>
                              )
                            )}
                          </>
                        ) : (
                          
                          user?.savedAddresses && user.savedAddresses.length > 0 ? (
                            <>
                              <div className="p-2.5 bg-[#f8f9fa] flex items-center justify-between text-[11px] font-bold text-[#5f6368]">
                                <span className="flex items-center gap-1.5">
                                  <Icon name="bookmark" className="text-[14px] text-[#1A73E8]" />
                                  <span>Saved Profile Addresses</span>
                                </span>
                                <span>Distance</span>
                              </div>
                              {user.savedAddresses.map((addr) => (
                                <button
                                  key={addr.id}
                                  type="button"
                                  onClick={() => handleSelectSavedAddress(addr)}
                                  className="w-full p-3 text-left hover:bg-[#f8f9fa] transition-colors flex items-center justify-between gap-3 cursor-pointer group"
                                >
                                  <div className="flex items-start gap-2.5 min-w-0">
                                    <span className="text-[#1A73E8] mt-0.5 shrink-0 group-hover:scale-110 transition-transform">
                                      <Icon name="home" className="text-[18px]" />
                                    </span>
                                    <div className="min-w-0">
                                      <span className="text-xs sm:text-sm font-bold text-[#202124] block truncate">
                                        {addr.label || addr.streetAddress.split(",")[0]}
                                      </span>
                                      <span className="text-[11px] text-[#5f6368] block truncate">
                                        {addr.streetAddress}
                                      </span>
                                    </div>
                                  </div>
                                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 bg-blue-50 text-[#1A73E8]">
                                    {addr.distanceKm.toFixed(1)} km
                                  </span>
                                </button>
                              ))}
                            </>
                          ) : (
                            
                            <div className="p-4 text-center text-xs text-[#5f6368] flex items-center justify-center gap-2">
                              <Icon name="search" className="text-[16px] text-[#1A73E8]" />
                              <span>Enter house number and street name in Da Nang to search...</span>
                            </div>
                          )
                        )}
                      </div>
                    )}

                    
                    <div className="flex items-center justify-between text-[11px] text-[#5f6368] pt-1 px-1">
                      <span className="flex items-center gap-1.5">
                        <Icon name="place" className="text-[#EA4335] text-[16px]" />
                        <span>Enter Da Nang address and press <strong>Enter</strong> or click <strong>Locate</strong> to pin location.</span>
                      </span>
                      {currentDistance > 0 && (
                        <span className="font-bold text-[#1A73E8] bg-blue-50 px-2.5 py-0.5 rounded-full">
                          {currentDistance.toFixed(1)} km from atelier
                        </span>
                      )}
                    </div>
                  </div>

                  
                  <div className="rounded-2xl border-[1.5px] border-[#7A3E2D]/20 overflow-hidden bg-[#F3EDE9] shadow-inner">
                    
                    <div className="bg-[#1A73E8] text-white px-4 py-2.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <Icon name="explore" className="text-white text-[18px]" />
                        <span className="font-bold tracking-tight">Google Maps Live Target Locator (Da Nang)</span>
                      </div>
                      <span className="text-[11px] text-white font-mono font-bold bg-white/20 px-2.5 py-0.5 rounded-full">
                        {currentDistance.toFixed(1)} km Road Distance
                      </span>
                    </div>

                    
                    <div className="w-full h-64 sm:h-72 relative bg-stone-100">
                      <iframe
                        title="Google Maps Location"
                        width="100%"
                        height="100%"
                        style={{ border: 0 }}
                        loading="lazy"
                        allowFullScreen
                        referrerPolicy="no-referrer-when-downgrade"
                        src={
                          (() => {
                            const rawAddr = (selectedPlaceInfo?.fullAddress || streetAddress || "").trim();
                            if (rawAddr) {
                              const hasCity = rawAddr.toLowerCase().includes("da nang");
                              const hasCountry = rawAddr.toLowerCase().includes("vietnam");
                              const fullQ = `${rawAddr}${hasCity ? "" : ", Da Nang"}${hasCountry ? "" : ", Vietnam"}`;
                              return `https://maps.google.com/maps?q=${encodeURIComponent(fullQ)}&hl=en&t=&z=16&ie=UTF8&iwloc=&output=embed`;
                            }
                            if (selectedPlaceInfo?.lat && selectedPlaceInfo?.lng) {
                              return `https://maps.google.com/maps?q=${selectedPlaceInfo.lat},${selectedPlaceInfo.lng}&hl=en&t=&z=16&ie=UTF8&iwloc=&output=embed`;
                            }
                            return `https://maps.google.com/maps?q=${encodeURIComponent("439 Phan Chau Trinh, Hai Chau, Da Nang, Vietnam")}&hl=en&t=&z=16&ie=UTF8&iwloc=&output=embed`;
                          })()
                        }
                        className="w-full h-full object-cover"
                      />
                    </div>

                    
                    <div className="p-4 sm:p-5 bg-[#FFF8F4] space-y-4 border-t border-[#7A3E2D]/15">
                      
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white/95 backdrop-blur-sm p-4 rounded-xl border border-[#7A3E2D]/15 shadow-sm">
                        
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#1A73E8] text-white flex items-center justify-center shadow-md shrink-0">
                            <Icon name="storefront" className="text-[20px]" />
                          </div>
                          <div>
                            <span className="text-[10px] uppercase font-bold text-[#71594D] tracking-wider block">
                              Dispatch Origin (Point A)
                            </span>
                            <span className="font-bold text-xs text-[#280006] block">
                              439 Phan Chau Trinh, Hai Chau
                            </span>
                            <span className="text-[10px] text-[#2D6A4F] font-semibold">
                              ✓ Central Atelier Storefront
                            </span>
                          </div>
                        </div>

                        
                        <div className="flex flex-col items-center justify-center px-4 py-1.5 bg-[#FFF8F4] rounded-xl border border-[#7A3E2D]/15 self-stretch sm:self-auto">
                          <div className="flex items-center gap-2 text-[#1A73E8]">
                            <Icon name="local_shipping" className="text-[18px] animate-pulse" />
                            <span className="font-headline font-extrabold text-sm sm:text-base tabular-nums">
                              {currentDistance.toFixed(1)} km
                            </span>
                          </div>
                          <span className="text-[10px] text-[#71594D] font-medium">
                            Real Road Distance
                          </span>
                        </div>

                        
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center shadow-md shrink-0 ${
                              isOver10Km
                                ? "bg-[#EA4335] text-white"
                                : currentDistance <= 2.0
                                ? "bg-[#2D6A4F] text-white"
                                : "bg-[#EA4335] text-white"
                            }`}
                          >
                            <Icon
                              name={isOver10Km ? "fmd_bad" : "place"}
                              className="text-[20px]"
                            />
                          </div>
                          <div className="max-w-[200px]">
                            <span className="text-[10px] uppercase font-bold text-[#71594D] tracking-wider block">
                              Customer Delivery Target
                            </span>
                            <span className="font-bold text-xs text-[#280006] truncate block">
                              {streetAddress.split(",")[0] || streetAddress}
                            </span>
                            <span
                              className={`text-[10px] font-bold ${
                                isOver10Km
                                  ? "text-[#BA1A1A]"
                                  : isFreeShip500K || currentDistance <= 2.0
                                  ? "text-[#2D6A4F]"
                                  : "text-[#4C0816]"
                              }`}
                            >
                              {isOver10Km
                                ? "⛔ Exceeds 10 km limit"
                                : isFreeShip500K
                                ? "✓ Free Ship (Order ≥ 500K)"
                                : currentDistance <= 2.0
                                ? "✓ Complimentary (< 2 km)"
                                : `+${calculatedShippingFee.toLocaleString()} VND Ship`}
                            </span>
                          </div>
                        </div>
                      </div>

                      
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div className="p-3 rounded-xl bg-white/90 border border-[#7A3E2D]/15 space-y-0.5">
                          <span className="text-[10px] font-bold text-[#71594D] uppercase block">
                            Base Free Radius
                          </span>
                          <span className="font-bold text-[#2D6A4F] block">First 2.0 km: FREE</span>
                          <span className="text-[10px] text-[#544243] block">0 VND charge</span>
                        </div>

                        <div className="p-3 rounded-xl bg-white/90 border border-[#7A3E2D]/15 space-y-0.5">
                          <span className="text-[10px] font-bold text-[#71594D] uppercase block">
                            Order ≥ 500K Privilege
                          </span>
                          <span
                            className={`font-bold block ${
                              isFreeShip500K ? "text-[#2D6A4F]" : "text-[#4C0816]"
                            }`}
                          >
                            {isFreeShip500K
                              ? "✓ Free Ship Unlocked"
                              : isOver10Km
                              ? "Out of bounds"
                              : currentDistance <= 2.0
                              ? "Within free radius"
                              : `+${standardDistanceFee.toLocaleString("vi-VN")} ₫ Standard Delivery`}
                          </span>
                          <span className="text-[10px] text-[#544243] block">
                            {isFreeShip500K
                              ? standardDistanceFee > 0
                                ? `Saved ${standardDistanceFee.toLocaleString("vi-VN")} ₫ shipping`
                                : "100% Free Shipping"
                              : `Add ${freeShipRemaining.toLocaleString("vi-VN")} ₫ for Free Ship`}
                          </span>
                        </div>

                        <div className="p-3 rounded-xl bg-white/90 border border-[#7A3E2D]/15 space-y-0.5">
                          <span className="text-[10px] font-bold text-[#71594D] uppercase block">
                            Calculated Shipping Fee
                          </span>
                          <span
                            className={`font-headline font-bold text-sm block ${
                              isOver10Km
                                ? "text-[#BA1A1A]"
                                : isFreeShip500K || currentDistance <= 2.0
                                ? "text-[#2D6A4F]"
                                : "text-[#4C0816]"
                            }`}
                          >
                            {isOver10Km
                              ? "UNAVAILABLE"
                              : isFreeShip500K
                              ? "0 VND (FREE SHIP ≥ 500K)"
                              : currentDistance <= 2.0
                              ? "0 VND (FREE)"
                              : `${calculatedShippingFee.toLocaleString("vi-VN")} VND`}
                          </span>
                          <span className="text-[10px] text-[#544243] block">
                            {isFreeShip500K
                              ? "VIP Order Privilege"
                              : "Doorstep courier dispatch"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  
                  {isFreeShip500K && !isOver10Km && (
                    <div className="p-4 rounded-2xl bg-[#D8F3DC]/80 border-2 border-[#2D6A4F]/40 shadow-sm flex items-center justify-between gap-3 animate-in fade-in">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#2D6A4F] text-white flex items-center justify-center shrink-0">
                          <Icon name="local_shipping" className="text-[22px]" />
                        </div>
                        <div>
                          <h4 className="font-headline font-bold text-xs sm:text-sm text-[#2D6A4F]">
                            {locale === "vi"
                              ? "Miễn phí giao hàng (Đơn từ 500.000đ)"
                              : "Complimentary Free Shipping Privilege (Order ≥ 500,000 VND)"}
                          </h4>
                          <p className="text-[11px] text-[#544243]">
                            {locale === "vi"
                              ? `Đơn hàng từ 500.000đ trở lên được giao tận nơi miễn phí${standardDistanceFee > 0 ? ` (Tiết kiệm ${standardDistanceFee.toLocaleString("vi-VN")} ₫)` : ""}.`
                              : `Orders valued at 500,000 VND or above receive 100% complimentary doorstep courier delivery${standardDistanceFee > 0 ? ` (Save ${standardDistanceFee.toLocaleString("vi-VN")} ₫)` : ""}.`}
                          </p>
                        </div>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-[#2D6A4F] text-white text-[10px] font-bold shrink-0 hidden sm:inline">
                        {locale === "vi" ? "MIỄN PHÍ GIAO" : "FREE SHIP UNLOCKED"}
                      </span>
                    </div>
                  )}

                  
                  {isSnackUnder100kDeliveryBlocked && (
                    <div className="p-5 rounded-2xl bg-[#FFF3E0] border-2 border-[#E65100] shadow-md space-y-3 animate-in fade-in zoom-in-95">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#E65100] text-white flex items-center justify-center shrink-0">
                          <Icon name="info" className="text-[22px]" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-headline font-bold text-sm sm:text-base text-[#BF360C]">
                            {locale === "vi"
                              ? "Đơn bánh nhỏ giao tận nơi tối thiểu 100.000đ"
                              : "Artisan Snacks Minimum Delivery Order: 100,000 VND"}
                          </h4>
                          <p className="text-xs text-[#544243] leading-relaxed">
                            {locale === "vi" ? (
                              <>
                                <strong>Chính sách giao hàng:</strong> Bánh nhỏ làm tươi cần đơn tối thiểu <strong>100.000đ</strong> để giao tận nơi.
                                Hiện tại trong giỏ: <strong>{snackStatus.snackTotal.toLocaleString("vi-VN")} ₫</strong> (chọn thêm <strong>{snackStatus.remainingToMin.toLocaleString("vi-VN")} ₫</strong> để đủ điều kiện giao).
                              </>
                            ) : (
                              <>
                                <strong>Delivery Policy:</strong> Artisan baked snacks require a minimum order value of <strong>100,000 VND</strong> for doorstep delivery.
                                Current snack items in cart: <strong>{snackStatus.snackTotal.toLocaleString("vi-VN")} ₫</strong> (add <strong>{snackStatus.remainingToMin.toLocaleString("vi-VN")} ₫</strong> to qualify for delivery).
                              </>
                            )}
                          </p>
                          <p className="text-xs text-[#280006] font-semibold pt-1">
                            {locale === "vi" ? (
                              <>
                                Bạn có thể chọn thêm món hoặc chọn <strong>Nhận tại tiệm</strong> tại 439 Phan Châu Trinh (miễn phí, không yêu cầu tối thiểu).
                              </>
                            ) : (
                              <>
                                Please add more treats to your cart or switch to <strong>Self Pickup</strong> to collect directly at 439 Phan Chau Trinh (100% free, no minimum order required).
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="pt-1 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => handleFulfillmentChange("pickup")}
                          className="px-5 py-2.5 rounded-full bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006] transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                        >
                          <Icon name="storefront" className="text-[16px]" />
                          <span>
                            {locale === "vi"
                              ? "Đổi sang nhận tại tiệm (Miễn phí • 0đ)"
                              : "Switch to Self Pickup (Free • 0 VND • No Minimum)"}
                          </span>
                        </button>

                        <Link
                          href="/menu?category=snacks"
                          className="px-5 py-2.5 rounded-full bg-white border border-[#E65100] text-[#BF360C] text-xs font-bold hover:bg-[#FFF3E0] transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <Icon name="add" className="text-[16px]" />
                          <span>{locale === "vi" ? "Chọn thêm bánh nhỏ" : "Browse More Artisan Snacks"}</span>
                        </Link>
                      </div>
                    </div>
                  )}

                  
                  {isOver10Km && (
                    <div className="p-5 rounded-2xl bg-[#ffdad6]/80 border-2 border-[#ba1a1a] shadow-md space-y-3 animate-in fade-in zoom-in-95">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#ba1a1a] text-white flex items-center justify-center shrink-0">
                          <Icon name="warning" className="text-[22px]" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-headline font-bold text-sm sm:text-base text-[#93000a]">
                            {locale === "vi"
                              ? `Khoảng cách giao vượt quá giới hạn 10 km (${currentDistance.toFixed(1)} km)`
                              : `Delivery Distance Exceeds Maximum 10 km Limit (${currentDistance.toFixed(1)} km)`}
                          </h4>
                          <p className="text-xs text-[#544243] leading-relaxed">
                            {locale === "vi" ? (
                              <>
                                <strong>Lý do:</strong> Giao đường xa dễ làm ảnh hưởng đến lớp kem và hình dáng bánh tươi, nên tiệm chỉ nhận giao trong bán kính tối đa 10 km.
                              </>
                            ) : (
                              <>
                                <strong>Reason:</strong> Long-distance courier transit cannot guarantee the
                                structural integrity, delicate cream layering, and fresh presentation of our
                                handcrafted artisanal cakes (delivery radius strictly capped at 10 km).
                              </>
                            )}
                          </p>
                          <p className="text-xs text-[#280006] font-semibold pt-1">
                            {locale === "vi" ? (
                              <>
                                Vui lòng chọn <strong>Nhận tại tiệm</strong> tại 439 Phan Châu Trinh hoặc chọn địa chỉ khác trong bán kính 10 km.
                              </>
                            ) : (
                              <>
                                Please select <strong>Self Pickup</strong> at 439 Phan Chau Trinh, or provide a delivery address within our 10 km atelier service radius.
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="pt-1 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => handleFulfillmentChange("pickup")}
                          className="px-5 py-2.5 rounded-full bg-[#4C0816] text-white text-xs font-bold hover:bg-[#280006] transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                        >
                          <Icon name="storefront" className="text-[16px]" />
                          <span>
                            {locale === "vi"
                              ? "Đổi sang nhận tại tiệm (Miễn phí)"
                              : "Switch to Self Pickup (Free • 0 VND)"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const resetPlace: PlaceSuggestion = {
                              id: "dn-tranphu",
                              iconType: "place",
                              mainText: "123 Tran Phu",
                              secondaryText: "Hai Chau 1, Hai Chau, Da Nang",
                              fullAddress: "123 Tran Phu, Hai Chau 1, Hai Chau, Da Nang",
                              lat: 16.0684,
                              lng: 108.2235,
                              distanceKm: 1.5,
                              trafficCondition: "NORMAL",
                              trafficStatusText: "Smooth traffic flow",
                              trafficSubtext: "Estimated 6-8 mins transit from 439 Phan Chau Trinh",
                            };
                            handleSelectLocation(resetPlace);
                          }}
                          className="px-5 py-2.5 rounded-full bg-white border border-[#ba1a1a] text-[#ba1a1a] text-xs font-bold hover:bg-[#ffdad6]/40 transition-all cursor-pointer"
                        >
                          {locale === "vi" ? "Chọn lại trung tâm Đà Nẵng (≤ 2 km)" : "Reset to Central Da Nang (≤ 2 km)"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                
                <div className="p-5 rounded-2xl bg-[#FFF8F4] border-2 border-[#4C0816]/30 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#fddccc] text-[#4C0816] flex items-center justify-center shrink-0">
                      <Icon name="storefront" className="text-[22px]" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-headline font-bold text-sm sm:text-base text-[#4C0816]">
                        {locale === "vi"
                          ? "Nhận bánh trực tiếp tại tiệm CustomCakeAI"
                          : "Self Pickup at CustomCakeAI Central Atelier"}
                      </h4>
                      <p className="text-xs text-[#544243] leading-relaxed">
                        {locale === "vi" ? "Địa chỉ:" : "Address:"}{" "}
                        <strong>439 Phan Chau Trinh, Binh Thuan, Hai Chau, Da Nang</strong>
                      </p>
                      <p className="text-xs text-[#544243]">
                        {locale === "vi" ? "Phí nhận tại tiệm:" : "Pickup Fee:"}{" "}
                        <strong className="text-[#2D6A4F]">
                          {locale === "vi" ? "MIỄN PHÍ (0đ)" : "FREE (0 VND)"}
                        </strong>{" "}
                        &bull;{" "}
                        {locale === "vi" ? "Không giới hạn khoảng cách." : "No distance limit applies."}
                      </p>
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2D6A4F] bg-[#D8F3DC] px-3 py-1 rounded-full mt-2">
                        <Icon name="schedule" className="text-[14px]" />
                        <span>
                          {locale === "vi"
                            ? "Bánh sẽ được chuẩn bị và đóng hộp bảo quản trước giờ hẹn 30 phút"
                            : "Cake will be prepared and packaged in secure protective box 30 mins prior to pickup slot"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <DatePickerCalendar
                  selectedDate={deliveryDateIso}
                  onChange={(iso, formatted) => {
                    setDeliveryDateIso(iso);
                    setDeliveryDate(formatted);
                    setOrderSubmitError("");
                    const vnNow = getVnNowClock();
                    if (iso === vnNow.dateIso) {
                      const [curH, curM] = parseTimeSlotTo24h(timeSlot).split(":").map(Number);
                      if (curH * 60 + curM < vnNow.totalMinutes) {
                        const nextMins = findNextValidMinutesToday(vnNow.totalMinutes);
                        if (nextMins !== null) {
                          setTimeSlot(formatTimeToEnglish(minutesTo24h(nextMins)));
                        }
                      }
                    }
                  }}
                  label={t.checkout.deliveryDateLabel}
                  required
                  isPickup={!isDelivery}
                />

                <TimePicker
                  selectedTime={timeSlot}
                  onChange={(val) => {
                    setTimeSlot(val);
                    setOrderSubmitError("");
                  }}
                  selectedDateIso={deliveryDateIso}
                  label={t.checkout.deliverySlotLabel}
                  required
                />
              </div>

              {capacityGate && isBlockedByCapacity && (
                <div className="p-3 rounded-xl border text-xs flex items-center gap-2 bg-[#FFEBEE] border-[#FFCDD2] text-[#B71C1C]">
                  <Icon
                    name="block"
                    className="text-[18px] shrink-0 text-[#B71C1C]"
                  />
                  <span className="font-medium leading-snug">{capacityBlockMessage}</span>
                </div>
              )}

              
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
                  {locale === "vi" ? "Ghi chú thêm (Không bắt buộc)" : "Special Instructions / Notes (Optional)"}
                </label>
                <textarea
                  value={specialNotes}
                  onChange={(e) => setSpecialNotes(e.target.value)}
                  placeholder={
                    locale === "vi"
                      ? "Hướng dẫn gọi trước khi giao, mã cổng, hoặc lời nhắn bất ngờ..."
                      : "Gate codes, delivery recipient instructions, or surprise notes..."
                  }
                  rows={2}
                  className="w-full p-3 rounded-xl bg-white border border-[#7A3E2D]/30 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                />
              </div>
            </div>
          </div>

          
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border-[1.5px] border-[#7A3E2D]/20 shadow-md sticky top-24 space-y-5">
              
              <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15">
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#71594D] font-bold">
                    {locale === "vi" ? "Bước 2 / 2" : "Step 2 of 2"}
                  </span>
                  <h2 className="font-headline text-xl font-bold text-[#4C0816]">
                    2. {t.checkout.orderSummaryHeading}
                  </h2>
                </div>
                {createdOrderCode && (
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-1 rounded-full bg-[#fddccc] text-[#4C0816] text-xs font-bold">
                      ID: #{createdOrderCode.replace(/^#/, "")}
                    </span>
                  </div>
                )}
              </div>

              <div className="p-3 rounded-2xl bg-[#FFFBEB] border border-[#F59E0B]/40 shadow-xs flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <p className="text-xs font-bold text-[#92400E]">
                    {locale === "vi" ? "Chế độ thử nghiệm" : "Test Mode"}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isTest1dMode}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setIsTest1dMode(checked);
                      if (checked) setTestAmountChoice(2000);
                    }}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#4C0816]"></div>
                </label>
              </div>

              {isConsolidatedCart && (
                <div className="p-3 rounded-xl bg-[#FFFDE7] border border-[#FFE082] text-[#7A5200] text-xs font-semibold flex items-center gap-2">
                  <Icon name="local_shipping" className="text-[16px] shrink-0 text-[#7A5200]" />
                  <span>Consolidated fulfillment: 1 shared delivery trip for celebration cake &amp; chilled delicacies.</span>
                </div>
              )}

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {items.length > 0 ? (
                  items.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex gap-3.5 items-start"
                    >
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-[#F3EDE9] border border-[#7A3E2D]/15">
                        <Image
                          src={item.cakeImage}
                          alt={item.cakeName}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-headline font-bold text-xs sm:text-sm text-[#4C0816] truncate">
                            {item.cakeName}
                          </h4>
                          <span className="text-xs font-bold text-[#280006] tabular-nums shrink-0">
                            x {item.quantity}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1 text-[10px] text-[#71594D]">
                          {item.customization?.size && (
                            <span className="px-1.5 py-0.5 rounded bg-white border border-[#7A3E2D]/15 font-semibold">
                              {item.customization.size}cm
                            </span>
                          )}
                          {item.customization?.frostingColor && (
                            <span className="px-1.5 py-0.5 rounded bg-white border border-[#7A3E2D]/15">
                              {item.customization.frostingColor}
                            </span>
                          )}
                        </div>
                        {item.customization?.letteringText && (
                          <p className="text-[10px] text-[#544243] italic truncate">
                            &ldquo;{item.customization.letteringText}&rdquo;
                          </p>
                        )}
                        <span className="font-bold text-xs text-[#4C0816] tabular-nums block">
                          {(item.price * item.quantity).toLocaleString("vi-VN")} ₫
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-3.5 rounded-2xl bg-[#FFF8F4] border-2 border-dashed border-[#C9A45C]/50 flex gap-3.5 items-start relative">
                    <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-[#FFF3E0] text-[#BF360C] text-[9px] font-bold uppercase tracking-wider">
                      Sample Preview
                    </span>
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-[#F3EDE9]">
                      <Image
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuBqNnnr-qVHW7TC6XLommUE7lmQK2FSTIZv8jrO5n20pzGqm1jqzmNeE4feYN8NSuxYIkVDadFaJ5afnpM7hsw2z4DGYz7zyNrT73TmqDaftgQ8dXXuLdHERHzT7qt8MXvIc00nXbi76U6505_NsvfKla2zhjkspOOR5NrbGikl9vBcQEMRdZrR2uKc2GYu_BtnpLfzasIpyib96ULXMHxHX_HLZvxUXaEXVy3Sfzi5iidLyNZNrro"
                        alt="Belgian Chocolate Truffle Cake"
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <h4 className="font-headline font-bold text-xs sm:text-sm text-[#4C0816] truncate">
                        Belgian Chocolate Truffle Cake
                      </h4>
                      <p className="text-[11px] text-[#71594D]">Size 20cm (8–10 pax) • Rich Ganache</p>
                      <span className="font-bold text-xs text-[#4C0816] tabular-nums block">
                        320,000 ₫
                      </span>
                    </div>
                  </div>
                )}
              </div>

              
              {/* Voucher Code Input & Applied Badge */}
              {!isTest1dMode && (
                <div className="space-y-2">
                  {appliedVoucher ? (
                    <div className="p-3 rounded-2xl bg-[#D8F3DC] border border-[#2D6A4F]/30 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <Icon name="confirmation_number" className="text-[#2D6A4F] text-[18px] shrink-0" />
                        <div className="min-w-0">
                          <span className="font-bold text-[#2D6A4F] block truncate">
                            {locale === "vi"
                              ? `Đã áp dụng mã '${appliedVoucher.code}'`
                              : `Voucher '${appliedVoucher.code}' Applied`}
                          </span>
                          <span className="text-[11px] font-bold text-[#2D6A4F] tabular-nums">
                            -{discountAmount.toLocaleString("vi-VN")} ₫
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          removeVoucher();
                          setCheckoutVoucherFeedback(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white text-[#B71C1C] text-[11px] font-bold border border-[#2D6A4F]/20 cursor-pointer shrink-0"
                      >
                        {locale === "vi" ? "Gỡ" : "Remove"}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-[#4C0816] flex items-center gap-1">
                          <Icon name="confirmation_number" className="text-[15px] text-[#C9A45C]" />
                          <span>{locale === "vi" ? "Mã giảm giá" : "Voucher Code"}</span>
                        </span>
                        <span className="text-[#71594D]">
                          {locale === "vi" ? "Thử:" : "Try:"}{" "}
                          <strong className="text-[#4C0816]">ATELIER10</strong>
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={checkoutVoucherInput}
                          onChange={(e) => setCheckoutVoucherInput(e.target.value.toUpperCase())}
                          onKeyDown={async (e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              if (!checkoutVoucherInput.trim() || isApplyingVoucher) return;
                              setIsApplyingVoucher(true);
                              const res = await applyVoucherAsync(checkoutVoucherInput, rawCakeSubtotal > 0 ? rawCakeSubtotal : cakeSubtotal);
                              setIsApplyingVoucher(false);
                              setCheckoutVoucherFeedback({ type: res.success ? "success" : "error", message: res.message });
                              if (res.success) setCheckoutVoucherInput("");
                            }
                          }}
                          placeholder={t.cart.voucherPlaceholder}
                          className="flex-1 px-3 py-2 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/30 text-xs font-mono font-bold text-[#280006] placeholder:font-sans placeholder:font-normal placeholder:text-[#71594D]/70 focus:outline-none focus:border-[#4C0816]"
                        />
                        <button
                          type="button"
                          disabled={isApplyingVoucher || !checkoutVoucherInput.trim()}
                          onClick={async () => {
                            if (!checkoutVoucherInput.trim() || isApplyingVoucher) return;
                            setIsApplyingVoucher(true);
                            const res = await applyVoucherAsync(checkoutVoucherInput, rawCakeSubtotal > 0 ? rawCakeSubtotal : cakeSubtotal);
                            setIsApplyingVoucher(false);
                            setCheckoutVoucherFeedback({ type: res.success ? "success" : "error", message: res.message });
                            if (res.success) setCheckoutVoucherInput("");
                          }}
                          className="px-4 py-2 rounded-xl bg-[#4C0816] hover:bg-[#280006] disabled:opacity-50 text-[#FFDEA4] text-xs font-bold transition-colors cursor-pointer shrink-0"
                        >
                          {isApplyingVoucher
                            ? locale === "vi" ? "Đang kiểm..." : "Checking..."
                            : t.cart.applyVoucherBtn}
                        </button>
                      </div>
                    </div>
                  )}
                  {checkoutVoucherFeedback && (
                    <p
                      className={`text-[11px] font-semibold px-1 ${
                        checkoutVoucherFeedback.type === "success" ? "text-[#2D6A4F]" : "text-[#B71C1C]"
                      }`}
                    >
                      {checkoutVoucherFeedback.message}
                    </p>
                  )}
                </div>
              )}

              
              <div className="space-y-2 py-3 text-xs text-[#1D1B19] border-t border-b border-[#7A3E2D]/15">
                <div className="flex justify-between text-[#71594D]">
                  <span>{t.cart.subtotalLabel}</span>
                  <span className="font-bold text-[#1D1B19] tabular-nums">
                    {cakeSubtotal.toLocaleString("vi-VN")} ₫
                  </span>
                </div>

                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#2D6A4F]">
                    <span>
                      {t.cart.discountLabel} ({appliedVoucher?.code})
                    </span>
                    <span className="font-bold tabular-nums">
                      -{discountAmount.toLocaleString("vi-VN")} ₫
                    </span>
                  </div>
                )}

                
                <div className="flex justify-between text-[#2D6A4F]">
                  <span className="font-semibold flex items-center gap-1">
                    <Icon name="receipt_long" className="text-[14px]" />
                    <span>{locale === "vi" ? "Thuế GTGT 10% (Đã gồm)" : "10% Confectionery VAT (Included)"}</span>
                  </span>
                  <span className="font-bold tabular-nums">
                    {locale === "vi"
                      ? `(Đã gồm: ${taxAmount.toLocaleString("vi-VN")} ₫)`
                      : `(Included: ${taxAmount.toLocaleString("vi-VN")} VND)`}
                  </span>
                </div>

                
                <div className="flex justify-between text-[#71594D]">
                  <span className="flex items-center gap-1">
                    <span>
                      {fulfillmentType === "delivery"
                        ? locale === "vi"
                          ? `Giao tận nơi (${currentDistance.toFixed(1)} km)`
                          : `Doorstep Courier Delivery (${currentDistance.toFixed(1)} km)`
                        : locale === "vi"
                        ? "Nhận tại tiệm (439 Phan Châu Trinh)"
                        : "Self Pickup at 439 Phan Chau Trinh"}
                    </span>
                  </span>
                  <span className="font-bold text-[#1D1B19] tabular-nums">
                    {fulfillmentType === "pickup" ? (
                      <span className="text-[#2D6A4F]">
                        {locale === "vi" ? "MIỄN PHÍ (Tại tiệm)" : "FREE (Pickup)"}
                      </span>
                    ) : isOver10Km ? (
                      <span className="text-[#BA1A1A] font-bold">
                        {locale === "vi" ? "QUÁ 10KM" : "EXCEEDS 10KM"}
                      </span>
                    ) : isFreeShip500K ? (
                      <span className="text-[#2D6A4F] font-bold">
                        {locale === "vi" ? "MIỄN PHÍ (Đơn ≥ 500k)" : "FREE (Order ≥ 500k)"}
                      </span>
                    ) : calculatedShippingFee === 0 || currentDistance <= 2.0 ? (
                      <span className="text-[#2D6A4F]">
                        {locale === "vi" ? "MIỄN PHÍ (≤ 2 km)" : "FREE (≤ 2 km)"}
                      </span>
                    ) : (
                      `+${calculatedShippingFee.toLocaleString("vi-VN")} ₫`
                    )}
                  </span>
                </div>

                
                <div className="flex justify-between items-start text-xs pt-1.5 border-t border-[#7A3E2D]/10">
                  <span className="text-[#71594D] flex items-center gap-1">
                    <Icon name="event" className="text-[14px]" />
                    <span>{locale === "vi" ? "Lịch nhận bánh:" : "Delivery Schedule:"}</span>
                  </span>
                  <span className="font-bold text-[#280006] text-right">
                    <div>{deliveryDate}</div>
                    <div className="text-[11px] text-[#4C0816] font-semibold">{timeSlot}</div>
                  </span>
                </div>
              </div>

              
              <div
                className={`p-4 rounded-2xl text-white shadow-md flex items-center justify-between transition-colors ${
                  isOver10Km
                    ? "bg-[#BA1A1A]"
                    : isSnackUnder100kDeliveryBlocked
                    ? "bg-[#E65100]"
                    : "bg-[#4C0816]"
                }`}
              >
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#ffdadb] font-bold block">
                    {isOver10Km
                      ? locale === "vi"
                        ? "Không thể giao"
                        : "Delivery Blocked"
                      : isSnackUnder100kDeliveryBlocked
                      ? locale === "vi"
                        ? "Chưa đủ tối thiểu 100K"
                        : "Under 100K Minimum"
                      : t.cart.totalLabel}
                  </span>
                  <span className="text-[11px] text-white/80">
                    {isOver10Km
                      ? locale === "vi"
                        ? "Khoảng cách vượt quá giới hạn 10 km"
                        : "Distance exceeds 10 km limit"
                      : isSnackUnder100kDeliveryBlocked
                      ? locale === "vi"
                        ? "Bánh nhỏ giao tận nơi cần đơn ≥ 100.000đ"
                        : "Artisan Snacks delivery requires ≥ 100,000 ₫"
                      : locale === "vi"
                      ? "Đã bao gồm 10% VAT"
                      : "Includes 10% VAT & transparent ledger"}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-headline text-2xl font-extrabold text-white tabular-nums">
                    {isOver10Km
                      ? "N/A"
                      : isSnackUnder100kDeliveryBlocked
                      ? locale === "vi"
                        ? "TẠM KHÓA"
                        : "BLOCKED"
                      : totalAmount.toLocaleString("vi-VN")}
                  </span>
                  {!isOver10Km && !isSnackUnder100kDeliveryBlocked && (
                    <span className="text-xs font-bold text-[#ffdadb] ml-1">VND</span>
                  )}
                </div>
              </div>

              
              <div className="space-y-3">
                <span className="text-xs font-bold text-[#4C0816] uppercase tracking-wider block">
                  {t.checkout.paymentHeading}
                </span>

                
                <button
                  type="button"
                  onClick={() => setPaymentMethod("VIETQR")}
                  className={`w-full p-4 rounded-2xl text-left transition-all cursor-pointer ${
                    paymentMethod === "VIETQR"
                      ? "border-2 border-[#4C0816] bg-[#FFF8F4] shadow-sm"
                      : "border border-[#7A3E2D]/25 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-[#4C0816] flex items-center justify-center">
                        <span className="w-2 h-2 rounded-full bg-white" />
                      </div>
                      <span className="font-bold text-xs sm:text-sm text-[#4C0816] flex items-center gap-1.5">
                        <Icon name="qr_code_2" className="text-[18px]" />
                        <span>{t.checkout.vietqrOption}</span>
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F] text-[10px] font-bold">
                      {locale === "vi" ? "Tự động tức thì" : "Instant Automated"}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#544243] pl-7">
                    {locale === "vi"
                      ? "Miễn phí giao dịch. Tự động xác nhận đơn hàng ngay sau khi chuyển khoản."
                      : "Zero transaction fee. Instant payment verification via SePay automated webhook."}
                  </p>
                  <div className="pl-7 flex items-center gap-1.5 flex-wrap pt-2">
                    <span className="px-2 py-0.5 rounded bg-[#F3EDE9] text-[10px] font-semibold text-[#71594D]">
                      Vietcombank
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#F3EDE9] text-[10px] font-semibold text-[#71594D]">
                      MB Bank
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#F3EDE9] text-[10px] font-semibold text-[#71594D]">
                      Techcombank
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#F3EDE9] text-[10px] font-semibold text-[#71594D]">
                      MoMo
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#F3EDE9] text-[10px] font-semibold text-[#71594D]">
                      Napas 247
                    </span>
                  </div>
                </button>

                
                <button
                  type="button"
                  onClick={() => setPaymentMethod("COD")}
                  className={`w-full p-3.5 rounded-2xl text-left transition-all cursor-pointer ${
                    paymentMethod === "COD"
                      ? "border-2 border-[#4C0816] bg-[#FFF8F4]"
                      : "border border-[#7A3E2D]/25 bg-white hover:border-[#7A3E2D]/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center ${
                          paymentMethod === "COD" ? "bg-[#4C0816]" : "bg-[#EDCDBE]"
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            paymentMethod === "COD" ? "bg-white" : "bg-transparent"
                          }`}
                        />
                      </div>
                      <span className="font-bold text-xs sm:text-sm text-[#1D1B19] flex items-center gap-1.5">
                        <Icon name="payments" className="text-[18px]" />
                        <span>{t.checkout.codOption}</span>
                      </span>
                    </div>
                  </div>
                </button>
              </div>

              
              {isOver10Km ? (
                <button
                  type="button"
                  onClick={() => handleFulfillmentChange("pickup")}
                  className="w-full h-13 py-3.5 px-6 rounded-full bg-[#BA1A1A] hover:bg-[#93000a] text-white font-headline text-xs sm:text-sm font-bold shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Icon name="storefront" className="text-[18px]" />
                  <span>
                    {locale === "vi"
                      ? "Quá 10 km — Đổi sang nhận tại tiệm"
                      : "Delivery Exceeds 10 km — Switch to Self Pickup"}
                  </span>
                </button>
              ) : isSnackUnder100kDeliveryBlocked ? (
                <button
                  type="button"
                  onClick={() => handleFulfillmentChange("pickup")}
                  className="w-full h-13 py-3.5 px-6 rounded-full bg-[#E65100] hover:bg-[#BF360C] text-white font-headline text-xs sm:text-sm font-bold shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Icon name="storefront" className="text-[18px]" />
                  <span>
                    {locale === "vi"
                      ? "Bánh nhỏ dưới 100K — Đổi sang nhận tại tiệm (Miễn phí)"
                      : "Snacks Under 100K Minimum — Switch to Self Pickup (Free)"}
                  </span>
                </button>
              ) : (
                <>
                  {isBlockedByCapacity && (
                    <div className="p-3.5 mb-3 bg-[#FFEBEE] border border-[#FFCDD2] rounded-2xl text-xs text-[#B71C1C] flex items-center gap-2 animate-in fade-in">
                      <Icon name="block" className="text-[18px] shrink-0 text-[#D32F2F]" />
                      <span className="font-semibold leading-relaxed">
                        {capacityBlockMessage}
                      </span>
                    </div>
                  )}
                  {orderSubmitError && (
                    <div className="p-3.5 mb-3 bg-[#FFEBEE] border border-[#FFCDD2] rounded-2xl text-xs text-[#B71C1C] flex items-center gap-2 animate-in fade-in">
                      <Icon name="error_outline" className="text-[18px] shrink-0 text-[#D32F2F]" />
                      <span className="font-medium leading-relaxed">{orderSubmitError}</span>
                    </div>
                  )}
                  <button
                  type="button"
                  disabled={isSubmittingOrder || isBlockedByCapacity}
                  onClick={handleConfirmOrder}
                  className="w-full h-13 py-3.5 px-6 rounded-full bg-[#4C0816] hover:bg-[#280006] disabled:opacity-50 disabled:cursor-not-allowed text-white font-headline text-sm sm:text-base font-bold shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5"
                >
                  {isSubmittingOrder ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      <span>
                        {locale === "vi" ? "Đang tạo đơn & mã VietQR..." : "Creating Order & VietQR..."}
                      </span>
                    </>
                  ) : isBlockedByCapacity ? (
                    <>
                      <Icon name="block" className="text-[18px]" />
                      <span>
                        {capacityGate?.emergency_pause
                          ? locale === "vi"
                            ? "Tạm ngưng nhận đơn trực tuyến"
                            : "Online Intake Temporarily Paused"
                          : locale === "vi"
                          ? "Đã đầy lịch trong ngày — Chọn ngày khác"
                          : "Daily Capacity Full — Choose Another Date"}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>
                        {t.checkout.placeOrderBtn} ({totalAmount.toLocaleString("vi-VN")} VND)
                      </span>
                      <Icon name="arrow_forward" className="text-[20px]" />
                    </>
                  )}
                  </button>
                </>
              )}

              
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

