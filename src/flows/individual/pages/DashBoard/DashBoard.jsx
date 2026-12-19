
// [TechGuild Update: 09-12-2026]
// Connected Browse Quests button to the Individual Quest Board.
// [TechGuild Update: 12-12-2026]
// Connected and improved Trust History modal functionality.
// [TechGuild Bug Fix: 15-12-2026]
// Connected Complete Profile button to the Individual Profile page.

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  DashboardLayout,
  Cards,
  WelcomeBanner,
} from "@/Components";

import Icon from "@/Components/icons/Icon";
import TrustHistoryModal from "./TrustHistoryModal";
import { APP_STRINGS } from "@/constants/string";

import "./dashboard.css";
import { COLORS } from "@/constants";

const DASHBOARD_STRINGS = APP_STRINGS.DASHBOARD.INDIVIDUAL;

const metricsData = [
  {
    title: DASHBOARD_STRINGS.METRICS.ACTIVE_QUESTS_TITLE,
    icon: "Files",
    value: "0",
    description: DASHBOARD_STRINGS.METRICS.ACTIVE_QUESTS_DESC,
    delay: "0.03s",
  },
  {
    title: DASHBOARD_STRINGS.METRICS.APPLICATION_SENT_TITLE,
    icon: "FileText",
    value: "0",
    description: DASHBOARD_STRINGS.METRICS.APPLICATION_SENT_DESC,
    delay: "0.05s",
  },
  {
    title: DASHBOARD_STRINGS.METRICS.TOTAL_EARNINGS_TITLE,
    icon: "IndianRupee",
    value: DASHBOARD_STRINGS.METRICS.TOTAL_EARNINGS_DEFAULT,
    description: DASHBOARD_STRINGS.METRICS.TOTAL_EARNINGS_DESC,
    delay: "0.07s",
  },
  {
    title: DASHBOARD_STRINGS.METRICS.TOTAL_REVIEWS_TITLE,
    icon: "Star",
    value: "0",
    description: DASHBOARD_STRINGS.METRICS.TOTAL_REVIEWS_DESC,
    delay: "0.09s",
  },
];

function PriorityBadge({ priority }) {
  const tone =
    priority === "High"
      ? "db-prio-high"
      : priority === "Medium"
      ? "db-prio-medium"
      : "db-prio-low";

  return (
    <span className={`db-quest-priority ${tone}`}>
      {priority}
    </span>
  );
}

function StarRating({ value = 3 }) {
  return (
    <span className="db-quest-stars">
      {[1, 2, 3, 4, 5].map((s) => (
        <Icon
          key={s}
          name="Star"
          size={11}
          color={s <= value ? "#f59e0b" : "#d1d5db"}
          strokeWidth={1.5}
        />
      ))}
    </span>
  );
}

function ProgressBar({ pct }) {
  return (
    <div className="db-quest-prog-wrap">
      <span className="db-quest-prog-pct">{pct}%</span>

      <div className="db-quest-prog-track">
        <div
          className="db-quest-prog-fill"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function MyQuestTable({ quests }) {
  const [activeFilter, setActiveFilter] = useState("All Quests");

  const filters = ["All Quests"];

  return (
    <div className="db-my-quest-card">
      <div className="db-my-quest-header">
        <h3 className="db-my-quest-title">My Quest</h3>

        <div className="db-my-quest-toolbar">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              className={`db-my-quest-tab ${
                activeFilter === f ? "active" : ""
              }`}
              onClick={() => setActiveFilter(f)}
            >
              {f}
            </button>
          ))}

          <button
            type="button"
            className="db-my-quest-filter-btn"
          >
            <Icon
              name="SlidersHorizontal"
              size={14}
              color={COLORS.gray700}
            />
            <span>Filter</span>
            <Icon
              name="ChevronDown"
              size={13}
              color={COLORS.gray700}
            />
          </button>
        </div>
      </div>

      <div className="db-my-quest-table-wrap">
        <table className="db-my-quest-table">
          <thead>
            <tr>
              <th>Sr No.</th>
              <th>Quest Name</th>
              <th>Priority</th>
              <th>Start Date</th>
              <th>End Date</th>
              <th>Progress</th>
              <th>Status</th>
              <th>Client Name</th>
              <th></th>
            </tr>
          </thead>

          <tbody>
            {quests.map((q, i) => (
              <tr key={q.id}>
                <td className="db-my-quest-num">{i + 1}</td>

                <td className="db-my-quest-name">
                  {q.questName}
                </td>

                <td>
                  <PriorityBadge priority={q.priority} />
                </td>

                <td className="db-my-quest-date">
                  {q.startDate}
                </td>

                <td className="db-my-quest-date">
                  {q.endDate}
                </td>

                <td>
                  <ProgressBar pct={q.progress} />
                </td>

                <td>
                  <StarRating value={q.rating} />
                </td>

                <td className="db-my-quest-client">
                  {q.clientName}
                </td>

                <td>
                  <button
                    type="button"
                    className="db-my-quest-milestone-btn"
                  >
                    <Icon
                      name="Plus"
                      size={12}
                      color={COLORS.white}
                      strokeWidth={2.5}
                    />
                    Create Milestones
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function DashBoard() {
  const navigate = useNavigate();

  const myQuests = [];

  // Trust History modal state
  const [isTrustHistoryOpen, setIsTrustHistoryOpen] =
    useState(false);

  // Open Trust History modal
  const handleOpenTrustHistory = () => {
    setIsTrustHistoryOpen(true);
  };

  // Close Trust History modal
  const handleCloseTrustHistory = () => {
    setIsTrustHistoryOpen(false);
  };

  // Navigate to Individual Quest Board
  const handleBrowseQuests = () => {
    navigate("/quest-board");
  };

  // Navigate to Individual Profile page
  const handleCompleteProfile = () => {
    navigate("/profile");
  };

  return (
    <DashboardLayout>
      <div className="individual-dashboard-content">

        {/* Welcome Banner and Trust Card */}
        <div className="db-row-banner">
          <WelcomeBanner />

          <Cards
            variant="trust"
            delay="0.02s"
            onLinkClick={handleOpenTrustHistory}
          />
        </div>

        {/* Dashboard Metrics */}
        <div className="db-row-metrics">
          {metricsData.map((metric, index) => (
            <Cards
              key={index}
              variant="metric"
              title={metric.title}
              icon={metric.icon}
              value={metric.value}
              description={metric.description}
              delay={metric.delay}
            />
          ))}
        </div>

        {/* Recent Activity and My Quests */}
        <div className="db-row-activity">

          <Cards
            variant="empty-state"
            headerTitle={
              DASHBOARD_STRINGS.ACTIVITY.RECENT_ACTIVITY_HEADER
            }
            icon="Clock9"
            title={
              DASHBOARD_STRINGS.ACTIVITY.NO_RECENT_ACTIVITY_TITLE
            }
            description={
              DASHBOARD_STRINGS.ACTIVITY.NO_RECENT_ACTIVITY_DESC
            }
            delay="0.1s"
          />

          {myQuests.length > 0 ? (
            <MyQuestTable quests={myQuests} />
          ) : (
            <Cards
              variant="empty-state"
              icon="Files"
              title={DASHBOARD_STRINGS.ACTIVITY.NO_QUESTS_TITLE}
              description={DASHBOARD_STRINGS.ACTIVITY.NO_QUESTS_DESC}
              buttonText={
                DASHBOARD_STRINGS.ACTIVITY.BROWSE_QUESTS_BUTTON
              }
              onButtonClick={handleBrowseQuests}
              delay="0.12s"
            />
          )}
        </div>

        {/* Tip Banner */}
        <div className="db-row-tip">
          <Cards
            variant="tip"
            message={DASHBOARD_STRINGS.TIP_BANNER.MESSAGE}
            actionText={DASHBOARD_STRINGS.TIP_BANNER.ACTION_TEXT}
            onActionClick={handleCompleteProfile}
            delay="0.14s"
          />
        </div>

      </div>

      {/* Trust History Modal */}
      {isTrustHistoryOpen && (
        <TrustHistoryModal
          onClose={handleCloseTrustHistory}
        />
      )}

    </DashboardLayout>
  );
}
