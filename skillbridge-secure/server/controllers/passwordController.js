import { query } from '../config/db.js';

const commonPasswords = [
  'password', '123456', '12345678', 'qwerty', 'abc123', 'monkey', 'master',
  'dragon', 'login', 'princess', 'football', 'shadow', 'sunshine', 'trustno1',
  'iloveyou', 'batman', 'access', 'hello', 'charlie', 'password1', 'letmein',
  'welcome', 'admin', 'passw0rd', '123456789', '1234567890', 'pass@word1',
  'Password1', 'P@ssw0rd', 'qwerty123', '1qaz2wsx', 'abc123456', '123qwe'
];

const analyzePassword = (password) => {
  const details = {
    length: password.length,
    has_uppercase: /[A-Z]/.test(password),
    has_lowercase: /[a-z]/.test(password),
    has_numbers: /[0-9]/.test(password),
    has_symbols: /[^A-Za-z0-9]/.test(password),
    has_repeated: /(.)\1{2,}/.test(password),
    has_sequential: false,
    is_common: false,
    has_dictionary: false
  };

  const lower = password.toLowerCase();
  const seqs = ['abcdefghijklmnopqrstuvwxyz', '01234567890'];
  for (const s of seqs) {
    for (let i = 0; i <= s.length - 3; i++) {
      if (lower.includes(s.substring(i, i + 3))) { details.has_sequential = true; break; }
    }
    if (details.has_sequential) break;
  }

  details.is_common = commonPasswords.includes(lower);
  const dictWords = ['password', 'computer', 'internet', 'security', 'system', 'admin', 'login', 'welcome', 'master', 'shadow', 'secret', 'hello', 'love', 'money'];
  details.has_dictionary = dictWords.some(w => lower.includes(w));

  let score = 0;
  if (password.length >= 8) score += 10;
  if (password.length >= 12) score += 10;
  if (password.length >= 16) score += 10;
  if (password.length >= 20) score += 5;
  if (details.has_uppercase) score += 10;
  if (details.has_lowercase) score += 10;
  if (details.has_numbers) score += 10;
  if (details.has_symbols) score += 15;
  const uniqueRatio = new Set(password).size / password.length;
  score += Math.floor(uniqueRatio * 10);
  if (details.has_repeated) score -= 15;
  if (details.has_sequential) score -= 10;
  if (details.is_common) score -= 40;
  if (details.has_dictionary) score -= 10;
  score = Math.max(0, Math.min(100, score));

  let strength = 'weak';
  if (score >= 75) strength = 'very-strong';
  else if (score >= 50) strength = 'strong';
  else if (score >= 25) strength = 'medium';

  const charSpace = (details.has_uppercase ? 26 : 0) + (details.has_lowercase ? 26 : 0) + (details.has_numbers ? 10 : 0) + (details.has_symbols ? 33 : 0);
  const combos = Math.pow(charSpace || 1, password.length);
  const secs = combos / 1e10 / 2;
  let crackTime = 'Instant';
  if (secs >= 31536000 * 1e9) crackTime = `${(secs / 31536000 / 1e9).toExponential(1)} billion years`;
  else if (secs >= 31536000 * 1e6) crackTime = `${Math.round(secs / 31536000 / 1e6)}M years`;
  else if (secs >= 31536000 * 1000) crackTime = `${Math.round(secs / 31536000 / 1000)}k years`;
  else if (secs >= 31536000) crackTime = `${Math.round(secs / 31536000)} years`;
  else if (secs >= 86400) crackTime = `${Math.round(secs / 86400)} days`;
  else if (secs >= 3600) crackTime = `${Math.round(secs / 3600)} hours`;
  else if (secs >= 60) crackTime = `${Math.round(secs / 60)} minutes`;
  else if (secs >= 1) crackTime = `${Math.round(secs)} seconds`;

  const suggestions = [];
  if (password.length < 8) suggestions.push('Use at least 8 characters');
  if (password.length < 12) suggestions.push('Consider using 12+ characters');
  if (!details.has_uppercase) suggestions.push('Add uppercase letters');
  if (!details.has_lowercase) suggestions.push('Add lowercase letters');
  if (!details.has_numbers) suggestions.push('Add numbers');
  if (!details.has_symbols) suggestions.push('Add special characters (!@#$%^&*)');
  if (details.has_repeated) suggestions.push('Avoid repeating characters');
  if (details.has_sequential) suggestions.push('Avoid sequential characters (abc, 123)');
  if (details.is_common) suggestions.push('This is a commonly used password - choose something unique');
  if (details.has_dictionary) suggestions.push('Avoid common dictionary words');

  return { score, strength, length_ok: password.length >= 8, ...details, crackTime, suggestions };
};

export const analyze = async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) return res.status(400).json({ success: false, error: 'Password is required' });

    const result = analyzePassword(password);

    if (req.user) {
      try {
        await query(
          'INSERT INTO password_reports (user_id, length, has_uppercase, has_lowercase, has_numbers, has_symbols, strength_score) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [req.user.id, result.length, result.has_uppercase, result.has_lowercase, result.has_numbers, result.has_symbols, result.score]
        );
      } catch {}
    }

    res.json({ success: true, data: result });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
