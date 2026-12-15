
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  DashboardLayout,
  Cards,
  WelcomeBanner,
} from "@/Components";

import TrustHistoryModal from "./TrustHistoryModal";
import AllServiceCategoriesModal from "./AllServiceCategoriesModal";

import "./client-dashboard.css";

export default function Dashboard() {
  const navigate = useNavigate();

  const [isTrustHistoryOpen, setIsTrustHistoryOpen] = useState(false);
  const [isCategoriesModalOpen, setIsCategoriesModalOpen] = useState(false);
  const [isBudgetGuideOpen, setIsBudgetGuideOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");

  // Close Budget Guide using Escape key.
  useEffect(() => {
    if (!isBudgetGuideOpen) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsBudgetGuideOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isBudgetGuideOpen]);

  // Open categories modal.
  const handleOpenCategories = (category = "") => {
    setSelectedCategory(category);
    setIsCategoriesModalOpen(true);
  };

  // Navigate to Quest Board with selected category.
  const handleCategorySelect = (category) => {
    if (!category) return;

    setIsCategoriesModalOpen(false);

    navigate("/client-quest-board", {
      state: { selectedCategory: category },
    });
  };

  const handleCloseCategories = () => {
    setIsCategoriesModalOpen(false);
  };

  // Open Budget Guide modal.
  const handleOpenBudgetGuide = (event) => {
    event?.preventDefault();
    setIsBudgetGuideOpen(true);
  };

  // Navigate to Help & Support.
  const handleContactSupport = (event) => {
    event?.preventDefault();
    navigate("/client-help-support");
  };

  // Handle category chip selection.
  const handleCategoryClick = (chip) => {
    const category =
      typeof chip === "string"
        ? chip
        : chip?.label || chip?.name;

    if (category) {
      handleOpenCategories(category);
    }
  };

  // Navigate to Payout Guide.
  const handleGoToPayoutGuide = () => {
    setIsBudgetGuideOpen(false);
    navigate("/client-payout-guide");
  };

  return (
    <DashboardLayout mainWorkspaceClass="client-dashboard-workspace">
      <div className="client-dashboard-content">

        {/* TOP SECTION */}
        <section className="dashboard-top-section">
          <div className="welcome-banner-wrapper">
            <WelcomeBanner />
          </div>

          <div className="trust-points-wrapper">
            <Cards
              variant="trust"
              title="Trust Points"
              points={10}
              rank="Rank F"
              badgeText="Email Verified"
              description="Trust Points increase as you complete your profile, finish projects, and receive client reviews."
              linkText="View Trust History"
              linkHref="#trust-history"
              onLinkClick={(event) => {
                event.preventDefault();
                setIsTrustHistoryOpen(true);
              }}
            />
          </div>
        </section>

        {/* MAIN CARDS */}
        <section className="dashboard-main-cards">

          {/* POSTING QUEST */}
          <div className="posting-card-wrapper">
            <Cards
              variant="empty-state"
              icon="FolderOpen"
              title="You haven't posted any Quests yet."
              description="Post your Quests to receive applications from top agencies and freelancers."
              buttonText="+ Post Your First Quest"
              onButtonClick={() => navigate("/client-quest-board")}
            />
          </div>

          {/* HOW IT WORKS */}
          <div className="how-it-works-wrapper">
            <Cards
              variant="steps"
              title="How it works"
              steps={[
                {
                  step: 1,
                  title: "Post your Quest",
                  desc: "Describe your requirements and set a budget.",
                },
                {
                  step: 2,
                  title: "Receive Applications",
                  desc: "Agencies and freelancers send tailored bids.",
                },
                {
                  step: 3,
                  title: "Compare & Hire",
                  desc: "Review profiles, compare pricing, and hire confidently.",
                },
              ]}
            />
          </div>

          {/* RECENT ACTIVITY */}
          <div className="recent-activity-wrapper">
            <Cards
              variant="empty-state"
              headerTitle="Recent Activity"
              icon="Clock9"
              title="No recent activity"
              description="Your activity will appear here."
            />
          </div>
        </section>

        {/* QUEST OVERVIEW */}
        <section className="quest-overview-section">

          <div className="quest-overview-left">

            {/* QUEST OVERVIEW HEADER */}
            <div className="section-heading">
              <h2>Quest Overview</h2>

              <span
                className="overview-filter"
                title="Currently showing all-time statistics"
              >
                All time
              </span>
            </div>

            {/* OVERVIEW CARDS */}
            <div className="quest-overview-cards">

              <div className="overview-card-wrapper">
                <Cards
                  variant="metric"
                  title="Active Quests"
                  icon="Files"
                  value="0"
                  description="No active projects"
                  delay="0.03s"
                />
              </div>

              <div className="overview-card-wrapper">
                <Cards
                  variant="metric"
                  title="Applications Received"
                  icon="FileText"
                  value="0"
                  description="No proposals yet"
                  delay="0.05s"
                />
              </div>

              <div className="overview-card-wrapper">
                <Cards
                  variant="metric"
                  title="Total Spent"
                  icon="IndianRupee"
                  value="₹0"
                  description="No payments made"
                  delay="0.07s"
                />
              </div>

              <div className="overview-card-wrapper">
                <Cards
                  variant="metric"
                  title="Completed Projects"
                  icon="CircleCheck"
                  value="0"
                  description="No completed projects"
                  delay="0.09s"
                />
              </div>

            </div>

            {/* GET STARTED */}
            <div className="get-started-wrapper">
              <Cards
                variant="chips"
                title="Get Started"
                description="Find verified agencies and freelancers grouped by your next quest."
                actionLinkText="Browse All Categories >"
                actionLinkHref="#categories"
                onActionLinkClick={(event) => {
                  event?.preventDefault();
                  handleOpenCategories();
                }}
                items={[
                  { icon: "Globe", label: "Web Development" },
                  { icon: "Smartphone", label: "Mobile Development" },
                  { icon: "Palette", label: "UI/UX Design" },
                  { icon: "TrendingUp", label: "Digital Marketing" },
                  { icon: "Tag", label: "Branding" },
                ]}
                onItemClick={handleCategoryClick}
              />
            </div>

          </div>

          {/* RIGHT SIDE */}
          <div className="quest-overview-right">

            {/* PAYOUT GUIDE */}
            <div className="payout-guide-wrapper">
              <Cards
                variant="guide"
                icon="IndianRupee"
                title="Payout Guide"
                description="Not sure about budget? Check our guide to set the right project budget and attract the best proposals."
                linkText="View Budget Guide"
                linkHref="#budget-guide"
                onLinkClick={handleOpenBudgetGuide}
              />
            </div>

            {/* NEED HELP */}
            <div className="need-help-wrapper">
              <Cards
                variant="guide"
                icon="LifeBuoy"
                title="Need Help?"
                description="If you have any questions, our support team is ready to help you get started."
                linkText="Contact Support"
                linkHref="/client-help-support"
                onLinkClick={handleContactSupport}
              />
            </div>

          </div>
        </section>

        {/* TIP BANNER */}
        <section className="dashboard-tip-section">
          <Cards
            variant="tip"
            message="Complete your profile and verify your business to earn more Trust Points and unlock access to premium agencies."
            actionText="Complete Setup >"
            actionHref="/client-profile"
          />
        </section>

      </div>

      {/* TRUST HISTORY MODAL */}
      {isTrustHistoryOpen && (
        <TrustHistoryModal
          onClose={() => setIsTrustHistoryOpen(false)}
        />
      )}

      {/* CATEGORIES MODAL */}
      <AllServiceCategoriesModal
        open={isCategoriesModalOpen}
        selectedCategory={selectedCategory}
        onClose={handleCloseCategories}
        onSelect={handleCategorySelect}
      />

      {/* BUDGET GUIDE MODAL */}
      {isBudgetGuideOpen && (
        <div
          className="budget-guide-overlay"
          onClick={() => setIsBudgetGuideOpen(false)}
        >
          <div
            className="budget-guide-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="budget-guide-title"
            onClick={(event) => event.stopPropagation()}
          >

            {/* MODAL HEADER */}
            <div className="budget-guide-header">
              <h2 id="budget-guide-title">
                Budget Guide
              </h2>
            </div>

            {/* BUDGET BASICS */}
            <div className="budget-guide-content">

              <div className="budget-guide-section">
                <h3>Budget Basics :</h3>

                <p>
                  Budgets define the scope of your quest and help
                  freelancers/agencies tailor their proposals.
                </p>
              </div>

              {/* BUDGET RANGE OPTIONS */}
              <div className="budget-guide-section">
                <h3>Budget Range Options :</h3>

                <ul>
                  <li>Fixed Price Projects</li>
                  <li>Hourly Rate Projects</li>
                  <li>Milestone-based Budgets</li>
                </ul>
              </div>

              {/* TIPS FOR CLIENTS */}
              <div className="budget-guide-section">
                <h3>Tips For Clients :</h3>

                <ul>
                  <li>Set realistic budgets based on project complexity.</li>
                  <li>Break large projects into milestones for better control.</li>
                  <li>Compare proposals to understand market rates.</li>
                </ul>
              </div>

            </div>

            {/* MODAL FOOTER */}
            <div className="budget-guide-footer">

              <button
                type="button"
                className="budget-guide-cancel"
                onClick={() => setIsBudgetGuideOpen(false)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="budget-guide-payout-button"
                onClick={handleGoToPayoutGuide}
              >
                Go to Payout Guide
              </button>

            </div>

          </div>
        </div>
      )}

    </DashboardLayout>
  );
}