"use client";

import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useClientTranslation } from "@/i18n/useClientTranslation";

interface DeliveryRouteMapProps {
  originLat: number;
  originLng: number;
  originAddress: string;
  destLat: number;
  destLng: number;
  destAddress: string;
  distanceKm: number;
  durationMins?: number;
  routeCoordinates?: [number, number][]; // [lat, lng]
}

export default function DeliveryRouteMap({
  originLat = 16.0544,
  originLng = 108.2195,
  originAddress = "439 Phan Chau Trinh, Hai Chau, Da Nang",
  destLat,
  destLng,
  destAddress,
  distanceKm,
  durationMins,
  routeCoordinates,
}: DeliveryRouteMapProps) {
  const { locale } = useClientTranslation();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);
  const originMarkerRef = useRef<L.Marker | null>(null);
  const destMarkerRef = useRef<L.Marker | null>(null);

  const [activeRoutePoints, setActiveRoutePoints] = useState<[number, number][]>([]);
  const isOver10Km = distanceKm > 10.0;
  const isFreeShip = distanceKm <= 2.0;

  // 1. Fetch real OSRM road coordinates if not provided
  useEffect(() => {
    let isCancelled = false;

    if (routeCoordinates && routeCoordinates.length > 0) {
      setActiveRoutePoints(routeCoordinates);
      return;
    }

    if (!destLat || !destLng) return;

    const fetchRealRoute = async () => {
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${originLng},${originLat};${destLng},${destLat}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          if (data.routes && data.routes[0] && !isCancelled) {
            // OSRM returns [lng, lat], Leaflet needs [lat, lng]
            const points: [number, number][] = data.routes[0].geometry.coordinates.map(
              (c: [number, number]) => [c[1], c[0]]
            );
            setActiveRoutePoints(points);
            return;
          }
        }
      } catch (err) {
        console.warn("OSRM routing fallback to direct line:", err);
      }

      // Fallback: direct line if OSRM is unreachable
      if (!isCancelled) {
        setActiveRoutePoints([
          [originLat, originLng],
          [destLat, destLng],
        ]);
      }
    };

    fetchRealRoute();

    return () => {
      isCancelled = true;
    };
  }, [originLat, originLng, destLat, destLng, routeCoordinates]);

  // 2. Initialize and update Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Fix default marker icon assets for Webpack/Next.js
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    });

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [originLat, originLng],
        zoom: 14,
        zoomControl: false,
        attributionControl: false,
      });

      // Standard Free OpenStreetMap Tiles - 100% free, zero API key, crisp real streets
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);

      // Compact Zoom Control in bottom right
      L.control.zoom({ position: "bottomright" }).addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    // Authentic Google Maps Origin Pin (Point A - Dispatch Origin)
    const originIcon = L.divIcon({
      className: "google-maps-origin-pin",
      html: `
        <div style="position: relative; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center;">
          <div style="width: 24px; height: 24px; background: #FFFFFF; border: 3px solid #1A73E8; border-radius: 50%; box-shadow: 0 3px 8px rgba(0,0,0,0.35); display: flex; align-items: center; justify-content: center;">
            <div style="width: 8px; height: 8px; background: #1A73E8; border-radius: 50%;"></div>
          </div>
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    // Authentic Google Maps Destination Red Teardrop Pin (Point B - Delivery Destination)
    const destPinColor = isOver10Km ? "#BA1A1A" : "#EA4335";
    const destIcon = L.divIcon({
      className: "google-maps-dest-pin",
      html: `
        <div style="position: relative; width: 32px; height: 42px;">
          <svg width="32" height="42" viewBox="0 0 32 42" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M16 0C7.163 0 0 7.163 0 16C0 27.5 16 42 16 42C16 42 32 27.5 32 16C32 7.163 24.837 0 16 0Z" fill="${destPinColor}"/>
            <circle cx="16" cy="16" r="6.5" fill="#B31412"/>
            <circle cx="16" cy="16" r="4.5" fill="#FFFFFF"/>
          </svg>
        </div>
      `,
      iconSize: [32, 42],
      iconAnchor: [16, 42],
    });

    // Update / Set Origin Marker
    if (!originMarkerRef.current) {
      originMarkerRef.current = L.marker([originLat, originLng], { icon: originIcon })
        .addTo(map)
        .bindPopup(
          `<div style="font-family: inherit; font-size: 11px; font-weight: bold; color: #4C0816;">
            🏪 <strong>CustomCakeAI Central Atelier</strong><br/>
            <span style="color: #71594D; font-weight: normal;">${originAddress}</span>
          </div>`
        );
    } else {
      originMarkerRef.current.setLatLng([originLat, originLng]);
    }

    // Update / Set Destination Marker
    if (destLat && destLng) {
      if (!destMarkerRef.current) {
        destMarkerRef.current = L.marker([destLat, destLng], { icon: destIcon })
          .addTo(map)
          .bindPopup(
            `<div style="font-family: inherit; font-size: 11px; font-weight: bold; color: #1D1B19;">
              📍 <strong>Delivery Destination</strong><br/>
              <span style="color: #71594D; font-weight: normal;">${destAddress}</span><br/>
              <span style="color: #4C0816; font-weight: bold; margin-top: 2px; display: inline-block;">Distance: ${distanceKm.toFixed(1)} km</span>
            </div>`
          );
      } else {
        destMarkerRef.current.setIcon(destIcon);
        destMarkerRef.current.setLatLng([destLat, destLng]);
      }
    }

    // Draw the Real Road Route Polyline (Courier road route from atelier to delivery destination)
    if (activeRoutePoints.length > 1) {
      if (routeLayerRef.current) {
        routeLayerRef.current.remove();
      }

      // Route color: Google Maps Blue (#1A73E8) or Red if over 10km
      const routeColor = isOver10Km ? "#EA4335" : "#1A73E8";

      const polyline = L.polyline(activeRoutePoints, {
        color: routeColor,
        weight: 6,
        opacity: 0.9,
        lineJoin: "round",
        lineCap: "round",
      }).addTo(map);

      routeLayerRef.current = polyline;

      // Fit map bounds to show both origin and destination perfectly
      const bounds = L.latLngBounds([
        [originLat, originLng],
        [destLat, destLng],
      ]);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    }

    // Invalidate size after layout renders
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      clearTimeout(timer);
    };
  }, [
    originLat,
    originLng,
    originAddress,
    destLat,
    destLng,
    destAddress,
    distanceKm,
    activeRoutePoints,
    isOver10Km,
    isFreeShip,
  ]);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative w-full rounded-2xl border-[1.5px] border-[#7A3E2D]/25 overflow-hidden shadow-md bg-[#FFF8F4]">
      {/* Top Header Badge */}
      <div className="bg-[#280006] text-white px-4 py-2.5 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#E8C176] animate-pulse"></span>
          <span className="font-bold tracking-tight">
            {locale === "vi" ? "Tuyến đường giao bánh dự kiến" : "Real-Time Road Dispatch Route (OSRM Engine)"}
          </span>
        </div>
        <span className="text-[11px] text-[#FFDAD6] font-mono font-bold">
          {distanceKm.toFixed(1)} {locale === "vi" ? "km đường bộ" : "km Road Distance"}
        </span>
      </div>

      {/* Leaflet Map Canvas */}
      <div
        ref={mapContainerRef}
        className="w-full h-64 sm:h-72 z-10"
        style={{ minHeight: "260px" }}
      />

      {/* Floating Route Info Badge Overlay */}
      <div className="absolute bottom-3 left-3 right-3 z-[400] flex flex-wrap items-center justify-between gap-2 p-3 bg-white/95 backdrop-blur-md rounded-xl border border-[#7A3E2D]/20 shadow-lg text-xs">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white shrink-0 ${
              isOver10Km ? "bg-[#BA1A1A]" : isFreeShip ? "bg-[#2D6A4F]" : "bg-[#4C0816]"
            }`}
          >
            🛵
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-[#1D1B19] truncate max-w-[200px] sm:max-w-[280px]">
              {destAddress.split(",")[0] || destAddress}
            </span>
            <span className="text-[11px] text-[#71594D]">
              {locale === "vi" ? "Từ 439 Phan Châu Trinh" : "From 439 Phan Chau Trinh"} •{" "}
              {durationMins
                ? locale === "vi"
                  ? `~${durationMins} phút`
                  : `~${durationMins} mins`
                : locale === "vi"
                ? "Tuyến đường thực tế"
                : "Real road routing"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full font-bold text-[11px] border ${
              isOver10Km
                ? "bg-[#FFDAD6] text-[#93000A] border-[#FFB4AB]"
                : isFreeShip
                ? "bg-[#D8F3DC] text-[#2D6A4F] border-[#B7E4C7]"
                : "bg-[#FFF8F4] text-[#4C0816] border-[#7A3E2D]/30"
            }`}
          >
            {isOver10Km
              ? locale === "vi"
                ? "Quá bán kính 10 km"
                : "Exceeds 10 km Radius"
              : isFreeShip
              ? locale === "vi"
                ? "Miễn phí giao (≤ 2 km)"
                : "Free Delivery (≤ 2 km)"
              : `${distanceKm.toFixed(1)} km (+${Math.round((distanceKm - 2) * 10).toLocaleString("vi-VN")},000 ₫)`}
          </span>
        </div>
      </div>
    </div>
  );
}
