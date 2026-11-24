import { Link } from "react-router-dom";
import PublicNavbar from "../components/Layout/PublicNavbar";
import Footer from "../components/Layout/Footer";

const features = [
  { icon: "\uD83D\uDCC4", title: "Career Portfolio", desc: "Manage projects, internships, and certificates in one place." },
  { icon: "\uD83D\uDD10", title: "Cyber Labs", desc: "Track progress across TryHackMe, HackTheBox, PortSwigger, and OverTheWire." },
  { icon: "\uD83D\uDD11", title: "Password Security", desc: "Analyze password strength and crack-time estimates locally." },
  { icon: "\uD83D\uDD17", title: "URL Safety", desc: "Check URLs for suspicious patterns, HTTPS usage, and phishing indicators." },
  { icon: "\uD83D\uDCBB", title: "Resume & Profile", desc: "Maintain your academic profile, skills, links, and resume in one workspace." },
  { icon: "\uD83C\uDFAF", title: "Progress Tracking", desc: "Monitor portfolio milestones and recent activity from your dashboard." },
];

const aboutHighlights = [
  { label: "Portfolio Hub", detail: "Projects, internships & certificates" },
  { label: "Cyber Lab Logs", detail: "Track tasks, scores & difficulty" },
  { label: "Security Tools", detail: "Password strength & URL safety checks" },
  { label: "Access Control", detail: "JWT auth & role-based admin panel" },
];

export default function Home() {
  return (
    <div className="home-page">
      <PublicNavbar />

      <section className="hero-section">
        <div className="hero-bg-animation">
          <div className="hero-circle hero-circle-1" />
          <div className="hero-circle hero-circle-2" />
          <div className="hero-circle hero-circle-3" />
        </div>
        <div className="container position-relative">
          <div className="row align-items-center py-5">
            <div className="col-lg-6">
              <div className="hero-badge mb-4">{"\u26E8"} Career & Cybersecurity Workspace</div>
              <h1 className="hero-title">
                Bridge Your <span className="text-gradient">Skills</span> to a{" "}
                <span className="text-gradient">Secure</span> Career
              </h1>
              <p className="hero-subtitle">
                Manage your career portfolio, track cybersecurity labs, check password
                strength, and build a professional profile from a single secure platform.
              </p>
              <div className="hero-actions d-flex flex-wrap gap-3">
                <Link to="/register" className="btn btn-primary-gradient btn-lg">
                  Get Started Free
                </Link>
                <Link to="/login" className="btn btn-outline-light btn-lg">
                  Sign In
                </Link>
              </div>
            </div>
            <div className="col-lg-6 d-none d-lg-block">
              <div className="hero-visual">
                <div className="hero-card hero-card-1 glass-card">
                  <span>{"\uD83D\uDCC4"}</span> Portfolio Manager
                </div>
                <div className="hero-card hero-card-2 glass-card">
                  <span>{"\uD83D\uDD10"}</span> Cyber Lab Tracker
                </div>
                <div className="hero-card hero-card-3 glass-card">
                  <span>{"\uD83D\uDD11"}</span> Password Analyzer
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="features-section py-5">
        <div className="container py-3">
          <div className="text-center mb-5">
            <h2 className="section-title">Powerful Features</h2>
            <p className="section-subtitle">Everything you need to manage your career and security</p>
          </div>
          <div className="row g-4">
            {features.map((f, i) => (
              <div key={i} className="col-md-6 col-lg-4">
                <div className="feature-card glass-card h-100">
                  <div className="feature-icon">{f.icon}</div>
                  <h5>{f.title}</h5>
                  <p className="text-muted mb-0">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="about-section py-5">
        <div className="container py-3">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <span className="about-eyebrow mb-2">About SkillBridge Secure</span>
              <h2 className="section-title">Why SkillBridge Secure?</h2>
              <p className="text-muted mb-4">
                Built for students and aspiring security professionals who want to organize their
                projects, internships, certifications, and lab practice while applying sound
                cybersecurity habits every day.
              </p>
              <div className="about-features">
                {[
                  "JWT Authentication & Role-Based Access",
                  "Real-time Password Strength Analysis",
                  "URL Safety Checking for Suspicious Patterns",
                  "Progress Tracking & Activity Dashboard",
                  "Certificate Management & Admin Verification",
                  "Modern Glassmorphism UI with Light & Dark Mode",
                ].map((item, i) => (
                  <div key={i} className="about-feature-item">
                    <span className="about-check me-2">{"\u2713"}</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="col-lg-6">
              <div className="about-visual">
                <div className="cyber-card glass-card p-4">
                  <div className="d-flex align-items-center justify-content-between mb-3">
                    <h5 className="text-gradient mb-0">{"\u26E8"} Inside Your Workspace</h5>
                    <span className="badge bg-primary">Built-in Modules</span>
                  </div>
                  <p className="text-muted small mb-4">
                    Every account includes integrated career tracking and security utilities backed by
                    persistent storage.
                  </p>
                  <div className="row g-3">
                    {aboutHighlights.map((item, idx) => (
                      <div key={idx} className="col-sm-6">
                        <div className="about-highlight-box p-3 h-100">
                          <strong className="d-block mb-1">{item.label}</strong>
                          <small className="text-muted">{item.detail}</small>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="cta-section py-5">
        <div className="container">
          <div className="cta-card glass-card text-center p-5">
            <h2 className="text-white mb-3">Ready to Start Your Journey?</h2>
            <p className="text-white-50 mb-4">
              Organize your career portfolio and cybersecurity practice in one secure workspace.
            </p>
            <Link to="/register" className="btn btn-light btn-lg fw-semibold">
              Create Free Account
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
