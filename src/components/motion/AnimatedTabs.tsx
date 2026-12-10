"use client";

import { motion, AnimatePresence } from "motion/react";
import type { ReactNode } from "react";
import { useState, useCallback, useRef, useEffect } from "react";

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface AnimatedTabsProps {
  tabs: TabItem[];
  defaultTab?: string;
  className?: string;
  variant?: "pill" | "underline" | "elevated";
  onChange?: (tabId: string) => void;
  "data-testid"?: string;
}

export function AnimatedTabs({
  tabs,
  defaultTab,
  className = "",
  variant = "pill",
  onChange,
  "data-testid": testId,
}: AnimatedTabsProps) {
  const [activeTab, setActiveTab] = useState(defaultTab || tabs[0]?.id || "");
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const indicatorRef = useRef<HTMLDivElement>(null);
  const [indicatorStyle, setIndicatorStyle] = useState<{
    width: number;
    left: number;
    top: number;
  }>({ width: 0, left: 0, top: 0 });

  const updateIndicator = useCallback(() => {
    const activeRef = tabRefs.current.get(activeTab);
    const indicator = indicatorRef.current;
    if (!activeRef || !indicator) return;

    const tabRect = activeRef.getBoundingClientRect();
    const containerRect = indicator.parentElement?.getBoundingClientRect();
    if (!containerRect) return;

    setIndicatorStyle({
      width: tabRect.width,
      left: tabRect.left - containerRect.left,
      top: tabRect.top - containerRect.top,
    });
  }, [activeTab]);

  useEffect(() => {
    updateIndicator();
    const handleResize = () => updateIndicator();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [updateIndicator]);

  useEffect(() => {
    requestAnimationFrame(updateIndicator);
  }, [activeTab, updateIndicator]);

  const handleTabClick = (tabId: string) => {
    if (tabs.find((t) => t.id === tabId)?.disabled) return;
    setActiveTab(tabId);
    onChange?.(tabId);
  };

  const variantStyles = {
    pill: {
      container: "relative inline-flex items-center gap-1 bg-white/5 rounded-full p-1",
      tab: "relative z-10 px-5 py-2.5 text-sm font-medium text-white/80 hover:text-white transition-colors duration-200 rounded-[inherit]",
      activeTab: "text-white",
      indicator: "absolute inset-0 bg-gradient-to-r from-[#10B981] to-[#059669] rounded-[inherit] shadow-lg shadow-[#10B981]/30",
    },
    underline: {
      container: "relative flex items-center gap-6 border-b border-white/10",
      tab: "relative z-10 pb-3 px-1 text-sm font-medium text-white/60 hover:text-white transition-colors duration-200",
      activeTab: "text-white",
      indicator: "absolute bottom-0 h-0.5 bg-gradient-to-r from-[#10B981] to-[#059669] rounded-full",
    },
    elevated: {
      container: "relative inline-flex items-center gap-1 bg-white/5 rounded-xl p-1",
      tab: "relative z-10 px-6 py-3 text-sm font-medium text-white/80 hover:text-white transition-colors duration-200 rounded-lg",
      activeTab: "text-white",
      indicator: "absolute inset-0 bg-white/10 rounded-lg shadow-xl shadow-black/20 backdrop-blur-sm",
    },
  };

  const styles = variantStyles[variant];

  return (
    <div data-testid={testId} className={className}>
      {/* Tab Navigation */}
      <div className={styles.container} role="tablist">
        <AnimatePresence mode="wait">
          <motion.div
            ref={indicatorRef}
            key={activeTab}
            className={styles.indicator}
            layoutId="tab-indicator"
            initial={false}
            animate={{
              width: indicatorStyle.width,
              left: indicatorStyle.left,
              top: indicatorStyle.top,
            }}
            transition={{
              type: "spring",
              stiffness: 500,
              damping: 35,
              mass: 0.8,
            }}
            style={{ willChange: "transform, width, height" }}
          />
        </AnimatePresence>

        {tabs.map((tab) => (
          <motion.button
            key={tab.id}
            ref={(el) => {
              if (el) tabRefs.current.set(tab.id, el);
              else tabRefs.current.delete(tab.id);
            }}
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-${tab.id}`}
            id={`tab-${tab.id}`}
            disabled={tab.disabled}
            onClick={() => handleTabClick(tab.id)}
            className={`${styles.tab} ${activeTab === tab.id ? styles.activeTab : ""} ${
              tab.disabled ? "opacity-40 pointer-events-none" : ""
            }`}
            whileTap={{ scale: 0.98 }}
            whileHover={{ y: -1 }}
            layout
          >
            {tab.icon && (
              <span className="inline-flex items-center mr-2" aria-hidden="true">
                {tab.icon}
              </span>
            )}
            {tab.label}
          </motion.button>
        ))}
      </div>

      {/* Tab Panels */}
      <div className="mt-6" role="tabpanel">
        <AnimatePresence mode="wait">
          {tabs.map((tab) =>
            activeTab === tab.id ? (
              <motion.div
                key={tab.id}
                id={`panel-${tab.id}`}
                role="tabpanel"
                aria-labelledby={`tab-${tab.id}`}
                initial={{ opacity: 0, y: 20, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -20, filter: "blur(8px)" }}
                transition={{
                  duration: 0.4,
                  ease: [0.25, 0.46, 0.45, 0.94],
                }}
                className="animate-in"
              >
                {tab.content}
              </motion.div>
            ) : null
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export interface SegmentedControlProps {
  options: Array<{ value: string; label: string; icon?: ReactNode; disabled?: boolean }>;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  size?: "sm" | "md" | "lg";
  "data-testid"?: string;
}

export function SegmentedControl({
  options,
  value,
  onChange,
  className = "",
  size = "md",
  "data-testid": testId,
}: SegmentedControlProps) {
  const sizeStyles = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
    lg: "px-6 py-3 text-base",
  };

  return (
    <div
      data-testid={testId}
      className={`relative inline-flex items-center bg-white/5 rounded-full p-1 ${className}`}
      role="radiogroup"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={value}
          layoutId="segment-indicator"
          className="absolute inset-0 bg-gradient-to-r from-[#10B981] to-[#059669] rounded-[inherit] shadow-lg shadow-[#10B981]/30"
          initial={false}
          animate={{ opacity: 1 }}
          transition={{
            type: "spring",
            stiffness: 500,
            damping: 35,
            mass: 0.8,
          }}
          style={{ willChange: "transform, width, height" }}
        />
      </AnimatePresence>

      {options.map((option) => (
        <motion.button
          key={option.value}
          role="radio"
          aria-checked={value === option.value}
          disabled={option.disabled}
          onClick={() => !option.disabled && onChange(option.value)}
          className={`relative z-10 flex items-center gap-1.5 font-medium text-white/80 hover:text-white transition-colors duration-200 rounded-[inherit] ${sizeStyles[size]} ${
            value === option.value ? "text-white" : ""
          } ${option.disabled ? "opacity-40 pointer-events-none" : ""}`}
          whileTap={{ scale: 0.97 }}
        >
          {option.icon && <span aria-hidden="true">{option.icon}</span>}
          {option.label}
        </motion.button>
      ))}
    </div>
  );
}