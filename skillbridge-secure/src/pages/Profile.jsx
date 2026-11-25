import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import useToast from "../hooks/useToast";
import profileService from "../services/profileService";
import { fetchUploadBlobUrl } from "../services/fileService";
import LoadingSpinner from "../components/common/LoadingSpinner";

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: "", email: "", phone: "", college: "", department: "",
    year: "", skills: "", github: "", linkedin: "",
    profile_photo_public: false, profile_photo: "", resume_path: "",
  });
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");

  const loadProfile = useCallback(async () => {
    try {
      const res = await profileService.getProfile();
      if (res.data.success) {
        const d = res.data.data;
        setForm({
          full_name: d.full_name || "", email: d.email || "", phone: d.phone || "",
          college: d.college || "", department: d.department || "", year: d.year || "",
          skills: d.skills || "", github: d.github || "", linkedin: d.linkedin || "",
          profile_photo_public: Boolean(d.profile_photo_public),
          profile_photo: d.profile_photo || "", resume_path: d.resume_path || "",
        });
      }
    } catch { showToast("Failed to load profile", "error"); }
    finally { setLoading(false); }
  }, [showToast]);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await profileService.updateProfile(form);
      if (res.data.success) {
        setUser(res.data.data || { ...user, ...form });
        showToast("Profile updated", "success");
      }
    } catch (err) { showToast(err.response?.data?.error || "Failed", "error"); }
    finally { setSaving(false); }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("photo", file);
    try {
      const res = await profileService.uploadPhoto(fd);
      if (res.data.success) { showToast("Photo updated", "success"); loadProfile(); }
    } catch (err) { showToast(err.response?.data?.error || "Failed", "error"); }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("resume", file);
    try {
      const res = await profileService.uploadResume(fd);
      if (res.data.success) { showToast("Resume updated", "success"); loadProfile(); }
    } catch (err) { showToast(err.response?.data?.error || "Failed", "error"); }
  };

  const handleViewFile = async (path, label) => {
    try {
      const url = await fetchUploadBlobUrl(path);
      if (!url) return;
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch { showToast(`Failed to open ${label}`, "error"); }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) return showToast("Passwords don't match", "error");
    if (pwForm.newPassword.length < 8) return showToast("Password must be at least 8 characters", "error");
    try {
      const res = await profileService.changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      showToast("Password changed", "success");
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      if (res.data?.sessionInvalidated) {
        await logout();
        navigate("/login");
      }
    } catch (err) { showToast(err.response?.data?.error || "Failed", "error"); }
  };

  if (loading) return <LoadingSpinner message="Loading profile..." />;

  const initials = form.full_name ? form.full_name.split(" ").map(w => w[0]).join("").toUpperCase().substring(0, 2) : "?";

  return (
    <div>
      <h2 className="mb-4">{"\uD83D\uDC64"} Profile</h2>
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="glass-card p-4 text-center">
            <div className="profile-avatar-lg mx-auto mb-3">{initials}</div>
            <h5>{form.full_name || "User"}</h5>
            <p className="text-muted">{form.email}</p>
            {user?.role === "admin" && <span className="badge bg-primary">Admin</span>}
            <div className="mt-3">
              <label className="btn btn-outline-primary btn-sm w-100 mb-2">
                {"\uD83D\uDCF7"} Change Photo
                <input type="file" accept="image/*" className="d-none" onChange={handlePhotoUpload} />
              </label>
              <label className="btn btn-outline-secondary btn-sm w-100">
                {"\uD83D\uDCC4"} Upload Resume
                <input type="file" accept=".pdf,.doc,.docx" className="d-none" onChange={handleResumeUpload} />
              </label>
              {form.profile_photo && <button type="button" className="btn btn-link btn-sm w-100 mt-2" onClick={() => handleViewFile(form.profile_photo, "photo")}>View photo</button>}
              {form.resume_path && <button type="button" className="btn btn-link btn-sm w-100" onClick={() => handleViewFile(form.resume_path, "resume")}>View resume</button>}
              <small className="text-muted d-block mt-2">Photos and resumes are private by default.</small>
            </div>
            {user?.github && <a href={user.github} target="_blank" rel="noopener noreferrer" className="btn btn-outline-dark btn-sm mt-2 w-100">GitHub</a>}
            {user?.linkedin && <a href={user.linkedin} target="_blank" rel="noopener noreferrer" className="btn btn-outline-primary btn-sm mt-2 w-100">LinkedIn</a>}
          </div>
        </div>

        <div className="col-lg-8">
          <div className="glass-card">
            <div className="nav-tabs-custom">
              <ul className="nav nav-tabs">
                {["profile", "password"].map((tab) => (
                  <li key={tab} className="nav-item">
                    <button className={`nav-link ${activeTab === tab ? "active" : ""}`} onClick={() => setActiveTab(tab)}>
                      {tab === "profile" ? "Edit Profile" : "Change Password"}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="p-4">
              {activeTab === "profile" && (
                <form onSubmit={handleProfileUpdate}>
                  <div className="row g-3">
                    <div className="col-md-6"><label className="form-label">Full Name</label><input className="form-control" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
                    <div className="col-md-6">
                      <label className="form-label">Email</label>
                      <input
                        type="email"
                        className="form-control profile-readonly-input"
                        value={form.email}
                        readOnly
                        aria-readonly="true"
                        title="Email address cannot be changed"
                      />
                    </div>
                    <div className="col-md-6"><label className="form-label">Phone</label><input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                    <div className="col-md-6"><label className="form-label">College</label><input className="form-control" value={form.college} onChange={(e) => setForm({ ...form, college: e.target.value })} /></div>
                    <div className="col-md-6"><label className="form-label">Department</label><input className="form-control" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></div>
                    <div className="col-md-6"><label className="form-label">Year</label><select className="form-select" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })}><option value="">Select</option><option value="1">1st Year</option><option value="2">2nd Year</option><option value="3">3rd Year</option><option value="4">4th Year</option><option value="graduated">Graduated</option></select></div>
                    <div className="col-12"><label className="form-label">Skills</label><input className="form-control" placeholder="React, Python, etc." value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} /></div>
                    <div className="col-md-6"><label className="form-label">GitHub</label><input className="form-control" value={form.github} onChange={(e) => setForm({ ...form, github: e.target.value })} /></div>
                    <div className="col-md-6"><label className="form-label">LinkedIn</label><input className="form-control" value={form.linkedin} onChange={(e) => setForm({ ...form, linkedin: e.target.value })} /></div>
                    <div className="col-12">
                      <div className="form-check">
                        <input id="profilePhotoPublic" className="form-check-input" type="checkbox" checked={form.profile_photo_public} onChange={(e) => setForm({ ...form, profile_photo_public: e.target.checked })} />
                        <label className="form-check-label" htmlFor="profilePhotoPublic">Show my profile photo in public portfolio</label>
                      </div>
                      <small className="text-muted">Off by default. Resumes and certificates are always private.</small>
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary-gradient mt-4" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</button>
                </form>
              )}
              {activeTab === "password" && (
                <form onSubmit={handlePasswordChange}>
                  <div className="mb-3"><label className="form-label">Current Password</label><input type="password" className="form-control" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} required /></div>
                  <div className="mb-3"><label className="form-label">New Password</label><input type="password" className="form-control" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} required /></div>
                  <div className="mb-3"><label className="form-label">Confirm New Password</label><input type="password" className="form-control" value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} required /></div>
                  <button type="submit" className="btn btn-primary-gradient">Change Password</button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
