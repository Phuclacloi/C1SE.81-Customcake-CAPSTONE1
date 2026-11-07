"use client";

import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface InteractiveOSRMMapProps {
  originLat?: number;
  originLng?: number;
  originAddress?: string;
  selectedLat: number;
  selectedLng: number;
  selectedAddress: string;
  onLocationChange: (lat: number, lng: number, address: string) => void;
  distanceKm?: number;
  isDeliverable?: boolean;
}

interface GeocodingItem {
  display_name: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  est_km?: number | null;
}

// Danh mục địa điểm, chung cư, căn hộ nổi tiếng Đà Nẵng fallback offline tức thời (0ms)
const DA_NANG_FALLBACK_LANDMARKS: GeocodingItem[] = [
  // Chung cư & Căn hộ
  { name: "Căn hộ Sun Home (Chung cư Sun Home)", address: "Đường Vân Đồn, Nại Hiên Đông, Sơn Trà, Đà Nẵng", lat: 16.0884, lng: 108.2307, est_km: 5.1, display_name: "Căn hộ Sun Home — Đường Vân Đồn, Sơn Trà" },
  { name: "Chung cư F.Home Đà Nẵng", address: "16 Lý Thường Kiệt, Thạch Thang, Hải Châu, Đà Nẵng", lat: 16.0772, lng: 108.2195, est_km: 2.6, display_name: "Chung cư F.Home — 16 Lý Thường Kiệt, Hải Châu" },
  { name: "Chung cư HAGL Lakeview (Hoàng Anh Gia Lai)", address: "72 Hàm Nghi, Thạc Gián, Thanh Khê, Đà Nẵng", lat: 16.0628, lng: 108.2095, est_km: 1.6, display_name: "Chung cư Hoàng Anh Gia Lai — 72 Hàm Nghi" },
  { name: "Chung cư Azura Đà Nẵng", address: "339 Trần Hưng Đạo, An Hải Bắc, Sơn Trà, Đà Nẵng", lat: 16.0719, lng: 108.2306, est_km: 2.7, display_name: "Chung cư Azura — 339 Trần Hưng Đạo, Sơn Trà" },
  { name: "Chung cư Monarchy Đà Nẵng", address: "Đường Trần Hưng Đạo, An Hải Tây, Sơn Trà, Đà Nẵng", lat: 16.0560, lng: 108.2325, est_km: 1.8, display_name: "Chung cư Monarchy — Trần Hưng Đạo, Sơn Trà" },
  { name: "Chung cư Hiyori Garden Tower", address: "Đường Võ Văn Kiệt, An Hải Đông, Sơn Trà, Đà Nẵng", lat: 16.0617, lng: 108.2345, est_km: 2.1, display_name: "Chung cư Hiyori — Võ Văn Kiệt, Sơn Trà" },
  { name: "The Filmore Đà Nẵng", address: "Đường Bạch Đằng, Bình Thuận, Hải Châu, Đà Nẵng", lat: 16.0545, lng: 108.2230, est_km: 0.8, display_name: "The Filmore — Bạch Đằng, Hải Châu" },
  { name: "Blooming Tower Đà Nẵng", address: "Đường Xuân Diệu, Thuận Phước, Hải Châu, Đà Nẵng", lat: 16.0906, lng: 108.2169, est_km: 4.2, display_name: "Blooming Tower — Xuân Diệu, Hải Châu" },
  { name: "Harmony Tower Đà Nẵng", address: "Đường Phạm Văn Đồng, An Hải Bắc, Sơn Trà, Đà Nẵng", lat: 16.0705, lng: 108.2386, est_km: 3.2, display_name: "Harmony Tower — Phạm Văn Đồng, Sơn Trà" },
  { name: "Chung cư Mường Thanh Đà Nẵng", address: "Đường Võ Nguyên Giáp, Bắc Mỹ An, Ngũ Hành Sơn, Đà Nẵng", lat: 16.0542, lng: 108.2471, est_km: 3.8, display_name: "Chung cư Mường Thanh — Võ Nguyên Giáp" },
  { name: "Chung cư Blue House", address: "Đường Vân Đồn, Nại Hiên Đông, Sơn Trà, Đà Nẵng", lat: 16.0912, lng: 108.2340, est_km: 5.4, display_name: "Chung cư Blue House — Vân Đồn, Sơn Trà" },
  { name: "Chung cư Nest Home", address: "Đường Chu Huy Mân, Nại Hiên Đông, Sơn Trà, Đà Nẵng", lat: 16.0935, lng: 108.2380, est_km: 5.7, display_name: "Chung cư Nest Home — Chu Huy Mân, Sơn Trà" },
  { name: "Chung cư An Trung 2", address: "Đường Ngô Quyền, An Hải Tây, Sơn Trà, Đà Nẵng", lat: 16.0590, lng: 108.2350, est_km: 2.2, display_name: "Chung cư An Trung 2 — Ngô Quyền, Sơn Trà" },
  { name: "Chung cư Phong Bắc", address: "Đường Nguyễn Tri Phương kéo dài, Hòa Thọ Đông, Cẩm Lệ, Đà Nẵng", lat: 16.0245, lng: 108.2050, est_km: 4.1, display_name: "Chung cư Phong Bắc — Cẩm Lệ" },
  { name: "Chung cư Phước Lý", address: "Đường Lê Hiến Mai, Hòa An, Cẩm Lệ, Đà Nẵng", lat: 16.0450, lng: 108.1680, est_km: 5.8, display_name: "Chung cư Phước Lý — Hòa An, Cẩm Lệ" },
  { name: "Khu đô thị FPT City Đà Nẵng", address: "Đường Trần Đại Nghĩa, Hòa Hải, Ngũ Hành Sơn, Đà Nẵng", lat: 15.9860, lng: 108.2580, est_km: 9.8, display_name: "Khu đô thị FPT City — Ngũ Hành Sơn" },

  // Bệnh viện & Y tế
  { name: "Bệnh viện Đà Nẵng (124 Hải Phòng)", address: "124 Hải Phòng, Thạch Thang, Hải Châu, Đà Nẵng", lat: 16.0730, lng: 108.2154, est_km: 2.5, display_name: "Bệnh viện Đà Nẵng (124 Hải Phòng, Hải Châu)" },
  { name: "Bệnh viện C Đà Nẵng", address: "122 Hải Phòng, Thạch Thang, Hải Châu, Đà Nẵng", lat: 16.0725, lng: 108.2148, est_km: 2.4, display_name: "Bệnh viện C Đà Nẵng — Hải Phòng" },
  { name: "Bệnh viện Hoàn Mỹ Đà Nẵng", address: "291 Nguyễn Văn Linh, Thạc Gián, Thanh Khê, Đà Nẵng", lat: 16.0598, lng: 108.2085, est_km: 1.7, display_name: "Bệnh viện Hoàn Mỹ — 291 Nguyễn Văn Linh" },
  { name: "Bệnh viện Phụ sản - Nhi Đà Nẵng", address: "402 Lê Văn Hiến, Khuê Mỹ, Ngũ Hành Sơn, Đà Nẵng", lat: 16.0275, lng: 108.2468, est_km: 5.8, display_name: "Bệnh viện Phụ sản - Nhi — 402 Lê Văn Hiến" },

  // Trường Đại học
  { name: "Đại học Bách Khoa Đà Nẵng", address: "54 Nguyễn Lương Bằng, Hòa Khánh Bắc, Liên Chiểu, Đà Nẵng", lat: 16.0748, lng: 108.1528, est_km: 10.6, display_name: "Đại học Bách Khoa Đà Nẵng — 54 Nguyễn Lương Bằng" },
  { name: "Đại học Kinh tế Đà Nẵng", address: "71 Ngũ Hành Sơn, Bắc Mỹ An, Ngũ Hành Sơn, Đà Nẵng", lat: 16.0487, lng: 108.2394, est_km: 3.6, display_name: "Đại học Kinh tế Đà Nẵng — 71 Ngũ Hành Sơn" },
  { name: "Đại học Sư phạm Đà Nẵng", address: "459 Tôn Đức Thắng, Hòa Khánh Nam, Liên Chiểu, Đà Nẵng", lat: 16.0594, lng: 108.1601, est_km: 8.9, display_name: "Đại học Sư phạm Đà Nẵng — 459 Tôn Đức Thắng" },
  { name: "Đại học Ngoại ngữ Đà Nẵng", address: "131 Lương Nhữ Hộc, Khuê Trung, Cẩm Lệ, Đà Nẵng", lat: 16.0392, lng: 108.2085, est_km: 2.8, display_name: "Đại học Ngoại ngữ — 131 Lương Nhữ Hộc" },
  { name: "Đại học Duy Tân (Nguyễn Văn Linh)", address: "254 Nguyễn Văn Linh, Thạc Gián, Thanh Khê, Đà Nẵng", lat: 16.0600, lng: 108.2120, est_km: 1.2, display_name: "Đại học Duy Tân — 254 Nguyễn Văn Linh" },

  // Trung tâm thương mại & Chợ lớn
  { name: "Vincom Plaza Ngô Quyền", address: "910A Ngô Quyền, An Hải Bắc, Sơn Trà, Đà Nẵng", lat: 16.0718, lng: 108.2323, est_km: 2.8, display_name: "Vincom Plaza — 910A Ngô Quyền, Sơn Trà" },
  { name: "Siêu thị GO! Đà Nẵng (Big C)", address: "255 Hùng Vương, Vĩnh Trung, Thanh Khê, Đà Nẵng", lat: 16.0665, lng: 108.2115, est_km: 1.7, display_name: "Siêu thị GO! Đà Nẵng (Big C cũ) — 255 Hùng Vương" },
  { name: "Lotte Mart Đà Nẵng", address: "06 Nại Nam, Hòa Cường Bắc, Hải Châu, Đà Nẵng", lat: 16.0345, lng: 108.2285, est_km: 2.6, display_name: "Lotte Mart Đà Nẵng — 06 Nại Nam, Hải Châu" },
  { name: "Chợ Cồn Đà Nẵng", address: "290 Hùng Vương, Vĩnh Trung, Hải Châu, Đà Nẵng", lat: 16.0682, lng: 108.2141, est_km: 1.5, display_name: "Chợ Cồn Đà Nẵng — 290 Hùng Vương, Hải Châu" },
  { name: "Chợ Hàn Đà Nẵng", address: "119 Trần Phú, Hải Châu 1, Hải Châu, Đà Nẵng", lat: 16.0683, lng: 108.2241, est_km: 1.8, display_name: "Chợ Hàn Đà Nẵng — 119 Trần Phú, Hải Châu" },

  // Cầu & Điểm tham quan
  { name: "Cầu Rồng Đà Nẵng", address: "Đường Nguyễn Văn Linh, Phước Ninh, Hải Châu, Đà Nẵng", lat: 16.0611, lng: 108.2208, est_km: 1.4, display_name: "Cầu Rồng Đà Nẵng — Nguyễn Văn Linh, Hải Châu" },
  { name: "Cầu Sông Hàn (Cầu Quay)", address: "Đường Lê Duẩn - Phạm Văn Đồng, Hải Châu, Đà Nẵng", lat: 16.0725, lng: 108.2275, est_km: 2.4, display_name: "Cầu Sông Hàn — Lê Duẩn, Hải Châu" },
  { name: "Cầu Trần Thị Lý", address: "Đường Trần Thị Lý, Hòa Cường Bắc, Hải Châu, Đà Nẵng", lat: 16.0505, lng: 108.2270, est_km: 1.5, display_name: "Cầu Trần Thị Lý — Hải Châu" },
  { name: "Bãi biển Mỹ Khê", address: "Đường Võ Nguyên Giáp, Phước Mỹ, Sơn Trà, Đà Nẵng", lat: 16.0605, lng: 108.2468, est_km: 4.2, display_name: "Bãi biển Mỹ Khê — Võ Nguyên Giáp, Sơn Trà" },
  { name: "Sân bay Quốc tế Đà Nẵng", address: "Đường Duy Tân, Hòa Thuận Tây, Hải Châu, Đà Nẵng", lat: 16.0538, lng: 108.1994, est_km: 2.2, display_name: "Sân bay Quốc tế Đà Nẵng — Duy Tân, Hải Châu" },
  { name: "Bến xe Trung tâm Đà Nẵng", address: "Đường Nam Trân, Hòa Minh, Liên Chiểu, Đà Nẵng", lat: 16.0616, lng: 108.1718, est_km: 7.2, display_name: "Bến xe Trung tâm Đà Nẵng — Nam Trân, Liên Chiểu" },
];

function normalizeText(text: string): string {
  if (!text) return "";
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function matchLocation(query: string, name: string, address: string): boolean {
  const qClean = normalizeText(query);
  const qNoSpace = qClean.replace(/\s+/g, "");
  const nClean = normalizeText(name);
  const nNoSpace = nClean.replace(/\s+/g, "");
  const aClean = normalizeText(address);
  const aNoSpace = aClean.replace(/\s+/g, "");

  if (nClean.includes(qClean) || aClean.includes(qClean)) return true;
  if (nNoSpace.includes(qNoSpace) || aNoSpace.includes(qNoSpace)) return true;

  const tokens = qClean.split(/\s+/).filter((t) => t.length >= 2 && !["chung", "cu", "can", "ho", "khach", "san"].includes(t));
  if (tokens.length > 0 && tokens.every((t) => nClean.includes(t) || aClean.includes(t) || nNoSpace.includes(t))) {
    return true;
  }
  return false;
}

export default function InteractiveOSRMMap({
  originLat = 16.0544,
  originLng = 108.2172,
  originAddress = "439 Phan Châu Trinh, Hải Châu, Đà Nẵng",
  selectedLat,
  selectedLng,
  selectedAddress,
  onLocationChange,
  distanceKm = 0.71,
  isDeliverable = true,
}: InteractiveOSRMMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const originMarkerRef = useRef<L.Marker | null>(null);
  const destMarkerRef = useRef<L.Marker | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);

  const [routePoints, setRoutePoints] = useState<[number, number][]>([]);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);

  // State cho Thanh Tìm Kiếm Địa Chỉ
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GeocodingItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Fetch real road geometry from OSRM
  useEffect(() => {
    let isCancelled = false;
    if (!selectedLat || !selectedLng) return;

    const fetchOSRMRoute = async () => {
      setIsLoadingRoute(true);
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${originLng},${originLat};${selectedLng},${selectedLat}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          if (data.routes && data.routes[0] && !isCancelled) {
            const points: [number, number][] = data.routes[0].geometry.coordinates.map(
              (c: [number, number]) => [c[1], c[0]]
            );
            setRoutePoints(points);
            setIsLoadingRoute(false);
            return;
          }
        }
      } catch (err) {
        console.warn("OSRM route fetch fallback:", err);
      }
      if (!isCancelled) {
        setRoutePoints([
          [originLat, originLng],
          [selectedLat, selectedLng],
        ]);
        setIsLoadingRoute(false);
      }
    };

    fetchOSRMRoute();
    return () => {
      isCancelled = true;
    };
  }, [originLat, originLng, selectedLat, selectedLng]);

  // 2. Initialize Leaflet Map (Không còn vòng tròn chim bay nào!)
  useEffect(() => {
    if (!mapContainerRef.current) return;

    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    });

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [16.0544, 108.2172],
        zoom: 13,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18,
      }).addTo(map);

      // Origin Marker (Xưởng CustomCakeAI)
      const originIcon = L.divIcon({
        className: "custom-origin-marker",
        html: `
          <div style="background-color: #4C0816; color: white; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px; box-shadow: 0 4px 10px rgba(0,0,0,0.3); border: 2.5px solid white;">
            🎂
          </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });

      const originMarker = L.marker([originLat, originLng], { icon: originIcon }).addTo(map);
      originMarker.bindPopup(`<b>Xưởng bánh CustomCakeAI</b><br/>${originAddress}`).openPopup();
      originMarkerRef.current = originMarker;

      // Click event on map to select ANY destination realtime
      map.on("click", (e: L.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        const approximateAddress = `Tọa độ: ${lat.toFixed(4)}, ${lng.toFixed(4)} (Đà Nẵng / Quảng Nam)`;
        onLocationChange(Number(lat.toFixed(6)), Number(lng.toFixed(6)), approximateAddress);
        setShowDropdown(false);
      });

      mapInstanceRef.current = map;
      setTimeout(() => {
        map.invalidateSize();
      }, 250);
    }

    return () => {
      // Map cleanup if unmounted
    };
  }, []);

  // 3. Update Destination Marker & Route Line
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedLat || !selectedLng) return;

    // Destination Marker
    const isOver = distanceKm > 10.0;
    const destIcon = L.divIcon({
      className: "custom-dest-marker",
      html: `
        <div style="background-color: ${isOver ? "#DC2626" : "#2D6A4F"}; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; box-shadow: 0 4px 10px rgba(0,0,0,0.3); border: 2.5px solid white;">
          ${isOver ? "⚠️" : "📍"}
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });

    if (destMarkerRef.current) {
      destMarkerRef.current.setLatLng([selectedLat, selectedLng]);
      destMarkerRef.current.setIcon(destIcon);
    } else {
      const destMarker = L.marker([selectedLat, selectedLng], { icon: destIcon }).addTo(map);
      destMarkerRef.current = destMarker;
    }

    destMarkerRef.current.bindPopup(
      `<b>Điểm nhận bánh của khách</b><br/>${selectedAddress}<br/><b>Cự ly đường xe chạy:</b> ${distanceKm} km ${
        isOver ? "<span style='color:red;'><br/>⚠️ Vượt trần 10km (Chặn giao xe lạnh)</span>" : "<span style='color:green;'><br/>✅ Trong bán kính 10km an toàn</span>"
      }`
    );

    // Route Polyline
    if (routeLayerRef.current) {
      routeLayerRef.current.remove();
      routeLayerRef.current = null;
    }

    if (routePoints.length > 0) {
      const polyline = L.polyline(routePoints, {
        color: isOver ? "#DC2626" : "#4C0816",
        weight: 4,
        opacity: 0.85,
        dashArray: isOver ? "8, 8" : undefined,
      }).addTo(map);
      routeLayerRef.current = polyline;

      // Fit bounds to show both origin and destination
      const bounds = L.latLngBounds([
        [originLat, originLng],
        [selectedLat, selectedLng],
      ]);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    }
  }, [selectedLat, selectedLng, selectedAddress, routePoints, distanceKm, isDeliverable]);

  // 4. Tìm kiếm địa chỉ thông minh (Khớp ngay lập tức 0ms + Gọi Backend API)
  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (!val || val.trim().length === 0) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    // 1. Khớp nhanh ngay lập tức trong kho chung cư & địa danh Đà Nẵng (0ms)
    const localMatches = DA_NANG_FALLBACK_LANDMARKS.filter((l) =>
      matchLocation(val, l.name, l.address)
    );
    setSearchResults(localMatches);
    setShowDropdown(true);

    // 2. Debounce gọi Backend API Geocoding để tìm thêm số nhà, tên đường ngõ ngách
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`http://localhost:8000/api/sales/geocoding/search?q=${encodeURIComponent(val.trim())}`);
        if (res.ok) {
          const json = await res.json();
          if (json.status === 1 && json.data && json.data.length > 0) {
            setSearchResults(json.data);
            setShowDropdown(true);
          }
        }
      } catch (err) {
        console.warn("Geocoding API fetch error, using local matches:", err);
      } finally {
        setIsSearching(false);
      }
    }, 250);
  };

  // Chọn địa chỉ từ Dropdown kết quả
  const handleSelectLocation = (item: GeocodingItem) => {
    setSearchQuery(item.name);
    setShowDropdown(false);
    onLocationChange(item.lat, item.lng, item.address || item.display_name);

    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([item.lat, item.lng], 14, {
        animate: true,
        duration: 1.0,
      });
    }
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* 1. THANH TÌM KIẾM ĐỊA CHỈ THÔNG MINH */}
      <div className="relative w-full">
        <label className="block text-xs font-bold text-secondary uppercase mb-1 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px] text-[#4C0816]">search</span>
            <span>Tìm kiếm địa chỉ nhận hàng (Gõ tên chung cư, tòa nhà, đường phố, số nhà):</span>
          </span>
          <span className="text-[11px] font-normal text-[#71594D]">
            {isLoadingRoute ? "Đang định tuyến đường xe chạy..." : "Gõ liền không dấu (VD: sunhome, 124 hai phong)"}
          </span>
        </label>

        <div className="relative flex items-center">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            onFocus={() => {
              if (searchResults.length > 0) setShowDropdown(true);
            }}
            placeholder="Ví dụ: chung cu sunhome, 124 Hải Phòng, Chợ Cồn, ĐH Bách Khoa, F.Home..."
            className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#7A3E2D]/30 text-xs font-semibold focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-white shadow-xs"
          />
          <span className="material-symbols-outlined absolute left-3 text-[18px] text-[#71594D]">
            location_searching
          </span>

          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSearchResults([]);
                setShowDropdown(false);
              }}
              className="absolute right-3 w-5 h-5 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center text-xs hover:bg-gray-300 cursor-pointer"
            >
              ✕
            </button>
          )}

          {isSearching && (
            <span className="absolute right-9 w-4 h-4 border-2 border-[#4C0816] border-t-transparent rounded-full animate-spin"></span>
          )}
        </div>

        {/* Dropdown danh sách gợi ý địa chỉ */}
        {showDropdown && searchResults.length > 0 && (
          <div className="absolute left-0 right-0 top-full mt-1 bg-white rounded-xl shadow-2xl border border-[#7A3E2D]/20 z-[1000] max-h-60 overflow-y-auto divide-y divide-gray-100 animate-fadeIn">
            {searchResults.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectLocation(item)}
                className="w-full text-left p-2.5 px-3 hover:bg-[#F9F2EE] transition-all cursor-pointer flex items-start gap-2.5"
              >
                <span className="material-symbols-outlined text-[18px] text-[#4C0816] mt-0.5 shrink-0">
                  apartment
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1D1B19] truncate">{item.name}</span>
                    {item.est_km && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ml-2 shrink-0 ${
                        item.est_km <= 10.0 ? "bg-[#D8F3DC] text-[#2D6A4F]" : "bg-[#FEE2E2] text-[#DC2626]"
                      }`}>
                        ~{item.est_km} km
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#71594D] truncate">{item.address || item.display_name}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 2. BẢN ĐỒ OPENSTREETMAP TƯƠNG TÁC (KHÔNG CÒN VÒNG TRÒN CHIM BAY) */}
      <div className="relative w-full h-80 rounded-2xl overflow-hidden border border-[#7A3E2D]/20 shadow-inner">
        <div ref={mapContainerRef} className="w-full h-full z-10" />

        {/* Bảng chú giải (Legend) rõ ràng, thực tế 100% */}
        <div className="absolute bottom-2.5 left-2.5 z-[400] bg-white/95 backdrop-blur-xs px-3 py-2 rounded-xl shadow-md border border-[#7A3E2D]/20 text-[10px] flex flex-col gap-1 max-w-[250px]">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#4C0816] inline-block shrink-0"></span>
            <span className="font-semibold text-[#1D1B19]">Xưởng bánh: 439 Phan Châu Trinh</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-1 bg-[#4C0816] inline-block shrink-0 rounded-full"></span>
            <span className="text-[#4C0816] font-semibold">Tuyến đường xe chạy OSRM thật</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#2D6A4F] inline-block shrink-0"></span>
            <span className="text-[#2D6A4F]">Điểm nhận: ≤ 10km (Giao xe lạnh)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#DC2626] inline-block shrink-0"></span>
            <span className="text-[#DC2626] font-bold">Điểm nhận: &gt; 10km (Chặn trần)</span>
          </div>
        </div>

        {/* Hướng dẫn click */}
        <div className="absolute top-2.5 right-2.5 z-[400] bg-black/70 backdrop-blur-xs text-white text-[10px] px-2.5 py-1 rounded-full pointer-events-none flex items-center gap-1">
          <span className="material-symbols-outlined text-[13px]">touch_app</span>
          <span>Click trực tiếp bản đồ hoặc tìm kiếm địa chỉ</span>
        </div>
      </div>
    </div>
  );
}
