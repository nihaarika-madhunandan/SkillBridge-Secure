import { Link } from "react-router-dom";
import PublicNavbar from "../components/Layout/PublicNavbar";
import Footer from "../components/Layout/Footer";

const features = [
  { icon: "\uD83D\uDCC4", title: "Career Portfolio", desc: "Manage projects, internships, and certificates in one place." },
  { icon: "\uD83D\uDD10", title: "Cyber Labs", desc: "Track progress across TryHackMe, HackTheBox, and more." },
  { icon: "\uD83D\uDD11", title: "Password Security", desc: "Analyze password strength with advanced algorithms." },
  { icon: "\uD83D\uDD17", title: "URL Safety", desc: "Check URLs for phishing, malware, and suspicious patterns." },
  { icon: "\uD83D\uDCBB", title: "AI Resume Analyzer", desc: "Get AI-powered feedback on your resume." },
  { icon: "\uD83C\uDFAF", title: "Achievements", desc: "Earn badges and track your professional milestones." },
];

const testimonials = [
  { name: "Priya Sharma", role: "Cybersecurity Intern", text: "SkillBridge helped me organize my entire cybersecurity journey. The lab tracker is amazing!" },
  { name: "Rahul Verma", role: "Full Stack Developer", text: "I landed my dream job using the portfolio feature. Highly recommended for students." },
  { name: "Anita Patel", role: "Security Analyst", text: "The password checker and URL safety tools are incredibly useful for daily security awareness." },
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
          <div className="row align-items-center min-vh-100">
            <div className="col-lg-6">
              <div className="hero-badge mb-4">{"\u26E8"} AI-Powered Platform</div>
              <h1 className="hero-title">
                Bridge Your <span className="text-gradient">Skills</span> to a{" "}
                <span className="text-gradient">Secure</span> Career
              </h1>
              <p className="hero-subtitle">
                Manage your career portfolio, track cybersecurity labs, check password
                strength, and build a professional profile from a single secure platform.
              </p>
              <div className="hero-actions">
                <Link to="/register" className="btn btn-primary-gradient btn-lg me-3">
                  Get Started Free
                </Link>
                <Link to="/login" className="btn btn-outline-light btn-lg">
                  Sign In
                </Link>
              </div>
              <div className="hero-stats mt-5">
                <div className="hero-stat">
                  <strong>10K+</strong>
                  <span>Students</span>
                </div>
                <div className="hero-stat">
                  <strong>50K+</strong>
                  <span>Projects</span>
                </div>
                <div className="hero-stat">
                  <strong>25K+</strong>
                  <span>Certifications</span>
                </div>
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
        <div className="container">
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
                  <p className="text-muted">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="about-section py-5">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <h2 className="section-title">Why SkillBridge Secure?</h2>
              <p className="text-muted mb-4">
                Built for students and professionals who want to organize their career journey
                while staying aware of cybersecurity best practices.
              </p>
              <div className="about-features">
                {[
                  "JWT Authentication & Role-Based Access",
                  "Real-time Password Strength Analysis",
                  "URL Safety Checking with ML Patterns",
                  "Progress Tracking & Analytics Dashboard",
                  "Certificate Management & Verification",
                  "Modern Glassmorphism UI with Dark Mode",
                ].map((item, i) => (
                  <div key={i} className="about-feature-item">
                    <span className="text-success me-2">{"\u2713"}</span> {item}
                  </div>
                ))}
              </div>
            </div>
            <div className="col-lg-6">
              <div className="about-visual">
                <div className="cyber-card glass-card p-4">
                  <h6 className="text-gradient mb-3">{"\uD83D\uDD12"} Security Score</h6>
                  <div className="progress mb-3" style={{ height: "12px" }}>
                    <div className="progress-bar bg-gradient-primary" style={{ width: "85%" }} />
                  </div>
                  <div className="d-flex justify-content-between text-muted small">
                    <span>Password: Strong</span>
                    <span>85/100</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="testimonials-section py-5">
        <div className="container">
          <div className="text-center mb-5">
            <h2 className="section-title">What Students Say</h2>
          </div>
          <div className="row g-4">
            {testimonials.map((t, i) => (
              <div key={i} className="col-md-4">
                <div className="testimonial-card glass-card h-100">
                  <p className="testimonial-text">"{t.text}"</p>
                  <div className="testimonial-author">
                    <div className="author-avatar">{t.name[0]}</div>
                    <div>
                      <strong>{t.name}</strong>
                      <small className="d-block text-muted">{t.role}</small>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-section py-5">
        <div className="container">
          <div className="cta-card glass-card text-center p-5">
            <h2 className="text-white mb-3">Ready to Start Your Journey?</h2>
            <p className="text-white-50 mb-4">
              Join thousands of students using SkillBridge to build their careers.
            </p>
            <Link to="/register" className="btn btn-light btn-lg">
              Create Free Account
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
