import React from 'react';
import BaseCard from './BaseCard';
import Icon from '@/Components/icons/Icon';
import { ICON_SIZES } from '@/constants/sizes';
import './CardVariants.css';

function renderIcon(icon, defaultSize = ICON_SIZES.MD) {
  if (!icon) return null;
  if (React.isValidElement(icon)) {
    return icon;
  }
  if (typeof icon === 'string') {
    return <Icon name={icon} size={defaultSize} className="tg-card-icon-fixed" />;
  }
  return null;
}

export default function GuideCard({
  icon,
  title,
  description,
  linkText,
  linkHref = '#',
  onLinkClick,
  delay,
  className = '',
  style = {},
  padding = 'clamp(14px, 1.5vw, 24px)',
  ...props
}) {
  const combinedStyle = {
    ...(delay ? { animationDelay: delay } : {}),
    ...style,
  };

  return (
    <BaseCard
      className={`db-card-fill guide-card-element animate-fade-in ${className}`}
      style={Object.keys(combinedStyle).length ? combinedStyle : undefined}
      padding={padding}
      {...props}
    >
      <div className="guide-card-inner">
        <div className="guide-card-header">
          {icon && renderIcon(icon, ICON_SIZES.DEFAULT)}
          {title && <h4 className="guide-card-title">{title}</h4>}
        </div>
        {description && <p className="guide-card-desc">{description}</p>}
        {linkText && (
          <a
            href={linkHref}
            onClick={onLinkClick}
            className="trust-card-link guide-card-link"
          >
            {linkText} <span className="trust-card-arrow">&gt;</span>
          </a>
        )}
      </div>
    </BaseCard>
  );
}
