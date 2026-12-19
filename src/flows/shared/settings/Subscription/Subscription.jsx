import React, { useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  Accordion,
  AccordionItem,
  Cards,
  DashboardLayout,
  Popup,
  PrimaryButton,
  SecondaryButton,
} from "@/Components";
import Icon from "@/Components/icons/Icon";
import { useAuth } from "@/context/AuthContext";
import { showSnackbar } from "@/store";
import {
  ADDONS_LIST,
  ADVANCED_PLAN,
  BASIC_PLAN,
  BILLING_CYCLES,
  FEATURE_COMPARISON_GROUPS,
  HERO_BENEFITS,
  SUBSCRIPTION_FAQS,
} from "./subscriptionData";
import {
  requestAddonToggle,
  requestPlanUpgrade,
} from "./subscriptionService";
import "./Subscription.css";
import { COLORS } from "@/constants";

function formatInr(amount) {
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

export default function Subscription() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { role } = useAuth();
  const plansSectionRef = useRef(null);

  const [billingCycle, setBillingCycle] = useState(BILLING_CYCLES.MONTHLY);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [openFaqIds, setOpenFaqIds] = useState(() => new Set());
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [submittingUpgrade, setSubmittingUpgrade] = useState(false);

  const isYearly = billingCycle === BILLING_CYCLES.YEARLY;
  const isClientFlow =
    role === "client" ||
    role === "Client" ||
    location.pathname.startsWith("/client");

  const advancedDisplayPrice = isYearly
    ? ADVANCED_PLAN.yearlyMonthlyPrice
    : ADVANCED_PLAN.monthlyPrice;

  const selectedAddonObjects = useMemo(
    () => ADDONS_LIST.filter((addon) => selectedAddons.includes(addon.id)),
    [selectedAddons]
  );

  const addonsMonthlyTotal = useMemo(
    () =>
      selectedAddonObjects.reduce(
        (sum, addon) =>
          sum + (isYearly ? addon.yearlyMonthlyPrice : addon.monthlyPrice),
        0
      ),
    [selectedAddonObjects, isYearly]
  );

  const leftFaqs = useMemo(
    () => SUBSCRIPTION_FAQS.filter((faq) => faq.column === "left"),
    []
  );
  const rightFaqs = useMemo(
    () => SUBSCRIPTION_FAQS.filter((faq) => faq.column === "right"),
    []
  );

  const handleToggleAddon = async (addon) => {
    const isAdded = selectedAddons.includes(addon.id);
    const nextAdded = !isAdded;

    setSelectedAddons((prev) =>
      nextAdded ? [...prev, addon.id] : prev.filter((id) => id !== addon.id)
    );

    await requestAddonToggle({
      addonId: addon.id,
      added: nextAdded,
      billingCycle,
    });

    dispatch(
      showSnackbar({
        message: nextAdded
          ? `${addon.name} added to your selection.`
          : `${addon.name} removed from your selection.`,
        type: "info",
      })
    );
  };

  const handleToggleFaq = (faqId) => {
    setOpenFaqIds((prev) => {
      const next = new Set(prev);
      if (next.has(faqId)) {
        next.delete(faqId);
      } else {
        next.add(faqId);
      }
      return next;
    });
  };

  const handleConfirmUpgradePreview = async () => {
    setSubmittingUpgrade(true);
    try {
      const result = await requestPlanUpgrade({
        planId: ADVANCED_PLAN.id,
        billingCycle,
        selectedAddonIds: selectedAddons,
      });

      setUpgradeModalOpen(false);
      dispatch(
        showSnackbar({
          message: result.message,
          type: "info",
        })
      );
    } finally {
      setSubmittingUpgrade(false);
    }
  };

  const handleGetStartedFree = () => {
    plansSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    dispatch(
      showSnackbar({
        message:
          "You are currently on the Basic (Free) plan. Upgrade or pick add-ons anytime.",
        type: "info",
      })
    );
  };

  const renderComparisonCell = (cell) => {
    if (cell.type === "included") {
      return (
        <span className="sub-table-status sub-table-status--included" aria-label="Included">
          <Icon name="Check" size={16} color={COLORS.emerald} strokeWidth={2.5} />
        </span>
      );
    }

    if (cell.type === "highlight") {
      return (
        <span className="sub-table-highlight">
          <Icon name="Star" size={14} color={COLORS.blue} fill={COLORS.blue} strokeWidth={1.75} />
          <span>{cell.label}</span>
        </span>
      );
    }

    if (cell.type === "text") {
      return <span className="sub-table-text-val">{cell.label}</span>;
    }

    return (
      <span className="sub-table-status sub-table-status--excluded" aria-label="Not included">
        <Icon name="Minus" size={14} color={COLORS.slate400} strokeWidth={2} />
      </span>
    );
  };

  return (
    <DashboardLayout>
      <div className="sub-scroll-area">
        <div className="sub-container">
          {/* Page Header */}
          <div className="sub-page-header">
            <h1 className="sub-page-title">Subscription</h1>
            <SecondaryButton
              className="sub-help-btn"
              icon={<Icon name="HelpCircle" size={16} color={COLORS.slate600} strokeWidth={2} />}
              iconPosition="left"
              onClick={() => setHelpModalOpen(true)}
            >
              Need Help ? Contact us
            </SecondaryButton>
          </div>

          {/* Hero Intro Banner */}
          <Cards variant="base" className="sub-hero-card" padding="0">
            <div className="sub-hero-inner">
              <div className="sub-hero-copy">
                <h2 className="sub-hero-heading">
                  Unlock more opportunities
                  <br />
                  and grow your freelance career
                </h2>
                <p className="sub-hero-desc">
                  Get access to powerful AI tools, higher visibility, personalized
                  recommendations and advanced features designed to help you get more
                  projects and work more efficiently.
                </p>
              </div>

              <div className="sub-hero-visual" aria-hidden="true">
                <div className="sub-hero-pills">
                  {HERO_BENEFITS.map((benefit) => (
                    <span
                      key={benefit.id}
                      className={`sub-benefit-pill sub-benefit-pill--${benefit.tone}`}
                    >
                      <Icon name={benefit.icon} size={13} color="currentColor" strokeWidth={2.2} />
                      <span>{benefit.label}</span>
                    </span>
                  ))}
                </div>

                <div className="sub-hero-mini-chart">
                  <div className="sub-mini-chart-header">
                    <span className="sub-mini-dot" />
                    <span className="sub-mini-line-bar" />
                  </div>
                  <svg
                    viewBox="0 0 120 48"
                    className="sub-mini-chart-svg"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <linearGradient id="subChartFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M4 40 C24 37, 36 28, 54 27 C72 26, 88 15, 116 6 L116 46 L4 46 Z"
                      fill="url(#subChartFill)"
                    />
                    <path
                      d="M4 40 C24 37, 36 28, 54 27 C72 26, 88 15, 116 6"
                      stroke={COLORS.blue}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <circle cx="114" cy="7" r="3" fill={COLORS.blue} />
                  </svg>
                </div>
              </div>
            </div>
          </Cards>

          {/* Billing Period Selector */}
          <div className="sub-billing-row" ref={plansSectionRef}>
            <div className="sub-billing-toggle" role="tablist" aria-label="Billing cycle">
              <button
                type="button"
                role="tab"
                aria-selected={!isYearly}
                className={`sub-billing-tab ${!isYearly ? "is-active" : ""}`}
                onClick={() => setBillingCycle(BILLING_CYCLES.MONTHLY)}
              >
                Monthly
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isYearly}
                className={`sub-billing-tab ${isYearly ? "is-active" : ""}`}
                onClick={() => setBillingCycle(BILLING_CYCLES.YEARLY)}
              >
                Yearly
              </button>
              <span className="sub-savings-badge">Save up to 20%</span>
            </div>
          </div>

          {/* 3-Column Plans & Add-ons Grid */}
          <div className="sub-plans-grid">
            {/* Basic Plan Card */}
            <Cards variant="base" className="sub-plan-card" padding="0">
              <div className="sub-card-inner">
                <div className="sub-plan-top">
                  <span className="sub-plan-icon sub-plan-icon--basic">
                    <Icon name={BASIC_PLAN.icon} size={18} color={COLORS.blue} strokeWidth={2} />
                  </span>
                  <Cards.Badge className="sub-badge sub-badge--current">
                    {BASIC_PLAN.badge}
                  </Cards.Badge>
                </div>

                <div className="sub-plan-heading-block">
                  <h3 className="sub-plan-name">{BASIC_PLAN.name}</h3>
                  <p className="sub-plan-desc">{BASIC_PLAN.description}</p>
                </div>

                <div className="sub-plan-price-row">
                  <span className="sub-plan-price">{formatInr(BASIC_PLAN.monthlyPrice)}</span>
                  <span className="sub-plan-period">/month</span>
                </div>
                {isYearly && (
                  <p className="sub-plan-billing-note">Free forever — no billing required</p>
                )}

                <ul className="sub-feature-list">
                  {BASIC_PLAN.features.map((feature) => (
                    <li key={feature} className="sub-feature-item">
                      <span className="sub-feature-check" aria-hidden="true">
                        <Icon name="Check" size={12} color={COLORS.white} strokeWidth={3} />
                      </span>
                      <span className="sub-feature-title">{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="sub-plan-footer">
                  <SecondaryButton className="sub-current-plan-btn" disabled>
                    {BASIC_PLAN.ctaLabel}
                  </SecondaryButton>
                </div>
              </div>
            </Cards>

            {/* Advanced Plan Card */}
            <Cards variant="base" className="sub-plan-card sub-plan-card--featured" padding="0">
              <div className="sub-card-inner">
                <div className="sub-plan-top">
                  <span className="sub-plan-icon sub-plan-icon--advanced">
                    <Icon name={ADVANCED_PLAN.icon} size={18} color={COLORS.brandBlue} strokeWidth={2} />
                  </span>
                  <Cards.Badge className="sub-badge sub-badge--popular">
                    {ADVANCED_PLAN.badge}
                  </Cards.Badge>
                </div>

                <div className="sub-plan-heading-block">
                  <h3 className="sub-plan-name">{ADVANCED_PLAN.name}</h3>
                  <p className="sub-plan-desc">{ADVANCED_PLAN.description}</p>
                </div>

                <div className="sub-plan-price-row">
                  <span className="sub-plan-price">{formatInr(advancedDisplayPrice)}</span>
                  <span className="sub-plan-period">/month</span>
                  {isYearly && (
                    <span className="sub-original-price">
                      {formatInr(ADVANCED_PLAN.monthlyPrice)}
                    </span>
                  )}
                </div>
                {isYearly && (
                  <p className="sub-plan-billing-note sub-plan-billing-note--highlight">
                    Billed {formatInr(ADVANCED_PLAN.yearlyTotalPrice)}/year (Save 20%)
                  </p>
                )}

                <ul className="sub-feature-list sub-feature-list--detailed">
                  {ADVANCED_PLAN.features.map((feature) => (
                    <li key={feature.title} className="sub-feature-item sub-feature-item--detailed">
                      <span className="sub-feature-check" aria-hidden="true">
                        <Icon name="Check" size={12} color={COLORS.white} strokeWidth={3} />
                      </span>
                      <div className="sub-feature-copy">
                        <div className="sub-feature-title-row">
                          <span className="sub-feature-title">{feature.title}</span>
                          {feature.aiTag && <span className="sub-ai-pill">AI</span>}
                        </div>
                        <p className="sub-feature-sub">{feature.description}</p>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="sub-plan-footer">
                  <PrimaryButton
                    className="sub-upgrade-btn"
                    icon={<Icon name="ArrowRight" size={16} color={COLORS.white} strokeWidth={2.2} />}
                    iconPosition="right"
                    onClick={() => setUpgradeModalOpen(true)}
                  >
                    {ADVANCED_PLAN.ctaLabel}
                  </PrimaryButton>
                </div>
              </div>
            </Cards>

            {/* Add-ons Card */}
            <Cards variant="base" className="sub-plan-card sub-addons-card" padding="0">
              <div className="sub-card-inner">
                <div className="sub-plan-top">
                  <span className="sub-plan-icon sub-plan-icon--addons">
                    <Icon name="Sparkles" size={18} color={COLORS.amberDark} strokeWidth={2} />
                  </span>
                </div>

                <div className="sub-plan-heading-block">
                  <h3 className="sub-plan-name">Add-ons</h3>
                  <p className="sub-plan-desc">Get extra features as per your needs</p>
                  <p className="sub-addons-subnote">
                    Purchase individual features without upgrading your plan.
                  </p>
                </div>

                <div className="sub-addons-list">
                  {ADDONS_LIST.map((addon) => {
                    const isAdded = selectedAddons.includes(addon.id);
                    const price = isYearly ? addon.yearlyMonthlyPrice : addon.monthlyPrice;

                    return (
                      <div
                        key={addon.id}
                        className={`sub-addon-item ${isAdded ? "is-added" : ""}`}
                      >
                        <div className="sub-addon-left">
                          <span className={`sub-addon-icon sub-addon-icon--${addon.tone}`}>
                            <Icon name={addon.icon} size={15} color="currentColor" strokeWidth={2} />
                          </span>
                          <div className="sub-addon-info">
                            <div className="sub-addon-title-row">
                              <span className="sub-addon-name">{addon.name}</span>
                              {addon.aiTag && <span className="sub-ai-pill">AI</span>}
                            </div>
                            <p className="sub-addon-desc">{addon.description}</p>
                          </div>
                        </div>

                        <div className="sub-addon-right">
                          <div className="sub-addon-price">
                            <strong>{formatInr(price)}</strong>
                            <span>/month</span>
                          </div>
                          <SecondaryButton
                            className={`sub-addon-btn ${isAdded ? "is-added" : ""}`}
                            icon={
                              isAdded ? (
                                <Icon name="Check" size={13} color={COLORS.white} strokeWidth={2.5} />
                              ) : null
                            }
                            iconPosition="left"
                            onClick={() => handleToggleAddon(addon)}
                          >
                            {isAdded ? "Added" : "Add"}
                          </SecondaryButton>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {selectedAddonObjects.length > 0 && (
                  <div className="sub-addons-summary">
                    <span>
                      {selectedAddonObjects.length}{" "}
                      {selectedAddonObjects.length === 1 ? "add-on" : "add-ons"} selected (
                      {formatInr(addonsMonthlyTotal)}/month)
                    </span>
                    <button
                      type="button"
                      className="sub-addons-clear-btn"
                      onClick={() => setSelectedAddons([])}
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>
            </Cards>
          </div>

          {/* Compare Plan Features */}
          <section className="sub-section" aria-labelledby="compare-features-heading">
            <div className="sub-compare-header">
              <div>
                <h2 id="compare-features-heading" className="sub-section-title">
                  Compare Plan Features
                </h2>
                <p className="sub-section-subtitle">
                  See what&apos;s included in each plan and choose the right one for you
                </p>
              </div>

              <div className="sub-compare-legend">
                <span className="sub-legend-item">
                  <Icon name="Check" size={14} color={COLORS.emerald} strokeWidth={2.5} />
                  <span>Included</span>
                </span>
                <span className="sub-legend-item">
                  <Icon name="Minus" size={14} color={COLORS.slate400} strokeWidth={2} />
                  <span>Not included</span>
                </span>
                <span className="sub-legend-item">
                  <Icon name="Star" size={14} color={COLORS.blue} fill={COLORS.blue} strokeWidth={1.75} />
                  <span>Advanced / Higher limits</span>
                </span>
              </div>
            </div>

            <Cards variant="base" className="sub-compare-card" padding="0">
              <div className="sub-table-responsive">
                <table className="sub-compare-table">
                  <thead>
                    <tr>
                      <th scope="col" className="sub-col-category">
                        Feature Category
                      </th>
                      <th scope="col" className="sub-col-feature">
                        Feature
                      </th>
                      <th scope="col" className="sub-col-plan">
                        <div className="sub-th-plan">
                          <span className="sub-th-plan-name">Basic</span>
                          <span className="sub-th-plan-price">
                            {formatInr(BASIC_PLAN.monthlyPrice)} / month
                          </span>
                        </div>
                      </th>
                      <th scope="col" className="sub-col-plan">
                        <div className="sub-th-plan">
                          <span className="sub-th-plan-name">Advanced</span>
                          <span className="sub-th-plan-price">
                            {formatInr(advancedDisplayPrice)} / month
                          </span>
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {FEATURE_COMPARISON_GROUPS.map((group) =>
                      group.rows.map((row, rowIndex) => (
                        <tr
                          key={`${group.category}-${row.feature}`}
                          className={rowIndex === 0 ? "sub-group-start" : ""}
                        >
                          {rowIndex === 0 && (
                            <td
                              rowSpan={group.rows.length}
                              className="sub-category-cell"
                            >
                              <div className="sub-category-label">
                                <span
                                  className={`sub-category-icon sub-category-icon--${group.tone}`}
                                >
                                  <Icon
                                    name={group.icon}
                                    size={15}
                                    color="currentColor"
                                    strokeWidth={2}
                                  />
                                </span>
                                <span>{group.category}</span>
                              </div>
                            </td>
                          )}
                          <td className="sub-feature-cell">{row.feature}</td>
                          <td className="sub-plan-cell">
                            {renderComparisonCell(row.basic)}
                          </td>
                          <td className="sub-plan-cell">
                            {renderComparisonCell(row.advanced)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Cards>
          </section>

          {/* Frequently Asked Questions */}
          <section className="sub-section" aria-labelledby="faq-heading">
            <h2 id="faq-heading" className="sub-section-title sub-faq-heading">
              Frequently Asked Questions
            </h2>

            <div className="sub-faq-grid">
              <Accordion className="sub-faq-col">
                {leftFaqs.map((faq) => (
                  <AccordionItem
                    key={faq.id}
                    id={faq.id}
                    question={faq.question}
                    answer={faq.answer}
                    isOpen={openFaqIds.has(faq.id)}
                    onToggle={() => handleToggleFaq(faq.id)}
                  />
                ))}
              </Accordion>

              <Accordion className="sub-faq-col">
                {rightFaqs.map((faq) => (
                  <AccordionItem
                    key={faq.id}
                    id={faq.id}
                    question={faq.question}
                    answer={faq.answer}
                    isOpen={openFaqIds.has(faq.id)}
                    onToggle={() => handleToggleFaq(faq.id)}
                  />
                ))}
              </Accordion>
            </div>
          </section>

          {/* Bottom Call-to-Action Banner */}
          <Cards variant="base" className="sub-bottom-cta" padding="0">
            <div className="sub-bottom-cta-inner">
              <div className="sub-bottom-cta-left">
                <span className="sub-gift-icon" aria-hidden="true">
                  <Icon name="Gift" size={22} color={COLORS.brandBlue} strokeWidth={2} />
                </span>
                <div>
                  <h3 className="sub-bottom-cta-title">
                    Not sure which plan is right for you?
                  </h3>
                  <p className="sub-bottom-cta-desc">
                    Start with the free plan and upgrade anytime. You can also add
                    specific features later.
                  </p>
                </div>
              </div>

              <PrimaryButton
                className="sub-cta-btn"
                icon={<Icon name="ArrowRight" size={16} color={COLORS.white} strokeWidth={2.2} />}
                iconPosition="right"
                onClick={handleGetStartedFree}
              >
                Get Started for Free
              </PrimaryButton>
            </div>
          </Cards>
        </div>
      </div>

      {/* Upgrade Plan Preview Modal */}
      <Popup
        open={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        title="Upgrade to Advanced"
        subtitle={
          isYearly
            ? `Yearly billing (${formatInr(ADVANCED_PLAN.yearlyTotalPrice)}/year)`
            : `Monthly billing (${formatInr(ADVANCED_PLAN.monthlyPrice)}/month)`
        }
        icon={
          <span className="sub-modal-icon">
            <Icon name="Crown" size={26} color={COLORS.brandBlue} strokeWidth={2} />
          </span>
        }
        footer={
          <div className="sub-modal-actions">
            <SecondaryButton onClick={() => setUpgradeModalOpen(false)}>
              Cancel
            </SecondaryButton>
            <PrimaryButton
              onClick={handleConfirmUpgradePreview}
              disabled={submittingUpgrade}
            >
              {submittingUpgrade ? "Checking..." : "Continue"}
            </PrimaryButton>
          </div>
        }
      >
        <div className="sub-modal-body">
          <div className="sub-modal-summary">
            <div className="sub-modal-row">
              <span>Advanced Plan ({isYearly ? "Yearly" : "Monthly"})</span>
              <strong>
                {formatInr(advancedDisplayPrice)}/month
              </strong>
            </div>

            {selectedAddonObjects.length > 0 && (
              <div className="sub-modal-row">
                <span>Selected Add-ons ({selectedAddonObjects.length})</span>
                <strong>{formatInr(addonsMonthlyTotal)}/month</strong>
              </div>
            )}

            <div className="sub-modal-divider" />

            <div className="sub-modal-row sub-modal-total">
              <span>Estimated Total</span>
              <strong>
                {formatInr(advancedDisplayPrice + addonsMonthlyTotal)}/month
              </strong>
            </div>
          </div>

          <p className="sub-modal-notice">
            Online subscription checkout is not connected to a payment gateway in
            this environment yet. Continuing will log your plan preview without
            charging your account.
          </p>
        </div>
      </Popup>

      {/* Help / Contact Us Modal */}
      <Popup
        open={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
        title="Need Help with Subscription?"
        subtitle="Our support team can help you pick the right plan or answer billing questions."
        icon={
          <span className="sub-modal-icon">
            <Icon name="HelpCircle" size={26} color={COLORS.brandBlue} strokeWidth={2} />
          </span>
        }
        footer={
          <div className="sub-modal-actions">
            <SecondaryButton onClick={() => setHelpModalOpen(false)}>
              Close
            </SecondaryButton>
            <PrimaryButton
              onClick={() => {
                setHelpModalOpen(false);
                navigate(isClientFlow ? "/client-help-support" : "/help-support");
              }}
            >
              Visit Help &amp; Support
            </PrimaryButton>
          </div>
        }
      >
        <div className="sub-modal-body">
          <div className="sub-help-contact-box">
            <div className="sub-help-contact-row">
              <Icon name="Mail" size={18} color={COLORS.brandBlue} />
              <div>
                <div className="sub-help-contact-label">Email Support</div>
                <a
                  href="mailto:support@techguild.dev"
                  className="sub-help-contact-link"
                >
                  support@techguild.dev
                </a>
              </div>
            </div>
            <div className="sub-help-contact-row">
              <Icon name="Clock" size={18} color={COLORS.brandBlue} />
              <div>
                <div className="sub-help-contact-label">Support Hours</div>
                <div className="sub-help-contact-text">
                  Mon – Fri, 9:00 AM – 6:00 PM IST
                </div>
              </div>
            </div>
          </div>
        </div>
      </Popup>
    </DashboardLayout>
  );
}
