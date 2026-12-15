import React, { useState } from "react";
import { BarChart3, Building2, ChevronRight, ShieldCheck, UserRound, Users } from "lucide-react";
import { DashboardLayout, Cards } from "@/Components";
import IndividualVerificationFlow from "./IndividualVerificationFlow";
import BusinessVerificationFlow from "./BusinessVerification";
import "./VerificationHub.css";

/* Verification type selector ("Get Verified on TechGuild") */
const VERIFICATION_TYPES = [
  {
    id: "business",
    title: "I'm a Business",
    description: "Verify your business to build credibility and attract top talent.",
    Icon: Building2,
  },
  {
    id: "individual",
    title: "I'm an Individual",
    description: "Verify your identity to get started and hire with confidence.",
    Icon: UserRound,
  },
];

const TYPE_PAGE_FEATURES = [
  { title: "Build Trust", description: "Verified clients are more trusted.", Icon: ShieldCheck },
  { title: "Higher Visibility", description: "Get noticed by top freelancers.", Icon: BarChart3 },
  { title: "A Safer Community", description: "Helps us keep TechGuild secure.", Icon: Users },
];
 
// Dummy status values keep this hub independent of backend availability.\n

export default function VerificationHub() {
  const [userType, setUserType] = useState(null);
  const [individualStatus] = useState(null);
  const [businessStatus] = useState(null);

  const activeType = userType;

  const renderContent = () => {
    if (activeType === "business") {
      return <BusinessVerificationFlow status={businessStatus} onExit={() => setUserType(null)} />;
    }
    if (activeType === "individual") {
      return <IndividualVerificationFlow status={individualStatus} />;
    }
    return <VerificationTypePage onSelect={setUserType} />;
  };

  return <DashboardLayout>{renderContent()}</DashboardLayout>;
}

const VerificationTypePage = ({ onSelect }) => (
  <Cards
    variant="base"
    width="100%"
    height="auto"
    radius="8px"
    padding="45px"
    bg="#F6F7FC"
    shadow="none"
    className="bv-choose-card"
  >
    <div className="bv-choose-content">
      <h1 className="bv-choose-title">Get Verified on TechGuild</h1>

      <p className="bv-choose-description">
        Verification helps build trust, keeps the community safe, and unlocks
        more opportunities.
      </p>

      <div className="bv-choose-grid">
        {VERIFICATION_TYPES.map(({ id, title, description, Icon }) => (
          <button
            key={id}
            type="button"
            className="bv-choose-option"
            onClick={() => onSelect(id)}
          >
            <span className="bv-choose-icon">
              <Icon size={22} strokeWidth={1.6} />
            </span>

            <span className="bv-choose-option-head">
              <span className="bv-choose-option-title">{title}</span>
              <ChevronRight size={16} strokeWidth={1.8} aria-hidden="true" />
            </span>

            <span className="bv-choose-option-description">{description}</span>
          </button>
        ))}
      </div>

      <ul className="bv-choose-features">
        {TYPE_PAGE_FEATURES.map(({ title, description, Icon }) => (
          <li className="bv-choose-feature" key={title}>
            <span className="bv-choose-feature-icon">
              <Icon size={17} strokeWidth={1.6} />
            </span>
            <span className="bv-choose-feature-title">{title}</span>
            <span className="bv-choose-feature-text">{description}</span>
          </li>
        ))}
      </ul>
    </div>
  </Cards>
);

