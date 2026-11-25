import { query } from '../config/db.js';

const suspiciousKeywords = [
  'login', 'signin', 'verify', 'account', 'update', 'secure', 'banking',
  'confirm', 'password', 'credential', 'paypal', 'free', 'winner', 'prize',
  'claim', 'lottery', 'urgent', 'suspended', 'locked'
];

const unsafePatterns = [
  /phishing/i, /malware/i, /virus/i, /hack/i, /exploit/i, /trojan/i,
  /\.exe$/i, /\.bat$/i, /javascript:/i, /data:/i, /vbscript:/i
];

const checkIPAddress = (hostname) => {
  return /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname) || /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/.test(hostname);
};

const analyzeUrl = (urlString) => {
  let score = 100;
  const flags = [];
  let is_https = false, has_suspicious_keywords = false, has_special_chars = false, has_unsafe_patterns = false;

  let parsedUrl;
  try { parsedUrl = new URL(urlString); } catch {
    return { score: 0, status: 'danger', url: urlString, is_https: false, domain: '', has_ip: true, has_suspicious_keywords: false, has_special_chars: false, has_unsafe_patterns: true, flags: ['Invalid URL'] };
  }

  const hostname = parsedUrl.hostname;
  is_https = parsedUrl.protocol === 'https:';
  if (!is_https) { score -= 20; flags.push('No HTTPS'); }

  const isIP = checkIPAddress(hostname);
  if (isIP) { score -= 30; flags.push('IP address used'); }

  const parts = hostname.split('.');
  if (parts.length > 3) { score -= 15; flags.push('Excessive subdomains'); }

  has_special_chars = /[^a-zA-Z0-9.-]/.test(hostname);
  if (has_special_chars) { score -= 15; flags.push('Special chars in domain'); }

  if (urlString.includes('@')) { score -= 25; flags.push('@ symbol detected'); }

  const shortening = ['bit.ly', 'tinyurl.com', 'goo.gl', 't.co', 'ow.ly'];
  if (shortening.some(s => hostname.includes(s))) { score -= 20; flags.push('URL shortener'); }

  const lower = urlString.toLowerCase();
  const kwMatches = suspiciousKeywords.filter(k => lower.includes(k));
  has_suspicious_keywords = kwMatches.length > 0;
  if (kwMatches.length > 2) score -= 20;
  else if (kwMatches.length > 0) score -= 5;

  has_unsafe_patterns = unsafePatterns.some(p => p.test(lower));
  if (has_unsafe_patterns) { score -= 25; flags.push('Unsafe patterns'); }

  const suspiciousTlds = ['tk', 'ml', 'ga', 'cf', 'xyz', 'top'];
  if (suspiciousTlds.includes(parts[parts.length - 1])) { score -= 15; flags.push('Suspicious TLD'); }

  score = Math.max(0, Math.min(100, score));
  const status = score >= 80 ? 'safe' : score >= 50 ? 'warning' : 'danger';

  return { score, status, url: urlString, is_https, domain: hostname, has_ip: isIP, has_suspicious_keywords, has_special_chars, has_unsafe_patterns, flags };
};

export const analyze = async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ success: false, error: 'URL is required' });

    const result = analyzeUrl(url);

    if (req.user) {
      try {
        await query(
          'INSERT INTO url_reports (user_id, url, is_https, has_suspicious_keywords, has_special_chars, safety_score, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [req.user.id, url, result.is_https, result.has_suspicious_keywords, result.has_special_chars, result.score, result.status]
        );
      } catch {}
    }

    res.json({ success: true, data: result });
  } catch {
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};
