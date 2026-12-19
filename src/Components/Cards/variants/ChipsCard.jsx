import React from 'react';
import BaseCard from './BaseCard';
import Icon from '@/Components/icons/Icon';
import './CardVariants.css';

function renderIcon(icon, defaultSize = 14) {
  if (!icon) return null;

  if (React.isValidElement(icon)) {
    return icon;
  }

  if (typeof icon === 'string') {
    return (
      <Icon
        name={icon}
        size={defaultSize}
        className="tg-card-icon-fixed"
      />
    );
  }

  return null;
}

export default function ChipsCard({
  title = 'Get Started',
  actionLinkText = 'Browse All Categories >',
  actionLinkHref = '#',
  onActionLinkClick,
  description = 'Find verified agencies and freelancers grouped by your next quest.',
  items = [],
  chips,
  onItemClick,
  delay,
  className = '',
  style = {},
  padding = 'clamp(14px, 1.5vw, 24px)',
  ...props
}) {
  const chipList = chips || items;

  const combinedStyle = {
    ...(delay ? { animationDelay: delay } : {}),
    ...style,
  };

  // Open the All Service Categories modal
  // instead of navigating to another page.
  const handleActionLinkClick = (e) => {
    e.preventDefault();

    onActionLinkClick?.(e);
  };

  return (
    <BaseCard
      className={`db-card-fill chips-card-element animate-fade-in ${className}`}
      style={Object.keys(combinedStyle).length ? combinedStyle : undefined}
      padding={padding}
      {...props}
    >
      <div className="chips-card-inner">
        {/* CARD HEADER */}
        <div className="chips-card-header">
          {title && <h4 className="chips-card-title">{title}</h4>}

          {/* BROWSE ALL CATEGORIES */}
          {actionLinkText && (
            <a
              href={actionLinkHref || '#'}
              onClick={handleActionLinkClick}
              className="trust-card-link chips-card-link"
            >
              {actionLinkText}
            </a>
          )}
        </div>

        {/* DESCRIPTION */}
        {description && <p className="chips-card-desc">{description}</p>}

        {/* CATEGORY CHIPS */}
        <div className="chips-card-list">
          {chipList.map((chip, idx) => (
            <button
              key={idx}
              type="button"
              className="chips-card-chip"
              onClick={() => onItemClick?.(chip)}
            >
              {chip.icon && renderIcon(chip.icon, 13)}

              <span>
                {chip.label || chip.name || chip}
              </span>
            </button>
          ))}
        </div>
      </div>
    </BaseCard>
  );
}
