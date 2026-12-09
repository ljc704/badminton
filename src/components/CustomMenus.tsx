"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, LogOut, Minus, Plus, Receipt, Compass } from "lucide-react";

export interface MenuOption {
  value: string;
  label: string;
  sublabel?: string;
  dotColor?: string;
}

interface CustomSelectMenuProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: MenuOption[];
  placeholder?: string;
  allowCustom?: boolean;
  customPlaceholder?: string;
  icon?: React.ReactNode;
  align?: "left" | "right";
  compact?: boolean;
}

export function CustomSelectMenu({
  id,
  value,
  onChange,
  options,
  placeholder = "請選擇...",
  allowCustom = false,
  customPlaceholder = "輸入自訂內容...",
  icon,
  align = "left",
  compact = false,
}: CustomSelectMenuProps) {
  const [open, setOpen] = useState(false);
  const [customDraft, setCustomDraft] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const selectedOption = options.find((o) => o.value === value);
  const displayLabel = selectedOption ? selectedOption.label : value || placeholder;

  return (
    <div className="menu-wrap" ref={containerRef}>
      <button
        id={id}
        type="button"
        className={`menu-trigger ${compact ? "compact" : ""} ${open ? "open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="menu-trigger-content">
          {icon && <span className="menu-trigger-icon">{icon}</span>}
          {selectedOption?.dotColor && (
            <span
              className="menu-dot"
              style={{ backgroundColor: selectedOption.dotColor }}
            />
          )}
          <span className={`menu-trigger-text ${!value ? "placeholder" : ""}`}>
            {displayLabel}
          </span>
        </span>
        <ChevronDown
          size={15}
          className={`menu-chevron ${open ? "rotated" : ""}`}
        />
      </button>

      {open && (
        <div
          className={`menu-popover ${align === "right" ? "align-right" : ""}`}
          role="listbox"
        >
          <div className="menu-list">
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`menu-item ${isSelected ? "selected" : ""}`}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                >
                  <span className="menu-item-main">
                    {opt.dotColor && (
                      <span
                        className="menu-dot"
                        style={{ backgroundColor: opt.dotColor }}
                      />
                    )}
                    <span>
                      <span className="menu-item-label">{opt.label}</span>
                      {opt.sublabel && (
                        <span className="menu-item-sub">{opt.sublabel}</span>
                      )}
                    </span>
                  </span>
                  {isSelected && <Check size={14} className="menu-check" />}
                </button>
              );
            })}
          </div>

          {allowCustom && (
            <div className="menu-custom-box">
              <input
                type="text"
                className="input menu-custom-input"
                placeholder={customPlaceholder}
                value={customDraft}
                onChange={(e) => setCustomDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const trimmed = customDraft.trim();
                    if (trimmed) {
                      onChange(trimmed);
                      setCustomDraft("");
                      setOpen(false);
                    }
                  }
                }}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const trimmed = customDraft.trim();
                  if (trimmed) {
                    onChange(trimmed);
                    setCustomDraft("");
                    setOpen(false);
                  }
                }}
              >
                套用
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface StepperControlProps {
  id?: string;
  value: number;
  onChange: (val: number) => void;
  min: number;
  max: number;
  step?: number;
  unit: string;
}

export function StepperControl({
  id,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
}: StepperControlProps) {
  return (
    <div id={id} className="stepper">
      <button
        type="button"
        className="stepper-btn"
        disabled={value <= min}
        aria-label={`減少${unit}`}
        onClick={() => onChange(Math.max(min, Number((value - step).toFixed(1))))}
      >
        <Minus size={14} />
      </button>
      <span className="stepper-value mono">
        {value} {unit}
      </span>
      <button
        type="button"
        className="stepper-btn"
        disabled={value >= max}
        aria-label={`增加${unit}`}
        onClick={() => onChange(Math.min(max, Number((value + step).toFixed(1))))}
      >
        <Plus size={14} />
      </button>
    </div>
  );
}

interface UserAccountMenuProps {
  displayName: string;
  username: string;
  activeTab: "ledger" | "plaza";
  onNavigate: (tab: "ledger" | "plaza") => void;
  onLogout: () => void;
}

export function UserAccountMenu({
  displayName,
  username,
  activeTab,
  onNavigate,
  onLogout,
}: UserAccountMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const initial = displayName.trim().slice(0, 1).toUpperCase() || "U";

  return (
    <div className="menu-wrap" ref={ref}>
      <button
        id="user-menu-btn"
        type="button"
        className={`user-menu-trigger ${open ? "open" : ""}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="user-avatar">{initial}</span>
        <span className="user-menu-name">{displayName}</span>
        <ChevronDown
          size={14}
          className={`menu-chevron ${open ? "rotated" : ""}`}
        />
      </button>

      {open && (
        <div className="menu-popover align-right user-menu-popover" role="menu">
          <div className="user-menu-header">
            <div className="user-menu-display">{displayName}</div>
            <div className="user-menu-handle mono">@{username}</div>
          </div>

          <div className="menu-divider" />

          <button
            type="button"
            role="menuitem"
            className={`menu-item ${activeTab === "ledger" ? "selected" : ""}`}
            onClick={() => {
              onNavigate("ledger");
              setOpen(false);
            }}
          >
            <span className="menu-item-main">
              <Receipt size={15} />
              <span className="menu-item-label">分帳與紀錄</span>
            </span>
            {activeTab === "ledger" && <Check size={14} className="menu-check" />}
          </button>

          <button
            type="button"
            role="menuitem"
            className={`menu-item ${activeTab === "plaza" ? "selected" : ""}`}
            onClick={() => {
              onNavigate("plaza");
              setOpen(false);
            }}
          >
            <span className="menu-item-main">
              <Compass size={15} />
              <span className="menu-item-label">揪團廣場</span>
            </span>
            {activeTab === "plaza" && <Check size={14} className="menu-check" />}
          </button>

          <div className="menu-divider" />

          <button
            id="logout-btn"
            type="button"
            role="menuitem"
            className="menu-item danger"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
          >
            <span className="menu-item-main">
              <LogOut size={15} />
              <span className="menu-item-label">登出帳號</span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
