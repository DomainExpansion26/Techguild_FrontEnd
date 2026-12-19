// 9-11-2026
import React from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout, Cards } from "@/Components";
import Icon from "@/Components/icons/Icon";
import "./reviews.css";
import { COLORS } from "@/constants";

export default function Reviews() {
  const navigate = useNavigate();

  return (
    <DashboardLayout>
      <div className="dashboard-content d-flex align-items-center justify-content-center p-4" style={{ width: "100%", flex: 1, minHeight: 0, overflowY: "auto" }}>
        <Cards className="text-center p-5" style={{ maxWidth: "480px" }}>
          <div className="mb-3 d-inline-flex p-3 rounded-circle bg-warning-subtle text-warning">
            <Icon name="Star" size={32} />
          </div>
          <h2 style={{ fontSize: "20px", color: COLORS.blackSoft, fontWeight: "700", marginBottom: "8px" }}>
            Client Reviews & Ratings
          </h2>
          <p style={{ fontSize: "14px", color: COLORS.gray500, lineHeight: "1.6", marginBottom: "24px" }}>
            You have not received any client feedback yet. Deliver milestones on your active contracts to start collecting reviews and building your guild reputation.
          </p>
          <button
            type="button"
            className="btn btn-primary px-4 py-2 rounded-3 fw-medium"
            style={{ backgroundColor: COLORS.brandBlue, border: "none" }}
            onClick={() => navigate("/quest-board")}
          >
            Explore Quests & Projects →
          </button>
        </Cards>
      </div>
    </DashboardLayout>
  );
}

