// 9-11-2026
import React from 'react';
import BaseCard from './BaseCard';
import './CardVariants.css';

export default function StepsCard({
  title = 'How it works',
  steps = [],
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
      className={`db-card-fill steps-card-element animate-fade-in ${className}`}
      style={Object.keys(combinedStyle).length ? combinedStyle : undefined}
      padding={padding}
      {...props}
    >
      <div className="steps-card-inner">
        {title && <h4 className="steps-card-title">{title}</h4>}
        <div className="steps-card-list">
          {steps.map((item, idx) => (
            <div key={idx} className="steps-card-item">
              <div className="steps-card-badge">
                {item.step || idx + 1}
              </div>
              <div className="steps-card-copy">
                <span className="steps-card-item-title">{item.title}</span>
                {item.desc && (
                  <span className="steps-card-item-desc">{item.desc}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </BaseCard>
  );
}
