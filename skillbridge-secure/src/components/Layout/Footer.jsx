import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="app-footer">
      <div className="container">
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="footer-brand mb-3">
              <span style={{ fontSize: "1.5rem" }}>{"\u26E8"}</span>
              <span className="fw-bold fs-5 ms-2 text-white">SkillBridge Secure</span>
            </div>
            <p className="footer-desc">
              An AI-powered Career Portfolio and Cybersecurity Management Platform.
              Track your journey from student to professional.
            </p>
          </div>
          <div className="col-lg-2 col-md-4">
            <h6 className="footer-heading">Quick Links</h6>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/login">Login</Link></li>
              <li><Link to="/register">Register</Link></li>
            </ul>
          </div>
          <div className="col-lg-2 col-md-4">
            <h6 className="footer-heading">Modules</h6>
            <ul className="footer-links">
              <li><Link to="/projects">Projects</Link></li>
              <li><Link to="/internships">Internships</Link></li>
              <li><Link to="/cyberlabs">Cyber Labs</Link></li>
            </ul>
          </div>
          <div className="col-lg-2 col-md-4">
            <h6 className="footer-heading">Security</h6>
            <ul className="footer-links">
              <li><Link to="/password-checker">Password Check</Link></li>
              <li><Link to="/url-checker">URL Safety</Link></li>
            </ul>
          </div>
          <div className="col-lg-2">
            <h6 className="footer-heading">Connect</h6>
            <div className="footer-social">
              <a href="#" className="social-link" title="GitHub">{"\uD83D\uDCBB"}</a>
              <a href="#" className="social-link" title="LinkedIn">{"\uD83D\uDCBC"}</a>
              <a href="#" className="social-link" title="Twitter">{"\uD83D\uDC26"}</a>
            </div>
          </div>
        </div>
        <hr className="footer-divider" />
        <div className="footer-bottom">
          <p>&copy; {new Date().getFullYear()} SkillBridge Secure. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
