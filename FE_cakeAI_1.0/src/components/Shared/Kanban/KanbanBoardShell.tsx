"use client";

import React from "react";

interface KanbanBoardShellProps {
  toolbar: React.ReactNode;
  children: React.ReactNode;
  gridTemplateColumns: string;
}

export default function KanbanBoardShell({
  toolbar,
  children,
  gridTemplateColumns,
}: KanbanBoardShellProps) {
  return (
    <div className="w-full h-full flex flex-col min-h-0 overflow-hidden font-sans text-[#1D1B19] select-none">
      {/* 1. Thin Unified Toolbar (<= 40px) */}
      {toolbar}

      {/* 2. Dynamic Adaptive Kanban Columns Grid */}
      <main
        className="w-full flex-1 min-h-0 grid gap-2.5 sm:gap-3 overflow-hidden items-stretch"
        style={{
          gridTemplateColumns,
        }}
      >
        {children}
      </main>
    </div>
  );
}
