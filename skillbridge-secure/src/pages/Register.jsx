import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import useToast from "../hooks/useToast";

export default function Register() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    full_name: "", email: "", password: "", confirmPassword: "",
    phone: "", college: "", department: "", year: "",
    skills: "", github: "", linkedin: "",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const validateStep1 = () => {
    const errs = {};
    const fullName = form.full_name.trim();
    const email = form.email.trim();
    if (!fullName) errs.full_name = "Full name is required";
    else if (fullName.length < 2 || fullName.length > 100) {
      errs.full_name = "Full name must be between 2 and 100 characters";
    } else if (!/^[a-zA-Z\s'-]+$/.test(fullName)) {
      errs.full_name = "Full name can only contain letters, spaces, apostrophes, and hyphens";
    }
    if (!email) errs.email = "Email is required";
    else if (email.length > 255) errs.email = "Email must be 255 characters or fewer";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = "Invalid email";
    if (!form.password) errs.password = "Password is required";
    else if (form.password.length < 8 || form.password.length > 128) {
      errs.password = "Password must be between 8 and 128 characters";
    } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(form.password)) {
      errs.password = "Password must contain an uppercase letter, a lowercase letter, and a number";
    }
    if (form.password !== form.confirmPassword) errs.confirmPassword = "Passwords do not match";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = () => {
    const errs = {};
    if (form.phone && !/^\+?[\d\s\-()]{7,20}$/.test(form.phone)) errs.phone = "Invalid phone number";
    if (form.college.trim().length > 200) errs.college = "College name must be 200 characters or fewer";
    if (form.department.trim().length > 100) errs.department = "Department name must be 100 characters or fewer";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) setStep(2);
    else if (step === 2 && validateStep2()) setStep(3);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step < 3) {
      handleNext();
      return;
    }
    if (!validateStep1()) {
      setStep(1);
      showToast("Please fill in required account fields in Step 1", "error");
      return;
    }
    if (!validateStep2()) {
      setStep(2);
      showToast("Please check details in Step 2", "error");
      return;
    }
    setLoading(true);
    try {
      const res = await register(form);
      if (res?.success) {
        showToast("Registration successful! Please login.", "success");
        navigate("/login");
      } else {
        showToast(res?.error || "Registration failed", "error");
      }
    } catch (err) {
      const details = err.response?.data?.details;
      const errorMsg = Array.isArray(details) && details.length
        ? details.join(". ")
        : err.response?.data?.error || err.message || "Registration failed";
      showToast(errorMsg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container auth-container-wide">
        <div className="auth-card glass-card">
          <div className="auth-header text-center">
            <Link to="/" className="auth-brand">{"\u26E8"} SkillBridge</Link>
            <h3>Create Account</h3>
            <p className="text-muted mb-0">Step {step} of 3</p>
          </div>

          <div className="step-indicator mb-4" aria-label="Registration steps">
            {[
              { num: 1, label: "Account" },
              { num: 2, label: "Details" },
              { num: 3, label: "Profile" },
            ].map(({ num, label }) => (
              <div
                key={num}
                className={`step ${num === step ? "active" : ""} ${num < step ? "completed" : ""}`}
              >
                <div className="step-circle">{num < step ? "\u2713" : num}</div>
                <span className="step-label">{label}</span>
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {step === 1 && (
              <>
                <div className="mb-3">
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text" name="full_name"
                    className={`form-control ${errors.full_name ? "is-invalid" : ""}`}
                    placeholder="John Doe" value={form.full_name} onChange={handleChange}
                  />
                  {errors.full_name && <div className="invalid-feedback">{errors.full_name}</div>}
                </div>
                <div className="mb-3">
                  <label className="form-label">Email *</label>
                  <input
                    type="email" name="email"
                    className={`form-control ${errors.email ? "is-invalid" : ""}`}
                    placeholder="you@example.com" value={form.email} onChange={handleChange}
                  />
                  {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                </div>
                <div className="mb-3">
                  <label className="form-label">Password *</label>
                  <input
                    type="password" name="password"
                    className={`form-control ${errors.password ? "is-invalid" : ""}`}
                    placeholder="Min 8 characters" value={form.password} onChange={handleChange}
                  />
                  {errors.password && <div className="invalid-feedback">{errors.password}</div>}
                </div>
                <div className="mb-3">
                  <label className="form-label">Confirm Password *</label>
                  <input
                    type="password" name="confirmPassword"
                    className={`form-control ${errors.confirmPassword ? "is-invalid" : ""}`}
                    placeholder="Re-enter password" value={form.confirmPassword} onChange={handleChange}
                  />
                  {errors.confirmPassword && <div className="invalid-feedback">{errors.confirmPassword}</div>}
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="mb-3">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="tel" name="phone"
                    className={`form-control ${errors.phone ? "is-invalid" : ""}`}
                    placeholder="+91 9876543210" value={form.phone} onChange={handleChange}
                  />
                  {errors.phone && <div className="invalid-feedback">{errors.phone}</div>}
                </div>
                <div className="mb-3">
                  <label className="form-label">College / University</label>
                  <input type="text" name="college" className={`form-control ${errors.college ? "is-invalid" : ""}`} placeholder="Your college" value={form.college} onChange={handleChange} />
                  {errors.college && <div className="invalid-feedback">{errors.college}</div>}
                </div>
                <div className="mb-3">
                  <label className="form-label">Department</label>
                  <input type="text" name="department" className={`form-control ${errors.department ? "is-invalid" : ""}`} placeholder="Computer Science" value={form.department} onChange={handleChange} />
                  {errors.department && <div className="invalid-feedback">{errors.department}</div>}
                </div>
                <div className="mb-3">
                  <label className="form-label">Year</label>
                  <select name="year" className="form-select" value={form.year} onChange={handleChange}>
                    <option value="">Select Year</option>
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                    <option value="graduated">Graduated</option>
                  </select>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div className="mb-3">
                  <label className="form-label">Skills</label>
                  <input type="text" name="skills" className="form-control" placeholder="React, Python, Cybersecurity" value={form.skills} onChange={handleChange} />
                  <small className="text-muted">Comma-separated</small>
                </div>
                <div className="mb-3">
                  <label className="form-label">GitHub Profile</label>
                  <input type="url" name="github" className="form-control" placeholder="https://github.com/username" value={form.github} onChange={handleChange} />
                </div>
                <div className="mb-3">
                  <label className="form-label">LinkedIn Profile</label>
                  <input type="url" name="linkedin" className="form-control" placeholder="https://linkedin.com/in/username" value={form.linkedin} onChange={handleChange} />
                </div>
              </>
            )}

            <div className="d-flex gap-2 mt-4">
              {step > 1 && (
                <button type="button" className="btn btn-outline-secondary flex-fill" onClick={() => setStep(step - 1)}>
                  Back
                </button>
              )}
              {step < 3 ? (
                <button type="button" className="btn btn-primary-gradient flex-fill" onClick={handleNext}>
                  Next
                </button>
              ) : (
                <button type="submit" className="btn btn-primary-gradient flex-fill" disabled={loading}>
                  {loading ? (
                    <><span className="spinner-border spinner-border-sm me-2" /> Creating...</>
                  ) : "Create Account"}
                </button>
              )}
            </div>
          </form>
          <div className="auth-footer text-center mt-3">
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
