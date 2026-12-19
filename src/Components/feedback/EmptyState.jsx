import React from "react";
import Icon from "@/Components/icons/Icon";
import "./EmptyState.css";

export default function EmptyState({
  icon = "FolderOpen",
  title = "No items found",
  description = "There are no records to display at this time.",
  actionText,
  onAction,
}) {
  return (
    <div className="tg-empty-state">
      <div className="tg-empty-state-icon">
        <Icon name={icon} size={26} />
      </div>
      <h3 className="tg-empty-state-title">{title}</h3>
      <p className="tg-empty-state-desc">{description}</p>
      {actionText && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="btn btn-primary tg-empty-state-btn"
        >
          {actionText}
        </button>
      )}
    </div>
  );
}
