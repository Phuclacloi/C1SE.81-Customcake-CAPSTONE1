"use client";

import React, { useState, useEffect, useCallback } from "react";
import CapacityAlertBanner from "./CapacityAlertBanner";
import HeroCarousel from "./HeroCarousel";
import OccasionCollections from "./OccasionCollections";
import StudioWorkflowSteps from "./StudioWorkflowSteps";
import SignatureBestsellersGrid from "./SignatureBestsellersGrid";
import ArtisanalTrustPillars from "./ArtisanalTrustPillars";
import {
  HERO_SLIDES,
  OCCASIONS,
  WORKFLOW_STEPS,
  SIGNATURE_PRODUCTS,
  TRUST_PILLARS,
} from "./homeData";

export interface HomeViewProps {
  readonly className?: string;
}

export default function HomeView({ className = "" }: HomeViewProps) {
  const [showCapacityAlert, setShowCapacityAlert] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);

  const rotateSlide = useCallback((delta: number) => {
    setCurrentSlide((prev) => (prev + delta + HERO_SLIDES.length) % HERO_SLIDES.length);
  }, []);

  const setSlide = useCallback((index: number) => {
    setCurrentSlide(index);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      rotateSlide(1);
    }, 7000);
    return () => clearInterval(timer);
  }, [rotateSlide]);

  return (
    <div className={`w-full flex flex-col bg-[#FFF8F4] ${className}`}>
      {/* 1. Store Capacity Alert Banner (Dismissible) */}
      <CapacityAlertBanner
        isVisible={showCapacityAlert}
        onDismiss={() => setShowCapacityAlert(false)}
      />

      {/* 2. Dynamic Hero Carousel Section (3-State Morphing & Unboxed Presentation) */}
      <HeroCarousel
        slides={HERO_SLIDES}
        currentSlide={currentSlide}
        onRotate={rotateSlide}
        onSetSlide={setSlide}
      />

      {/* 3. Occasion Category Quick-Picks */}
      <OccasionCollections occasions={OCCASIONS} />

      {/* 4. 3-Step Bespoke AI Studio Journey ("How It Works") */}
      <StudioWorkflowSteps steps={WORKFLOW_STEPS} />

      {/* 5. Chef's Daily Bestsellers Showcase */}
      <SignatureBestsellersGrid products={SIGNATURE_PRODUCTS} />

      {/* 6. Artisanal Quality & Trust Pillars (4 Guarantees) */}
      <ArtisanalTrustPillars pillars={TRUST_PILLARS} />
    </div>
  );
}
