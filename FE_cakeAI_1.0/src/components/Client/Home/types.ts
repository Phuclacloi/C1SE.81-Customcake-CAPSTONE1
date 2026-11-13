export interface HeroSlideData {
  id: number;
  name: string;
  bg: string;
  mode: "dark" | "light";
  price: string;
  eyebrow: string;
  heading: string;
  subheading: string;
  img: string;
  alt: string;
}

export interface OccasionItem {
  title: string;
  desc: string;
  img: string;
  alt: string;
  href: string;
}

export interface SignatureProductItem {
  id: string;
  name: string;
  size: string;
  price: string;
  badge?: string | null;
  badgeBg?: string;
  img: string;
  alt: string;
}

export interface WorkflowStepItem {
  step: string;
  icon: string;
  title: string;
  desc: string;
  badgeIcon: string;
  badgeText: string;
}

export interface TrustPillarItem {
  icon: string;
  title: string;
  desc: string;
}
