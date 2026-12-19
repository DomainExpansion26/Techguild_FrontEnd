// 9-11-2026
// 03-11-2026
// Contact Us page with a support form and social/contact channels.
import { useState } from "react";
import { useDispatch } from "react-redux";
import PublicHeader from "@/flows/landing/LandingLink/PublicHeader/PublicHeader";
import Footer from "@/flows/landing/LandingLink/Footer/Footer";
import Icon from "@/Components/icons/Icon";
import { showSnackbar } from "@/store/slices/snackbarSlice";
import "./contactus.css";
import { COLORS } from "@/constants";

const INITIAL_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  subject: "",
  message: "",
};

function ContactUs() {
  const dispatch = useDispatch();
  const [form, setForm] = useState(INITIAL_FORM);

  const handleChange = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    dispatch(
      showSnackbar({
        message: "Thanks for reaching out! We'll get back to you within 24 hours.",
        type: "success",
      })
    );
    setForm(INITIAL_FORM);
  };

  return (
    <div className="ctu-page">
      <PublicHeader hideLogin />

      <main className="ctu-top">
        <div className="ctu-wrap ctu-hero">
          <p className="ctu-eyebrow">CONTACT US</p>
          <h1>
            Let&apos;s build a better way
            <br className="ctu-hero-break" /> to work together.
          </h1>
          <p className="ctu-hero-sub">
            Have a question, suggestion, or just want to say hello?
            <br className="ctu-hero-break" /> We&apos;d love to hear from you.
          </p>
        </div>

        <div className="ctu-wrap ctu-grid">
          <section className="ctu-card ctu-form-card">
            <h2>Send us a message</h2>
            <p className="ctu-card-sub">
              Fill out the form below and we&apos;ll get back to you as soon as possible.
            </p>

            <form className="ctu-form" onSubmit={handleSubmit}>
              <div className="ctu-name-row">
                <label className="ctu-field">
                  <span>
                    First name <em>*</em>
                  </span>
                  <input
                    type="text"
                    name="firstName"
                    placeholder="Enter your first name"
                    value={form.firstName}
                    onChange={handleChange("firstName")}
                    required
                  />
                </label>
                <label className="ctu-field">
                  <span>
                    Last name <em>*</em>
                  </span>
                  <input
                    type="text"
                    name="lastName"
                    placeholder="Enter your last name"
                    value={form.lastName}
                    onChange={handleChange("lastName")}
                    required
                  />
                </label>
              </div>

              <label className="ctu-field">
                <span>
                  Email address <em>*</em>
                </span>
                <input
                  type="email"
                  name="email"
                  placeholder="Enter your email address"
                  value={form.email}
                  onChange={handleChange("email")}
                  required
                />
              </label>

              <label className="ctu-field">
                <span>
                  Subject <em>*</em>
                </span>
                <input
                  type="text"
                  name="subject"
                  placeholder="Enter a subject"
                  value={form.subject}
                  onChange={handleChange("subject")}
                  required
                />
              </label>

              <label className="ctu-field ctu-message-field">
                <span>
                  Message <em>*</em>
                </span>
                <textarea
                  name="message"
                  placeholder="Type your message here..."
                  maxLength={500}
                  value={form.message}
                  onChange={handleChange("message")}
                  required
                />
              </label>

              <div className="ctu-counter">{form.message.length}/500</div>

              <button type="submit" className="ctu-submit">
                <span>Send Message</span>
                <Icon name="ArrowRight" size={16} color="currentColor" />
              </button>
            </form>
          </section>

          <div className="ctu-side">
            <section className="ctu-card ctu-reach">
              <h2>Other ways to reach us</h2>
              <p className="ctu-card-sub">
                Prefer a different way to connect? Here are our contact details.
              </p>

              <div className="ctu-reach-list">
                <div className="ctu-reach-row">
                  <span className="ctu-reach-icon">
                    <Icon name="Mail" size={20} color={COLORS.brandBlue} />
                  </span>
                  <div className="ctu-reach-text">
                    <strong>Email</strong>
                    <a href="mailto:support@techguild.com">support@techguild.com</a>
                  </div>
                  <span className="ctu-badge">
                    We usually respond
                    <br />
                    within 24 hours
                  </span>
                </div>

                <div className="ctu-reach-row">
                  <span className="ctu-reach-icon">
                    <Icon name="Phone" size={20} color={COLORS.brandBlue} />
                  </span>
                  <div className="ctu-reach-text">
                    <strong>Phone</strong>
                    <a href="tel:+919876543210">+91 98765 43210</a>
                  </div>
                  <span className="ctu-badge">
                    Mon &ndash; Fri
                    <br />
                    9:00 AM &ndash; 6:00 PM (IST)
                  </span>
                </div>

                <div className="ctu-reach-row">
                  <span className="ctu-reach-icon">
                    <Icon name="MapPin" size={20} color={COLORS.brandBlue} />
                  </span>
                  <div className="ctu-reach-text">
                    <strong>Headquarters</strong>
                    <span>Pune, Maharashtra, India</span>
                    <span className="ctu-reach-note">(Remote-friendly team)</span>
                  </div>
                </div>
              </div>
            </section>

            <section className="ctu-card ctu-offices">
              <h2>Our Offices</h2>
              <p className="ctu-card-sub">
                We&apos;re a global, remote-first team with key hubs in:
              </p>

              <div className="ctu-office-grid">
                <div className="ctu-office">
                  <span className="ctu-office-icon">
                    <Icon name="Building2" size={18} color={COLORS.brandBlue} />
                  </span>
                  <div>
                    <strong>Pune, India</strong>
                    <span>Headquarters</span>
                  </div>
                </div>
                <div className="ctu-office">
                  <span className="ctu-office-icon">
                    <Icon name="Globe" size={18} color={COLORS.brandBlue} />
                  </span>
                  <div>
                    <strong>Global</strong>
                    <span>Remote team across regions</span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>

        <div className="ctu-wrap">
          <section className="ctu-card ctu-follow">
            <h2>Follow us</h2>
            <p className="ctu-card-sub">
              Stay updated with our latest news, features and opportunities.
            </p>
            <div className="ctu-social">
              <a
                href="https://www.linkedin.com/company/144693907/admin/dashboard/"
                aria-label="LinkedIn"
                className="ctu-social-linkedin"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="Linkedin" size={17} color="currentColor" />
              </a>
            </div>
          </section>
        </div>
      </main>

      <Footer active="contact" />
    </div>
  );
}

export default ContactUs;