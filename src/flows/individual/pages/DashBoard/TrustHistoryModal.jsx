
import React, { useEffect } from "react";
import "./TrustHistoryModal.css";

const trustHistory = [
  { title: "Email Verified", points: 10 },
  { title: "Profile Completed", points: 20 },
  { title: "Identity Verified", points: 40 },
  { title: "First Project/Proposal Submitted", points: 30 },
  { title: "First Project Finished", points: 15 },
  { title: "Positive Client Review", points: 25 },
  { title: "On-time Delivery", points: 10 },
  { title: "Multiple Projects Completed", points: 30 },
];

// Calculate total points from all listed activities
const totalPoints = trustHistory.reduce(
  (total, item) => total + item.points,
  0
);

export default function TrustHistoryModal({ onClose }) {
  // Close modal when Escape is pressed
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [onClose]);

  // Prevent background page scrolling while modal is open
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Close modal when clicking outside the modal
  const handleOverlayClick = (event) => {
    if (event.target === event.currentTarget) {
      onClose?.();
    }
  };

  return (
    <div
      className="trust-history-overlay"
      onClick={handleOverlayClick}
      role="presentation"
    >
      <div
        className="trust-history-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="trust-history-title"
      >
        {/* Close Button */}
        <button
          type="button"
          className="trust-history-close"
          onClick={onClose}
          aria-label="Close trust history"
        >
          ×
        </button>

        {/* LEFT SECTION */}
        <div className="trust-history-left">
          <h2 id="trust-history-title">
            Trust History
          </h2>

          <p className="trust-history-description">
            Your trust points are earned through profile completion,
            verification, and project activity.
          </p>

          {/* Trust History List */}
          <div className="trust-history-list">
            {trustHistory.map((item) => (
              <div
                className="trust-history-item"
                key={item.title}
              >
                <span className="trust-history-check">
                  ✓
                </span>

                <span className="trust-history-item-title">
                  {item.title}
                </span>

                <span className="trust-history-points">
                  {item.points} TP <span>✦</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT SUMMARY SECTION */}
        <aside className="trust-history-summary">
          <h3>
            Overall Total Points
          </h3>

          <div className="trust-history-total">
            <span className="trust-history-star">
              ✦
            </span>

            <strong>{totalPoints}</strong>

            <span>TP</span>
          </div>

          <p className="trust-history-rank">
            Rank F
          </p>

          <p className="trust-history-summary-note">
            Complete more activities to increase your Trust Points
            and improve your rank.
          </p>
        </aside>
      </div>
    </div>
  );
}
