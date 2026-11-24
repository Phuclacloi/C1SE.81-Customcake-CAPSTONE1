"use client";

import React from "react";

export interface IconProps extends React.HTMLAttributes<HTMLSpanElement> {
  readonly name: string;
  readonly className?: string;
  readonly filled?: boolean;
}

/**
 * Bulletproof Material Symbols component.
 * Strict protection against Google Translate, Apple Safari Translate & Microsoft Translator
 * from interpreting font ligatures (e.g. 'arrow_forward', 'east', 'mic') as human text.
 */
export default function Icon({
  name,
  className = "",
  filled = false,
  style,
  ...props
}: Readonly<IconProps>) {
  return (
    <span
      translate="no"
      className={`material-symbols-outlined notranslate select-none inline-block align-middle leading-none ${className}`}
      style={{
        fontVariationSettings: filled ? "'FILL' 1" : undefined,
        ...style,
      }}
      aria-hidden="true"
      {...props}
    >
      {name}
    </span>
  );
}
