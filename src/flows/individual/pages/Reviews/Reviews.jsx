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
      <div className="dashboard-content d-flex align-items-center justify-content-center p-4 tg-s-g6p33d">
        <Cards className="text-center p-5 tg-s-etqjwy">
          <div className="mb-3 d-inline-flex p-3 rounded-circle bg-warning-subtle text-warning">
            <Icon name="Star" size={32} />
          </div>
          <h2 className="tg-s-19zk2l">
            Client Reviews & Ratings
          </h2>
          <p className="tg-s-mykidt">
            You have not received any client feedback yet. Deliver milestones on your active contracts to start collecting reviews and building your guild reputation.
          </p>
          <button
            type="button"
            className="btn btn-primary px-4 py-2 rounded-3 fw-medium tg-s-rim148"

            onClick={() => navigate("/quest-board")}
          >
            Explore Quests & Projects →
          </button>
        </Cards>
      </div>
    </DashboardLayout>
  );
}

