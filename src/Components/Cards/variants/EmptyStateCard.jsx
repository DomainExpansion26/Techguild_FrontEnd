
import React from 'react';
import BaseCard from './BaseCard';
import Icon from '@/Components/icons/Icon';
import PrimaryButton from '@/Components/Button/Primarybutton';
import { ICON_SIZES } from '@/constants/sizes';

// Helper function to render an icon based on its type.
function renderIcon(icon, defaultSize = ICON_SIZES.LG, className = '') {
  // Return null if no icon is provided.
  if (!icon) return null;

  // If the icon is already a React element, clone it and apply the additional className.
  if (React.isValidElement(icon)) {
    return React.cloneElement(icon, {
      className: `${icon.props.className || ''} ${className}`.trim(),
    });
  }

  // If the icon is a string, render it using the reusable Icon component.
  if (typeof icon === 'string') {
    return <Icon name={icon} size={defaultSize} className={className} />;
  }

  // Return null for unsupported icon types.
  return null;
}

// Reusable EmptyStateCard component for displaying empty-state content.
export default function EmptyStateCard({
  headerTitle,
  icon,
  iconSize = ICON_SIZES.LG,
  title,
  mainText,
  description,
  subText,
  buttonText,
  onButtonClick,
  buttonClassName = 'quests-card-btn',
  linkText,
  linkHref = '#',
  onLinkClick,
  delay,
  className = '',
  style = {},
  padding,
  ...props
}) {
  // Use title or mainText as the primary heading.
  const displayTitle = title || mainText;

  // Use description or subText as the supporting text.
  const displayDesc = description || subText;

  // Combine animation delay with the custom styles passed through props.
  const combinedStyle = {
    ...(delay ? { animationDelay: delay } : {}),
    ...style,
  };

  // If headerTitle is provided, render the card with a separate header and centered body.
  if (headerTitle) {
    return (
      <BaseCard
        className={`db-card-fill activity-card-element animate-fade-in ${className}`}
        style={combinedStyle}
        padding={padding}
        {...props}
      >
        <div className="activity-card-inner">
          {/* Display the card header title. */}
          <p className="activity-card-title">{headerTitle}</p>

          <div className="activity-card-body">
            {/* Render the icon when an icon is provided. */}
            {icon &&
              renderIcon(icon, iconSize, 'activity-card-icon-centered')}

            {/* Display the main title when available. */}
            {displayTitle && (
              <h4 className="activity-card-text-main">{displayTitle}</h4>
            )}

            {/* Display the description when available. */}
            {displayDesc && (
              <p className="activity-card-text-sub">{displayDesc}</p>
            )}

            {/* Render the primary action button when buttonText is provided. */}
            {buttonText && (
              <PrimaryButton
                type="button"
                className={buttonClassName}
                onClick={onButtonClick}
                text={buttonText}
              />
            )}

            {/* Render the optional navigation link. */}
            {linkText && (
              <a
                href={linkHref}
                onClick={onLinkClick}
                className="trust-card-link"
              >
                {linkText} <span className="trust-card-arrow">&gt;</span>
              </a>
            )}
          </div>
        </div>
      </BaseCard>
    );
  }

  // Render the default card layout when no headerTitle is provided.
  return (
    <BaseCard
      className={`db-card-fill quests-card-element animate-fade-in ${className}`}
      style={combinedStyle}
      padding={padding}
      {...props}
    >
      <div className="quests-card-inner">
        {/* Render the icon when an icon is provided. */}
        {icon &&
          renderIcon(icon, iconSize, 'quests-card-icon-centered')}

        {/* Display the main title when available. */}
        {displayTitle && (
          <h4 className="quests-card-text-main">{displayTitle}</h4>
        )}

        {/* Display the description when available. */}
        {displayDesc && (
          <p className="quests-card-text-sub">{displayDesc}</p>
        )}

        {/* Render the primary action button when buttonText is provided. */}
        {buttonText && (
          <PrimaryButton
            type="button"
            className={buttonClassName}
            onClick={onButtonClick}
            text={buttonText}
          />
        )}

        {/* Render the optional navigation link. */}
        {linkText && (
          <a
            href={linkHref}
            onClick={onLinkClick}
            className="trust-card-link"
          >
            {linkText} <span className="trust-card-arrow">&gt;</span>
          </a>
        )}
      </div>
    </BaseCard>
  );
}
