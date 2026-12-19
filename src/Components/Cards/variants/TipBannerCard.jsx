// 9-11-2026
import React from 'react';
import { useNavigate } from 'react-router-dom';
import BaseCard from './BaseCard';
import Icon from '@/Components/icons/Icon';
import './CardVariants.css';

function renderIcon(icon, defaultSize = 14, iconColor = '#FF9D3B') {
  if (!icon) return null;
  if (React.isValidElement(icon)) {
    return icon;
  }
  if (typeof icon === 'string') {
    return (
      <Icon
        name={icon}
        size={defaultSize}
        color={iconColor}
        stroke={iconColor}
        className="tg-card-icon-fixed"
      />
    );
  }
  return null;
}

export default function TipBannerCard({
  icon = 'Lightbulb',
  iconColor = '#FF9D3B',
  message,
  text,
  children,
  actionText,
  linkText,
  actionHref = '#complete-profile',
  linkHref,
  onActionClick,
  delay = '0.36s',
  className = '',
  style = {},
  padding = '0',
  ...props
}) {
  const navigate = useNavigate();
  const displayMsg = message || text || children;
  const displayAction = actionText || linkText;
  const displayHref = linkHref || actionHref;

  const combinedStyle = {
    ...(delay ? { animationDelay: delay } : {}),
    ...style,
  };

  const handleActionClick = (e) => {
    if (onActionClick) {
      onActionClick(e);
    } else if (displayHref && displayHref.startsWith('/')) {
      e.preventDefault();
      navigate(displayHref);
    }
  };

  return (
    <BaseCard
      className={`tip-banner-card animate-fade-in ${className}`}
      padding={padding}
      style={Object.keys(combinedStyle).length ? combinedStyle : undefined}
      {...props}
    >
      <div className="tip-banner-inner">
        <div className="tip-banner-lead">
          {renderIcon(icon, 14, iconColor)}
          <span className="tip-banner-msg">{displayMsg}</span>
        </div>
        {displayAction && (
          <a
            href={displayHref}
            onClick={handleActionClick}
            className="tip-banner-action"
          >
            {displayAction}
          </a>
        )}
      </div>
    </BaseCard>
  );
}
