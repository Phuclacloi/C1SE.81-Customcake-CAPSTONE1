"use client";

import React, { useState, useEffect, useCallback } from "react";
import HeroCarousel from "./HeroCarousel";
import OccasionCollections from "./OccasionCollections";
import StudioWorkflowSteps from "./StudioWorkflowSteps";
import SignatureBestsellersGrid from "./SignatureBestsellersGrid";
import ArtisanalTrustPillars from "./ArtisanalTrustPillars";
import IntroArrivalAnnouncement from "./IntroArrivalAnnouncement";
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
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isIntroModalOpen, setIsIntroModalOpen] = useState(false);

  // Check if arrived from Intro page or first session landing on Home
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const fromIntro = sessionStorage.getItem("customcakeai_from_intro");
        const hasSeen = sessionStorage.getItem("customcakeai_seen_notice");
        if (fromIntro === "true" || !hasSeen) {
          setIsIntroModalOpen(true);
          sessionStorage.removeItem("customcakeai_from_intro");
          sessionStorage.setItem("customcakeai_seen_notice", "true");
        }
      } catch {
        // Fallback for private browsing
      }
    }
  }, []);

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
      {/* Entrance Arrival Announcement Modal (Triggered when entering Home from Intro) */}
      <IntroArrivalAnnouncement
        isOpen={isIntroModalOpen}
        onClose={() => setIsIntroModalOpen(false)}
        autoDismissSeconds={9}
      />

      {/* 1. Dynamic Hero Carousel Section (3-State Morphing & Unboxed Presentation) */}
      <HeroCarousel
        slides={HERO_SLIDES}
        currentSlide={currentSlide}
        onRotate={rotateSlide}
        onSetSlide={setSlide}
      />

      {/* 2. Occasion Category Quick-Picks */}
      <OccasionCollections occasions={OCCASIONS} />

      {/* 3. 3-Step Bespoke AI Studio Journey ("How It Works") */}
      <StudioWorkflowSteps steps={WORKFLOW_STEPS} />

      {/* 4. Chef's Daily Bestsellers Showcase */}
      <SignatureBestsellersGrid products={SIGNATURE_PRODUCTS} />

      {/* 5. Artisanal Quality & Trust Pillars (4 Guarantees) */}
      <ArtisanalTrustPillars pillars={TRUST_PILLARS} />
    </div>
  );
}
