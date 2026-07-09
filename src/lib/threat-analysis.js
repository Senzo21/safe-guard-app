const SUSPICIOUS_TLDS = new Set(["zip", "mov", "click", "top", "xyz", "icu", "country", "work", "rest"]);
const URL_SHORTENERS = [
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "ow.ly",
  "is.gd",
  "buff.ly",
  "cutt.ly",
  "rebrand.ly",
  "shorturl.at",
  "tiny.cc",
];

const trustedBrandDomains = {
  absa: ["absa.co.za"],
  capitec: ["capitecbank.co.za", "capitec.co.za"],
  fnb: ["fnb.co.za"],
  standardbank: ["standardbank.co.za"],
  nedbank: ["nedbank.co.za"],
  paypal: ["paypal.com"],
  microsoft: ["microsoft.com", "office.com", "live.com", "outlook.com"],
  google: ["google.com", "accounts.google.com", "gmail.com"],
  netflix: ["netflix.com"],
  amazon: ["amazon.com"],
  dhl: ["dhl.com"],
  aramex: ["aramex.com"],
  sars: ["sars.gov.za"],
};

const brandAliases = {
  standardbank: ["standard bank"],
};

const riskRules = [
  {
    id: "credential_request",
    weight: 28,
    pattern: /\b(password|passcode|login|log in|sign in|verify your account|account verification|security check|confirm your identity)\b/i,
    indicator: "Requests credentials, account verification, or a login action.",
  },
  {
    id: "otp_request",
    weight: 36,
    pattern: /\b(otp|one[-\s]?time pin|one[-\s]?time password|verification code|2fa code|mfa code)\b/i,
    indicator: "Mentions OTP or verification codes, which legitimate teams should not ask you to share.",
  },
  {
    id: "urgent_pressure",
    weight: 18,
    pattern: /\b(urgent|immediately|act now|within \d+\s?(minutes|hours)|today only|final notice|last chance|limited time)\b/i,
    indicator: "Uses urgency or time pressure to rush the decision.",
  },
  {
    id: "account_threat",
    weight: 22,
    pattern: /\b(suspended|blocked|locked|closed|deactivated|terminated|legal action|warrant|penalty|blacklisted)\b/i,
    indicator: "Threatens account loss, penalties, or legal consequences.",
  },
  {
    id: "payment_request",
    weight: 24,
    pattern: /\b(pay|payment|fee|fine|customs|release fee|clearance fee|deposit|refund fee|admin fee|settlement)\b/i,
    indicator: "Requests or pressures for payment.",
  },
  {
    id: "high_risk_payment",
    weight: 34,
    pattern: /\b(gift card|voucher|crypto|bitcoin|usdt|western union|moneygram|wire transfer|e-wallet|cash send|cashsend)\b/i,
    indicator: "Asks for a hard-to-reverse payment method.",
  },
  {
    id: "banking_impersonation",
    weight: 24,
    pattern: /\b(bank|fraud department|card department|unauthorized transaction|debit order|reverse transaction)\b/i,
    indicator: "Claims to be connected to banking or fraud support.",
  },
  {
    id: "delivery_impersonation",
    weight: 18,
    pattern: /\b(parcel|package|delivery|courier|shipment|tracking|customs)\b/i,
    indicator: "Uses a delivery or parcel pretext commonly seen in phishing.",
  },
  {
    id: "remote_access",
    weight: 40,
    pattern: /\b(anydesk|teamviewer|remote access|screen share|install this app|download app|support tool)\b/i,
    indicator: "Requests remote access or installation of a support tool.",
  },
  {
    id: "too_good_to_be_true",
    weight: 18,
    pattern: /\b(winner|won|prize|lottery|grant|inheritance|guaranteed return|double your money|risk-free investment)\b/i,
    indicator: "Offers a prize, grant, inheritance, or unrealistic return.",
  },
  {
    id: "personal_data",
    weight: 20,
    pattern: /\b(id number|identity number|passport|card number|cvv|pin|bank details|proof of address|selfie|copy of your id)\b/i,
    indicator: "Requests sensitive personal or financial information.",
  },
  {
    id: "authority_impersonation",
    weight: 18,
    pattern: /\b(police|saps|court|sars|tax|government|home affairs|immigration)\b/i,
    indicator: "Uses authority or government language to increase pressure.",
  },
];

const safeSignals = [
  {
    pattern: /\b(i will call you|call the official|official website|known number|in person|no payment needed|do not share your otp)\b/i,
    weight: -10,
    indicator: "Includes a safety-positive instruction such as using an official channel.",
  },
];

const normalize = (value) => String(value || "").replace(/\s+/g, " ").trim();

const getUrls = (content) => {
  const matches = normalize(content).match(/\bhttps?:\/\/[^\s<>"']+|\b(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s<>"']*)?/gi) || [];

  return matches.map((rawUrl) => {
    const withProtocol = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const cleaned = withProtocol.replace(/[),.;!?]+$/, "");

    try {
      return new URL(cleaned);
    } catch {
      return null;
    }
  }).filter(Boolean);
};

const getHostnameParts = (hostname) => {
  const cleanHost = hostname.toLowerCase().replace(/^www\./, "");
  const parts = cleanHost.split(".");
  const tld = parts.at(-1) || "";
  const registrable = parts.length >= 2 ? parts.slice(-2).join(".") : cleanHost;

  return { cleanHost, tld, registrable };
};

const findMentionedBrands = (content) => {
  const lowered = content.toLowerCase();

  return Object.keys(trustedBrandDomains).filter((brand) => {
    const aliases = [brand, ...(brandAliases[brand] || [])];
    return aliases.some((alias) => lowered.includes(alias));
  });
};

const analyzeUrlSignals = (content) => {
  const urls = getUrls(content);
  const mentionedBrands = findMentionedBrands(content);
  const indicators = [];
  let score = 0;

  urls.forEach((url) => {
    const { cleanHost, tld, registrable } = getHostnameParts(url.hostname);

    if (url.protocol === "http:") {
      score += 16;
      indicators.push(`Uses an insecure HTTP link: ${cleanHost}`);
    }

    if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(cleanHost)) {
      score += 28;
      indicators.push(`Uses a raw IP address instead of a recognizable domain: ${cleanHost}`);
    }

    if (URL_SHORTENERS.includes(registrable)) {
      score += 18;
      indicators.push(`Uses a shortened link that hides the final destination: ${cleanHost}`);
    }

    if (SUSPICIOUS_TLDS.has(tld)) {
      score += 14;
      indicators.push(`Uses a high-risk or unusual top-level domain: .${tld}`);
    }

    if (cleanHost.includes("xn--")) {
      score += 26;
      indicators.push(`Uses punycode in the domain, which may indicate a lookalike URL: ${cleanHost}`);
    }

    mentionedBrands.forEach((brand) => {
      const trustedDomains = trustedBrandDomains[brand] || [];
      const matchesTrustedDomain = trustedDomains.some((domain) => cleanHost === domain || cleanHost.endsWith(`.${domain}`));

      if (!matchesTrustedDomain) {
        score += 24;
        indicators.push(`Mentions ${brand} but links to an unrelated domain: ${cleanHost}`);
      }
    });
  });

  return { urls, score, indicators: Array.from(new Set(indicators)) };
};

const getRiskMatches = (content) => {
  const matches = riskRules
    .filter((rule) => rule.pattern.test(content))
    .map((rule) => ({
      id: rule.id,
      weight: rule.weight,
      indicator: rule.indicator,
    }));

  const safeMatches = safeSignals
    .filter((rule) => rule.pattern.test(content))
    .map((rule) => ({
      id: "safe_signal",
      weight: rule.weight,
      indicator: rule.indicator,
    }));

  return [...matches, ...safeMatches];
};

const getContentTypeAdjustment = (contentType, content, urlCount) => {
  if (contentType === "url") return urlCount ? 8 : 4;
  if (contentType === "sms" || contentType === "whatsapp") return content.length < 220 ? 6 : 2;
  if (contentType === "phone_call") return /\b(otp|pin|bank|fraud|remote access|anydesk|teamviewer)\b/i.test(content) ? 8 : 0;
  return 0;
};

const getThreatLevel = (score, highRiskRuleCount) => {
  if (score >= 86 || highRiskRuleCount >= 3) return "critical";
  if (score >= 52 || highRiskRuleCount >= 2) return "dangerous";
  if (score >= 22) return "suspicious";
  return "safe";
};

const getConfidenceScore = (score, indicatorCount, contentLength) => {
  const lengthConfidence = contentLength > 80 ? 0.08 : contentLength > 25 ? 0.04 : 0;
  const scoreConfidence = Math.min(0.22, score / 400);
  const indicatorConfidence = Math.min(0.2, indicatorCount * 0.035);

  return Number(Math.min(0.96, 0.58 + lengthConfidence + scoreConfidence + indicatorConfidence).toFixed(2));
};

const getAnalysisText = (threatLevel, contentType, indicators) => {
  if (threatLevel === "critical") {
    return `This ${contentType.replace(/_/g, " ")} contains multiple high-confidence scam or account-takeover signals. Treat it as malicious unless independently proven otherwise.`;
  }

  if (threatLevel === "dangerous") {
    return `This ${contentType.replace(/_/g, " ")} matches a dangerous social-engineering pattern and should not be trusted.`;
  }

  if (threatLevel === "suspicious") {
    return `This ${contentType.replace(/_/g, " ")} has warning signs that require verification before you act.`;
  }

  if (indicators.length) {
    return "Only low-risk or safety-positive signals were found. It still deserves normal verification if money, account access, or personal data is involved.";
  }

  return "No strong scam, phishing, malware, or coercion indicators were detected in the submitted content.";
};

const getRecommendation = (threatLevel, contentType, hasUrls) => {
  if (threatLevel === "critical") {
    return "Do not click links, call numbers, install apps, share OTPs, or make payments. Contact the real organization using a known official channel and report the message.";
  }

  if (threatLevel === "dangerous") {
    return "Stop interaction and verify independently through the official website, app, or phone number. If you already shared information, change passwords and contact your bank or provider.";
  }

  if (threatLevel === "suspicious") {
    return hasUrls
      ? "Open the official website manually instead of using the link, and confirm the request through a trusted channel."
      : "Verify the sender or caller through a trusted channel before replying, paying, or sharing any personal details.";
  }

  if (contentType === "url") {
    return "No major URL risk was detected, but confirm the domain spelling and avoid entering credentials unless you intentionally navigated to the site.";
  }

  return "No immediate threat was detected. Keep using normal caution and never share passwords, OTPs, PINs, or card details through messages or calls.";
};

export const analyzeThreatContent = ({ content, contentType }) => {
  const normalizedContent = normalize(content);
  const urlSignals = analyzeUrlSignals(normalizedContent);
  const riskMatches = getRiskMatches(normalizedContent);
  const rawScore = riskMatches.reduce((total, match) => total + match.weight, 0)
    + urlSignals.score
    + getContentTypeAdjustment(contentType, normalizedContent, urlSignals.urls.length);
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));
  const highRiskRuleCount = riskMatches.filter((match) => match.weight >= 28).length
    + urlSignals.indicators.filter((indicator) => /raw IP|punycode|unrelated domain/i.test(indicator)).length;
  const threatLevel = getThreatLevel(score, highRiskRuleCount);
  const indicators = [
    ...riskMatches.filter((match) => match.weight > 0).map((match) => match.indicator),
    ...urlSignals.indicators,
  ];
  const dedupedIndicators = Array.from(new Set(indicators));

  return {
    threat_level: threatLevel,
    threat_indicators: dedupedIndicators,
    analysis: getAnalysisText(threatLevel, contentType, dedupedIndicators),
    recommendation: getRecommendation(threatLevel, contentType, urlSignals.urls.length > 0),
    confidence_score: getConfidenceScore(score, dedupedIndicators.length, normalizedContent.length),
    risk_score: score,
    detected_urls: urlSignals.urls.map((url) => url.hostname.toLowerCase()),
  };
};
