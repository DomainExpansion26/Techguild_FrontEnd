import React, { useState, useRef } from "react";
import { DashboardLayout, Cards } from "@/Components";
import Icon from "@/Components/icons/Icon";
import PrimaryButton from "@/Components/Button/Primarybutton";
import "./HelpSupport.css";
import { Car } from "lucide-react";
import EmptyState from "@/Components/feedback/EmptyState";
import { COLORS } from "@/constants";


export default function HelpSupport() {
  const [openFaq, setOpenFaq] = useState(null);
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [ticketData, setTicketData] = useState({});
  const [rating, setRating] = useState(3);
const [feedback, setFeedback] = useState("");


  const handleSendTicket = (e) => {
    e.preventDefault();

    console.log(" SUPPORT TICKET");
    console.log("Subject:", ticketData.subject);
    console.log("Description:", ticketData.description);

    console.log("File attached:", !!ticketData.attachment);
    console.log("File details:", ticketData.attachment || "No file attached");
    console.log("Complete ticket data:", ticketData);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];

    if (file) {
      setTicketData((prev) => ({
        ...prev,
        attachment: file,
      }));
    }
  };

  const handleRemoveFile = () => {
    setTicketData((prev) => ({
      ...prev,
      attachment: null,
    }));

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFeedbackSubmit = (e) => {
  e.preventDefault();

  console.log("Feedback:", {
    rating,
    feedback,
  });
};


  const faqs = [
    { q: "How do I post a new Quest or contract?", a: "Navigate to Quest Board from the navigation menu and click '+ Post a New Quest'. Specify the budget, required tech stack, and deliverable deadlines." },
    { q: "How does the milestone escrow system work?", a: "When you accept a freelancer or agency proposal, the milestone funds are safely locked in platform escrow. Funds are released only after you review and approve the submitted deliverables." },
    { q: "How do I verify my company credentials?", a: "Visit the Verification Hub and upload your business registration documents, Certificate of Incorporation, or GST/Tax identification." },
    { q: "What should I do if a deliverable needs revisions?", a: "On the Active Quests workroom, click 'Request Revision' on the milestone submission to send feedback directly to the freelancer." },
  ];

  const supportTickets = [
  { id: 1, ticketNo: "12345", subject: "Payment Issue", status: "Resolved" },
  { id: 2, ticketNo: "12345", subject: "Account Verification", status: "Pending" },
  { id: 3, ticketNo: "12345", subject: "Project Delay", status: "Closed" },
];

const handleViewTicket = (ticket) => {
  console.log("Viewing support ticket:", ticket);
};

  return (
    <DashboardLayout>
      <div className="help-support-page">
        <div className="div">
          <h1 className="help-support-heading">
          Help &amp; Support
        </h1>

        <p className="help-support-subtitle">
          We're here to assist you. How can we help you today?
        </p>
        </div>
        
        {/* Contact Support */}
        <div  className="contact-support-section"> 
        <Cards padding="28px">
          <h2 className="contact-support-title">
            Contact Support
          </h2>
          <form
            className="support-form"
            onSubmit={handleSendTicket}
          >
            <div className="support-form-row">
              <label htmlFor="subject" className="support-form-label">
                Subject
              </label>

              <div className="support-form-field">
                <input
                  type="text"
                  id="subject"
                  name="subject"
                  className="support-form-control support-subject-input"
                  placeholder="lorem epsum..."
                  required
                  onChange={(e) => setTicketData({ ...ticketData, subject: e.target.value })}
                />
              </div>
            </div>

            <div className="support-form-row">
              <label
                htmlFor="description"
                className="support-form-label"
              >
                Description
              </label>

              <div className="support-form-field">
                <textarea
                  id="description"
                  name="description"
                  className="support-form-control support-description-input"
                  placeholder="lorem epsum..."
                  required
                  onChange={(e) => setTicketData({ ...ticketData, description: e.target.value })}
                />
              </div>
            </div>
            <div className="support-form-row">
              <label htmlFor="attachment" className="support-form-label">
                Attach File
              </label>

              <div className="support-attachment-control">
                <input
                  ref={fileInputRef}
                  type="file"
                  id="attachment"
                  className="support-hidden-file-input"
                  onChange={handleFileChange}
                />

                <button
                  type="button"
                  className="support-attach-button"
                  onClick={() => fileInputRef.current?.click()}
                  title={ticketData.attachment?.name || "Attach File"}
                >
                  {!ticketData.attachment ? (
                    <>
                      <span className="support-attach-plus">+</span>
                      Attach File
                    </>
                  ) : (
                    <span className="support-selected-file">
                      {ticketData.attachment.name}
                    </span>
                  )}
                </button>



                <button
                  type="button"
                  className="support-remove-button"
                  disabled={!ticketData.attachment}
                  onClick={handleRemoveFile}
                >
                  Remove
                </button>
              </div>
            </div>

            <div className="support-submit-row">
              <div className="support-submit-wrapper">
                <PrimaryButton
                  type="submit"
                  text="Send Ticket"
                  className="btn btn-primary"
                />
              </div>
            </div>
          </form>
        </Cards>

        {/* Frequently Asked Questions */}
       
<Cards padding="28px">
  <h2 className="faq-heading">
    Frequently Asked Questions
  </h2>

  <div className="faq-list">
    {[
      {
        q: "How Do I Make A Payment?",
        a: "You can make a payment from your project dashboard. Open the active project, select the payment option, and follow the instructions to complete your transaction.",
      },
      {
        q: "How to manage my project?",
        a: "Visit your project dashboard to track progress, review milestones, communicate with your team, and manage project deadlines.",
      },
      {
        q: "How Do I verify my account?",
        a: "Go to your account settings and open the verification section. Follow the instructions to submit the required information and documents.",
      },
      {
        q: "Billing & Subscription help?",
        a: "You can review your current subscription, billing history, and payment details in the billing section of your account settings.",
      },
    ].map((faq, idx) => (
      <div className="faq-item" key={idx}>
        <button
          type="button"
          className="faq-question"
          aria-expanded={openFaq === idx}
          onClick={() =>
            setOpenFaq(openFaq === idx ? null : idx)
          }
        >
          <span>{faq.q}</span>

          <Icon
            name={openFaq === idx ? "ChevronUp" : "ChevronDown"}
            size={17}
            color={COLORS.gray600}
          />
        </button>

        {openFaq === idx && (
          <div className="faq-answer">
            {faq.a}
          </div>
        )}
      </div>
    ))}
  </div>
</Cards>


   </div>
    
{/* Support Tickets, Live Chat and Emergency Contact */}
<div className="support-dashboard-grid">

  {/* Your Support Tickets */}
  <Cards padding="24px">
    <h2 className="support-dashboard-title">
      Your Support Tickets
    </h2>

    <div className="support-ticket-table-wrapper">
      <table className="support-ticket-table">
        <thead>
          <tr className="support-ticket-table-header">
            <th>Sr No.</th>
            <th>Subject</th>
            <th>Status</th>
            <th>View</th>
          </tr>
        </thead>

        <tbody>
          {supportTickets.map((ticket) => (
            <tr key={ticket.id}>
              <td>{ticket.ticketNo}</td>

              <td>{ticket.subject}</td>

              <td>
                <span
                  className={`support-status-badge support-status-${ticket.status.toLowerCase()}`}
                >
                  {ticket.status}
                </span>
              </td>

              <td>
                <button
                  type="button"
                  className="support-view-button"
                  aria-label={`View ticket ${ticket.ticketNo}: ${ticket.subject}`}
                  onClick={() => handleViewTicket(ticket)}
                >
                  <Icon name="Eye" size={17} color="#244b9b" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </Cards>

  {/* Right-side cards */}
  <div className="support-dashboard-sidebar">

  <Cards padding="16px">
  <h2 className="support-dashboard-title support-card-divider">
    Live Chat
  </h2>

  <p className="support-dashboard-description">
    Chat with a support agent
  </p>

  <div className="support-chat-button-wrapper">
    <PrimaryButton text="Start Chat" />
  </div>
</Cards>

    <Cards padding="16px">
     <h2 className="support-dashboard-title support-card-divider">
     Emergency Contact
  </h2>

      <p className="support-dashboard-description">
        For agent assistance call
      </p>

      <a
        href="tel:18001234567"
        className="support-emergency-phone"
      >
        <Icon name="Phone" size={15} color="#244b9b" />
        <span>1-800-123-567</span>
      </a>
    </Cards>
  
  </div>
</div>
  

{/* Feedback & Suggestions */}

  <Cards padding="18px" className="feedback-card"> 
  <h2 className="feedback-heading">
    Feedback &amp; Suggestions
  </h2>

  <form onSubmit={handleFeedbackSubmit} className="feedback-form">
    <div className="feedback-rating-row">
      <span className="feedback-rating-label">
        Rate Your Experience :
      </span>

      <div className="feedback-stars">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            className={`feedback-star ${
              star <= rating ? "active" : ""
            }`}
            onClick={() => setRating(star)}
            aria-label={`Rate ${star} out of 5`}
            aria-pressed={rating === star}
          >
            ★
          </button>
        ))}
      </div>
    </div>

    <textarea
      className="feedback-textarea"
      placeholder="Anything you'd like to add? your input is valuable to us...."
      value={feedback}
      onChange={(e) => setFeedback(e.target.value)}
      rows={5}
      
    />

    <div className="feedback-submit-row">
      <PrimaryButton
        type="submit"
        text="Submit"
        className="btn btn-primary"
      />
    </div>
  </form>
</Cards>



      </div>
    </DashboardLayout>
  );

}
