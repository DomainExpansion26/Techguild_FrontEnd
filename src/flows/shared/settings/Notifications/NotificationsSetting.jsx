import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import { DashboardLayout, Cards, Toggle, Loader } from "@/Components";
import { showSnackbar } from "@/store";
import { useAuth } from "@/context/AuthContext";
import {
  notificationsApi,
  resolveNotificationUserType,
} from "@/services/api/modules/notificationsApi";
import "../settings.css";
import "./NotificationsSetting.css";

const INDIVIDUAL_SECTIONS = [
  {
    title: "Project & Work",
    items: [
      { label: "New project invites", desc: "When a client invites you to a project", email: true, push: true },
      { label: "Proposal accepted", desc: "When a client accepts your proposal", email: true, push: true },
      { label: "Project milestones", desc: "Reminders for upcoming deliverables", email: true, push: false },
      { label: "Contract signed", desc: "When a client signs a new contract", email: true, push: true },
    ],
  },
  {
    title: "Messages",
    items: [
      { label: "New messages", desc: "When someone sends you a message", email: false, push: true },
      { label: "Message mentions", desc: "When you are @mentioned", email: true, push: true },
    ],
  },
  {
    title: "Payments",
    items: [
      { label: "Payment received", desc: "When a payment is processed", email: true, push: true },
      { label: "Invoice reminders", desc: "7 and 1 day before invoice due", email: true, push: false },
      { label: "Payout status updates", desc: "When your payout is initiated or complete", email: true, push: true },
    ],
  },
  {
    title: "Reviews & Trust",
    items: [
      { label: "New review received", desc: "When a client leaves a review", email: true, push: true },
      { label: "Trust Points updates", desc: "When you earn or lose Trust Points", email: false, push: true },
    ],
  },
  {
    title: "Marketing",
    items: [
      { label: "Product updates & tips", desc: "New features and platform improvements", email: true, push: false },
      { label: "Weekly digest", desc: "Weekly summary of your account activity", email: true, push: false },
    ],
  },
];

const CLIENT_SECTIONS = [
  {
    title: "Project & Work",
    items: [
      { label: "Proposal accepted", desc: "When you accept a freelancer/agency proposal", email: true, push: true },
      { label: "Project milestones", desc: "Reminders for upcoming deliverables they need to review/approve", email: true, push: false },
      { label: "Contract signed", desc: "When a freelancer/agency signs the contract", email: true, push: true },
    ],
  },
  {
    title: "Messages",
    items: [
      { label: "New messages", desc: "When freelancer/agency sends updates", email: true, push: true },
      { label: "Message mentions", desc: "When Freelancers/agency are @mentioned in quest chat.", email: true, push: false },
    ],
  },
  {
    title: "Payments",
    items: [
      { label: "Payment Released Status", desc: "When funds are released from escrow to the freelancer/agency.", email: true, push: true },
      { label: "Upcoming Invoice Reminders", desc: "Get notified 7 days and 1 day before an invoice is due for payment", email: true, push: false },
      { label: "Invoice Payment Confirmation", desc: "Receive confirmation once you've successfully paid an invoice.", email: true, push: false },
    ],
  },
  {
    title: "Reviews & Trust",
    items: [
      { label: "New review received", desc: "When freelancer/agency reviews you.", email: true, push: true },
      { label: "Trust Points updates", desc: "When you earn or lose Trust Points", email: true, push: false },
    ],
  },
  {
    title: "Marketing",
    items: [
      { label: "Product updates & tips", desc: "New features and platform improvements", email: true, push: true },
      { label: "Weekly digest", desc: "Summary of project activity, milestones pending, payments made.", email: true, push: false },
    ],
  },
];

const AGENCY_SECTIONS = [
  {
    title: "Project & Work",
    items: [
      { label: "New project invites", desc: "When a client invites your agency to a project", email: true, push: true },
      { label: "Proposal accepted", desc: "When a client accepts your agency proposal", email: true, push: true },
      { label: "Project milestones", desc: "Reminders for upcoming team deliverables", email: true, push: false },
      { label: "Contract signed", desc: "When a client signs a new agency contract", email: true, push: true },
    ],
  },
  {
    title: "Messages",
    items: [
      { label: "New messages", desc: "When a client or team member sends you a message", email: true, push: true },
      { label: "Message mentions", desc: "When your agency is @mentioned in a project channel", email: true, push: true },
    ],
  },
  {
    title: "Payments",
    items: [
      { label: "Payment received", desc: "When a client milestone payment is released", email: true, push: true },
      { label: "Invoice reminders", desc: "7 and 1 day before a client invoice is due", email: true, push: false },
      { label: "Payout status updates", desc: "When your agency payout is initiated or complete", email: true, push: true },
    ],
  },
  {
    title: "Reviews & Trust",
    items: [
      { label: "New review received", desc: "When a client leaves a review for your agency", email: true, push: true },
      { label: "Trust Points updates", desc: "When your agency earns or loses Trust Points", email: false, push: true },
    ],
  },
  {
    title: "Marketing",
    items: [
      { label: "Product updates & tips", desc: "New features and platform improvements", email: true, push: false },
      { label: "Weekly digest", desc: "Weekly summary of your agency activity", email: true, push: false },
    ],
  },
];

const SECTIONS_BY_ROLE = {
  individual: INDIVIDUAL_SECTIONS,
  client: CLIENT_SECTIONS,
  agency: AGENCY_SECTIONS,
  admin: INDIVIDUAL_SECTIONS,
};

export default function Notifications() {
  const { pathname } = useLocation();
  const { role, user } = useAuth();
  const dispatch = useDispatch();
  const userType = resolveNotificationUserType({ role, user, pathname });
  const userKey = user?.id ?? user?._id ?? user?.email ?? "";
  const defaultSections = SECTIONS_BY_ROLE[userType] || INDIVIDUAL_SECTIONS;

  const [sections, setSections] = useState(() =>
    notificationsApi.getCachedNotificationSettings(userType, defaultSections)
  );
  const [loading, setLoading] = useState(() =>
    notificationsApi.canFetchNotificationSettingsFromApi(userType)
  );
  const sectionsRef = useRef(sections);

  useEffect(() => {
    sectionsRef.current = sections;
  }, [sections]);

  useEffect(() => {
    let active = true;
    const roleDefaults = SECTIONS_BY_ROLE[userType] || INDIVIDUAL_SECTIONS;
    const cached = notificationsApi.getCachedNotificationSettings(userType, roleDefaults);
    sectionsRef.current = cached;
    setSections(cached);

    if (!notificationsApi.canFetchNotificationSettingsFromApi(userType)) {
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    notificationsApi
      .fetchNotificationSettings({ userType, defaultSections: roleDefaults })
      .then((res) => {
        if (active && Array.isArray(res?.sections)) {
          sectionsRef.current = res.sections;
          setSections(res.sections);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userType, userKey]);

  const handleToggle = async (sectionIdx, itemIdx, type) => {
    const prev = sectionsRef.current;
    const next = prev.map((section, sIdx) =>
      sIdx !== sectionIdx
        ? section
        : {
            ...section,
            items: section.items.map((item, iIdx) =>
              iIdx !== itemIdx ? item : { ...item, [type]: !item[type] }
            ),
          }
    );
    sectionsRef.current = next;
    setSections(next);
    try {
      await notificationsApi.updateNotificationSettings({ userType, sections: next });
    } catch (err) {
      sectionsRef.current = prev;
      setSections(prev);
      const status = err?.status || err?.response?.status;
      const rawMsg = err?.response?.data?.errors?.[0]?.message || err?.response?.data?.message || err?.message || "";
      const message =
        status === 404 || status === 405 || status === 501 || (status === 422 && /unexpected property/i.test(rawMsg))
          ? "This setting is not integrated on the server yet."
          : err?.response?.data?.errors?.[0]?.message || err?.response?.data?.message || "Unable to update notification settings. Please try again.";
      dispatch(showSnackbar({ message, type: "error" }));
    }
  };

  if (loading) {
    return (
      <DashboardLayout containerClass="settings-layout-collapsed-nav notifications-layout">
        <div className="settings-scroll-area" style={{ display: "flex", flexDirection: "column" }}>
          <div className="settings-container notifications-settings-container" style={{ flex: 1, display: "flex", flexDirection: "column", width: "100%" }}>
            <Cards variant="base" className="settings-section notifications-settings-section" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Loader />
            </Cards>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout containerClass="settings-layout-collapsed-nav notifications-layout">
      <div className="settings-scroll-area">
        <div className="settings-container notifications-settings-container">
          {/* Header */}
          <div className="settings-header">
            <h1 className="settings-page-title">Notifications</h1>
            <p className="settings-page-subtitle">
              Choose what you get notified about and how.
            </p>
          </div>

          {/* Cards Loop */}
          {sections.map((section, sIdx) => (
            <Cards
              variant="base"
              key={section.title}
              className="settings-section notifications-settings-section"
              padding="24px 28px"
            >
              {/* Section title + Email/Push column headers on the same row */}
              <div className="settings-section-header notifications-card-header">
                <h2 className="settings-section-title">{section.title}</h2>
                <div className="notifications-toggle-group">
                  <span className="notifications-col-label">Email</span>
                  <span className="notifications-col-label">Push</span>
                </div>
              </div>

              {/* Items List */}
              <div className="settings-list-container">
                {section.items.map((item, iIdx) => (
                  <div
                    key={item.label}
                    className="notifications-list-item settings-list-item"
                  >
                    <div>
                      <div className="notifications-item-title">{item.label}</div>
                      <div className="notifications-item-desc">{item.desc}</div>
                    </div>

                    {/* Toggle Row — 80px centered cells, same pitch as headers */}
                    <div className="notifications-toggle-group">
                      <div className="notifications-toggle-cell">
                        <Toggle
                          active={item.email}
                          onClick={() => handleToggle(sIdx, iIdx, "email")}
                        />
                      </div>
                      <div className="notifications-toggle-cell">
                        <Toggle
                          active={item.push}
                          onClick={() => handleToggle(sIdx, iIdx, "push")}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Cards>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}