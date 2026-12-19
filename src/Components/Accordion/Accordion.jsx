import React, { useId, useState } from "react";
import Icon from "@/Components/icons/Icon";
import "./Accordion.css";
import { COLORS } from "@/constants";

/**
 * Reusable Accordion / FAQ item component.
 */
export function AccordionItem({
  id,
  question,
  title,
  answer,
  children,
  isOpen = false,
  onToggle,
  className = "",
}) {
  const generatedId = useId();
  const itemId = id || generatedId;
  const triggerId = `${itemId}-trigger`;
  const panelId = `${itemId}-panel`;
  const label = question ?? title;
  const content = answer ?? children;

  return (
    <div className={`tg-accordion-item ${isOpen ? "is-open" : ""} ${className}`.trim()}>
      <button
        id={triggerId}
        type="button"
        className="tg-accordion-trigger"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span className="tg-accordion-question">{label}</span>
        <span className="tg-accordion-chevron" aria-hidden="true">
          <Icon name="ChevronDown" size={18} color={COLORS.slate500} strokeWidth={2} />
        </span>
      </button>

      {isOpen && (
        <div
          id={panelId}
          role="region"
          aria-labelledby={triggerId}
          className="tg-accordion-panel"
        >
          <div className="tg-accordion-answer">{content}</div>
        </div>
      )}
    </div>
  );
}

/**
 * Reusable Accordion container component.
 * Supports single or multiple expanded items and optional two-column layout.
 */
export default function Accordion({
  items = [],
  allowMultiple = false,
  defaultOpenKeys = [],
  columns = 1,
  className = "",
  itemClassName = "",
  children,
}) {
  const [openKeys, setOpenKeys] = useState(() => new Set(defaultOpenKeys));

  const toggleKey = (key) => {
    setOpenKeys((prev) => {
      const next = new Set(allowMultiple ? prev : []);
      if (prev.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  if (children) {
    return (
      <div
        className={`tg-accordion ${columns === 2 ? "tg-accordion--two-col" : ""} ${className}`.trim()}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      className={`tg-accordion ${columns === 2 ? "tg-accordion--two-col" : ""} ${className}`.trim()}
    >
      {items.map((item, idx) => {
        const key = item.id ?? item.question ?? idx;
        return (
          <AccordionItem
            key={key}
            question={item.question ?? item.q ?? item.title}
            answer={item.answer ?? item.a ?? item.content}
            isOpen={openKeys.has(key)}
            onToggle={() => toggleKey(key)}
            className={itemClassName}
          />
        );
      })}
    </div>
  );
}

Accordion.Item = AccordionItem;
