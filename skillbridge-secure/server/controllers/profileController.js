import { query, getOne } from '../config/db.js';
import fs from 'fs';
import path from 'path';

export const getProfile = async (req, res) => {
  try {
    const user = await getOne(
      'SELECT id, full_name, email, role, phone, college, department, year, skills, github, linkedin, resume_path, profile_photo, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { full_name, phone, college, department, year, skills, github, linkedin } = req.body;
    await query(
      `UPDATE users SET full_name=COALESCE(?,full_name), phone=COALESCE(?,phone), college=COALESCE(?,college),
       department=COALESCE(?,department), year=COALESCE(?,year), skills=COALESCE(?,skills),
       github=COALESCE(?,github), linkedin=COALESCE(?,linkedin), updated_at=NOW() WHERE id=?`,
      [full_name, phone, college, department, year, skills, github, linkedin, req.user.id]
    );
    const user = await getOne(
      'SELECT id, full_name, email, role, phone, college, department, year, skills, github, linkedin, resume_path, profile_photo, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const uploadPhoto = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: 'No file uploaded' });
    const filePath = req.file.path.replace(/\\/g, '/');
    await query('UPDATE users SET profile_photo = ?, updated_at = NOW() WHERE id = ?', [filePath, req.user.id]);
    res.json({ success: true, data: { profile_photo: filePath } });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const uploadResume = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: 'No file uploaded' });
    const filePath = req.file.path.replace(/\\/g, '/');
    await query('UPDATE users SET resume_path = ?, updated_at = NOW() WHERE id = ?', [filePath, req.user.id]);
    res.json({ success: true, data: { resume_path: filePath } });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const deleteAccount = async (req, res) => {
  try {
    await query('DELETE FROM users WHERE id = ?', [req.user.id]);
    res.json({ success: true, message: 'Account deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
