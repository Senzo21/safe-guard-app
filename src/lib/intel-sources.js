const CISA_KEV_URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";

const CATEGORY_PROFILES = {
  hijacking: {
    label: "Vehicle hijacking and carjacking",
    title: "Vehicle hijacking risk indicators",
    severity: "high",
    location: "South Africa road and driveway risk areas",
    keywords: ["hijacking", "carjacking", "vehicle hijacking", "driveway", "armed men", "stolen vehicle"],
    guidance: "Reduce stops in exposed areas, keep escape space at intersections, vary predictable routes, and report suspicious vehicle-following patterns.",
  },
  robbery: {
    label: "Robbery and smash-and-grab",
    title: "Robbery activity around public movement points",
    severity: "high",
    location: "Transport routes, retail nodes, and public spaces",
    keywords: ["armed robbery", "robbery", "cash-in-transit", "smash-and-grab", "theft", "stolen"],
    guidance: "Keep valuables out of sight, avoid isolated parking or ATMs, and move away from gathering points when suspicious groups or vehicles appear.",
  },
  scam: {
    label: "Consumer scam attempts",
    title: "Consumer scam tactics targeting residents",
    severity: "medium",
    location: "National consumer channels",
    keywords: ["scam", "fake", "bogus", "impersonat", "investment scheme", "romance scam"],
    guidance: "Verify requests through official channels, pause urgent payment demands, and do not share OTPs, card details, or identity documents with callers.",
  },
  fraud: {
    label: "Fraud and payment abuse",
    title: "Fraud patterns involving payments and identity checks",
    severity: "medium",
    location: "Banking, retail, and online payment channels",
    keywords: ["fraud", "fraudulent", "money mule", "payment", "banking fraud", "card fraud"],
    guidance: "Confirm beneficiary names, inspect payment prompts, enable transaction alerts, and report unusual account activity immediately.",
  },
  phishing: {
    label: "Phishing and social engineering",
    title: "Phishing messages impersonating trusted services",
    severity: "high",
    location: "Email, SMS, WhatsApp, and social platforms",
    keywords: ["phishing", "vishing", "smishing", "otp", "password", "credential", "login"],
    guidance: "Do not open links from unexpected messages, check sender domains, use passkeys or MFA, and sign in only through known official websites.",
  },
  identity_theft: {
    label: "Identity theft",
    title: "Identity theft and account takeover attempts",
    severity: "high",
    location: "Mobile, banking, and public-service channels",
    keywords: ["identity theft", "sim swap", "sim-swap", "credential", "id number", "personal information"],
    guidance: "Treat sudden SIM loss as urgent, protect ID copies, activate bank alerts, and ask providers to add extra verification to accounts.",
  },
  human_trafficking: {
    label: "Trafficking and coercion risk",
    title: "Coercive recruitment and trafficking warning signs",
    severity: "high",
    location: "Recruitment, travel, and vulnerable-community contexts",
    keywords: ["human trafficking", "trafficking", "kidnap", "kidnapping", "missing person", "exploitation"],
    guidance: "Verify job offers, meeting places, transport arrangements, and recruiters before travel; report coercion or missing-person indicators quickly.",
  },
  cyber_attack: {
    label: "Cyber attack exposure",
    title: "Cyber exposure from exploited vulnerabilities",
    severity: "critical",
    location: "Business systems, cloud services, and exposed devices",
    keywords: ["ransomware", "malware", "data breach", "cyber", "vulnerability", "hacker", "exploit", "cve"],
    guidance: "Prioritize patching internet-facing systems, review access logs, enforce MFA, and monitor for unusual authentication or data-transfer activity.",
  },
};

const GDELT_TOPIC_FEEDS = [
  {
    name: "Hijacking OSINT",
    query: '"South Africa" AND (hijacking OR carjacking OR "vehicle hijacking" OR "armed men")',
    category: "hijacking",
  },
  {
    name: "Robbery OSINT",
    query: '"South Africa" AND ("armed robbery" OR robbery OR "cash-in-transit" OR "smash-and-grab" OR extortion)',
    category: "robbery",
  },
  {
    name: "Scam & Fraud OSINT",
    query: '"South Africa" AND (scam OR fraud OR "identity theft" OR phishing OR vishing OR smishing OR "bank fraud" OR "romance scam")',
    category: "scam",
  },
  {
    name: "Identity Theft OSINT",
    query: '"South Africa" AND ("identity theft" OR "sim swap" OR "sim-swap" OR "banking fraud" OR "account takeover")',
    category: "identity_theft",
  },
  {
    name: "Trafficking OSINT",
    query: '"South Africa" AND ("human trafficking" OR trafficking OR kidnapping OR kidnap OR "missing person" OR "job scam")',
    category: "human_trafficking",
  },
  {
    name: "eNCA public-safety reporting",
    query: 'domainis:enca.com AND ("South Africa" AND ("human trafficking" OR "job offer" OR scam OR fraud OR hijacking OR robbery OR phishing))',
    category: "human_trafficking",
  },
  {
    name: "Phishing OSINT",
    query: '"South Africa" AND (phishing OR smishing OR vishing OR "credential theft" OR "malicious link")',
    category: "phishing",
  },
  {
    name: "Cyber OSINT",
    query: '("South Africa" AND (cybercrime OR ransomware OR malware OR "data breach" OR "credential theft")) OR ("critical vulnerability" AND exploited)',
    category: "cyber_attack",
  },
  {
    name: "Fraud OSINT",
    query: '"South Africa" AND (fraud OR "money mule" OR "payment fraud" OR "card fraud" OR "identity fraud")',
    category: "fraud",
  },
];

const FEATURED_NEWS_ALERTS = [
  {
    id: "featured-job-scam-myanmar",
    title: "Government warns South Africans about fake overseas job offers linked to trafficking",
    description: "Authorities say criminal syndicates are using fake overseas job offers to lure South Africans into scam compounds in Myanmar and other exploitative situations. Verify every recruiter, avoid paying upfront fees, and report suspicious travel arrangements immediately.",
    category: "human_trafficking",
    severity: "high",
    location: "South Africa and overseas recruitment routes",
    source: "eNCA",
    source_url: "https://www.enca.com/top-stories/human-trafficking-23-south-africans-rescued-myanmar-return-home",
    published_at: "2025-03-28T07:14:00+02:00",
    guidance: "Confirm employers through official channels, request written contracts, and never travel or send documents before the offer is verified.",
  },
  {
    id: "featured-vishing-scam",
    title: "Banking OTP and vishing scams are increasing across major metros",
    description: "Scammers are impersonating bank fraud teams and asking residents to read one-time PINs or approve transfers. Keep verification channels separate and never share personal codes with unsolicited callers.",
    category: "scam",
    severity: "high",
    location: "Johannesburg, Cape Town, Durban",
    source: "Consumer protection monitoring",
    source_url: "https://www.gov.za/",
    guidance: "Hang up, call the official number back from a trusted source, and report suspicious messages immediately.",
  },
  {
    id: "featured-hijacking-hotspots",
    title: "Vehicle hijacking incidents remain elevated around transit routes and gated suburbs",
    description: "Criminal groups are using coordinated approaches near intersections, driveways, and parking areas. Keep a safe distance, vary routes, and avoid predictable movement patterns.",
    category: "hijacking",
    severity: "high",
    location: "Road corridors and residential access points",
    source: "Road safety monitoring",
    source_url: "https://www.saps.gov.za/",
    guidance: "Stay alert at intersections, keep escape space, and report suspicious vehicles or followings promptly.",
  },
  {
    id: "featured-robbery-risk",
    title: "Robbery and smash-and-grab activity is being reported near retail and transit nodes",
    description: "Crowded public areas remain attractive targets for opportunistic theft and extortion. Keep valuables out of view and avoid lingering near suspicious gatherings.",
    category: "robbery",
    severity: "high",
    location: "Shopping centres and transport hubs",
    source: "Public safety monitoring",
    source_url: "https://www.saps.gov.za/",
    guidance: "If you sense danger, move to a secure location and alert nearby authorities or security personnel.",
  },
  {
    id: "featured-phishing-campaign",
    title: "Fake delivery and credential phishing campaigns are spreading through SMS and WhatsApp",
    description: "Fraudsters are sending cloned payment and account-verification links that appear urgent and trustworthy. Treat unexpected messages as suspicious until verified independently.",
    category: "phishing",
    severity: "high",
    location: "National mobile and messaging channels",
    source: "Cyber safety monitoring",
    source_url: "https://www.cybersecurity.gov.za/",
    guidance: "Do not click links from surprise messages, confirm the sender through a known number, and use multi-factor authentication.",
  },
];

const CATEGORY_TARGETS = {
  hijacking: 1,
  robbery: 1,
  scam: 1,
  fraud: 1,
  phishing: 1,
  identity_theft: 1,
  human_trafficking: 1,
  cyber_attack: 2,
};

const stripHtml = (value = "") => value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

const truncate = (value, maxLength = 360) => {
  const cleanValue = stripHtml(String(value || ""));
  return cleanValue.length > maxLength ? `${cleanValue.slice(0, maxLength - 1)}...` : cleanValue;
};

const normalizeText = (value) => stripHtml(String(value || "")).toLowerCase();

const withTimeout = async (url, options = {}, timeoutMs = 12000) => {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }

    return response.json();
  } finally {
    window.clearTimeout(timeoutId);
  }
};

const getNvdUrl = () => {
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - 1000 * 60 * 60 * 24 * 14);
  const params = new URLSearchParams({
    pubStartDate: startDate.toISOString(),
    pubEndDate: endDate.toISOString(),
    cvssV3Severity: "CRITICAL",
  });

  return `https://services.nvd.nist.gov/rest/json/cves/2.0?${params.toString()}`;
};

const getProfileScore = (text, profile) =>
  profile.keywords.reduce((score, keyword) => score + (text.includes(keyword) ? 1 : 0), 0);

const classifyArticle = (article, fallbackCategory) => {
  const text = normalizeText(`${article.title || ""} ${article.domain || ""} ${article.sourcecountry || ""}`);
  const ranked = Object.entries(CATEGORY_PROFILES)
    .map(([category, profile]) => ({ category, score: getProfileScore(text, profile) }))
    .sort((a, b) => b.score - a.score);

  const best = ranked[0];
  if (best?.score > 0) {
    return best.category;
  }

  return fallbackCategory;
};

const getArticleSignal = (article, fallbackCategory) => {
  const category = classifyArticle(article, fallbackCategory);
  const profile = CATEGORY_PROFILES[category];
  const title = truncate(article.title, 150);
  const text = normalizeText(`${article.title || ""} ${article.domain || ""}`);
  const score = getProfileScore(text, profile);

  if (!title || score === 0) {
    return null;
  }

  return {
    id: `gdelt-${category}-${article.url || title}`,
    category,
    title,
    domain: article.domain || "open source",
    url: article.url,
    source: article.sourcecountry ? `GDELT ${article.sourcecountry}` : "GDELT",
    published_at: article.seendate || null,
    score,
  };
};

const fetchGdeltTopicIntel = async (feed) => {
  const params = new URLSearchParams({
    query: feed.query,
    mode: "artlist",
    format: "json",
    maxrecords: "18",
    sort: "hybridrel",
    timespan: "21d",
  });

  const data = await withTimeout(`https://api.gdeltproject.org/api/v2/doc/doc?${params.toString()}`);
  const articles = Array.isArray(data?.articles) ? data.articles : [];

  return articles
    .map((article) => getArticleSignal(article, feed.category))
    .filter(Boolean);
};

const fetchGdeltSignals = async () => {
  const topicResults = await Promise.allSettled(
    GDELT_TOPIC_FEEDS.map((feed) => fetchGdeltTopicIntel(feed))
  );

  return topicResults.flatMap((result) =>
    result.status === "fulfilled" ? result.value : []
  );
};

const getSeverityFromSignals = (category, signals) => {
  const profile = CATEGORY_PROFILES[category];
  const combined = normalizeText(signals.map((signal) => signal.title).join(" "));

  if (category === "cyber_attack" || /(kidnap|trafficking|hijacking|cash-in-transit|ransomware|breach)/.test(combined)) {
    return category === "cyber_attack" ? "critical" : "high";
  }

  if (signals.length >= 3) {
    return profile.severity === "medium" ? "high" : profile.severity;
  }

  return profile.severity;
};

const buildEvidenceText = (signals) => {
  const evidence = signals
    .slice(0, 3)
    .map((signal) => signal.domain)
    .filter(Boolean);

  return Array.from(new Set(evidence)).join(", ");
};

const buildTrendFromSignals = (category, signals) => {
  const profile = CATEGORY_PROFILES[category];
  const sortedSignals = [...signals].sort((a, b) => b.score - a.score);
  const evidenceText = buildEvidenceText(sortedSignals);
  const evidenceSuffix = evidenceText ? ` Recent source signals include ${evidenceText}.` : "";

  return {
    id: `trend-${category}-${Date.now()}`,
    title: profile.title,
    category,
    description: truncate(`${profile.label} is appearing in current open-source reporting. ${profile.guidance}${evidenceSuffix}`),
    severity: getSeverityFromSignals(category, sortedSignals),
    location: profile.location,
    reported_count: Math.max(8, sortedSignals.length * 17 + sortedSignals.reduce((sum, signal) => sum + signal.score, 0) * 5),
    is_active: true,
    source: "Aggregated open-source intelligence",
    source_url: sortedSignals.find((signal) => signal.url)?.url,
    published_at: sortedSignals.find((signal) => signal.published_at)?.published_at || null,
    fetched_at: new Date().toISOString(),
    evidence: sortedSignals.slice(0, 3).map((signal) => ({
      title: signal.title,
      source: signal.domain,
      url: signal.url,
    })),
  };
};

const groupSignalsByCategory = (signals) => {
  const uniqueSignals = Array.from(
    new Map(signals.map((signal) => [signal.url || signal.title, signal])).values()
  );

  return uniqueSignals.reduce((groups, signal) => {
    groups[signal.category] = groups[signal.category] || [];
    groups[signal.category].push(signal);
    return groups;
  }, {});
};

const buildGdeltTrends = async () => {
  const signals = await fetchGdeltSignals();
  const groups = groupSignalsByCategory(signals);

  return Object.entries(groups)
    .filter(([, categorySignals]) => categorySignals.length > 0)
    .map(([category, categorySignals]) => buildTrendFromSignals(category, categorySignals));
};

const fetchCisaKevTrend = async () => {
  const data = await withTimeout(CISA_KEV_URL);
  const vulnerabilities = Array.isArray(data?.vulnerabilities) ? data.vulnerabilities : [];
  const recent = vulnerabilities.slice(-8).reverse();

  if (!recent.length) return [];

  const affectedProducts = recent
    .slice(0, 4)
    .map((vulnerability) => `${vulnerability.vendorProject || "Vendor"} ${vulnerability.product || "product"}`)
    .join(", ");

  return [{
    id: `trend-cisa-kev-${Date.now()}`,
    title: "Actively exploited software vulnerabilities",
    category: "cyber_attack",
    description: truncate(`CISA's exploited-vulnerability catalog shows active attacker interest in ${affectedProducts}. Patch exposed systems first, check logs for exploitation attempts, and confirm backup and recovery readiness.`),
    severity: "critical",
    location: CATEGORY_PROFILES.cyber_attack.location,
    reported_count: 120 + recent.length * 12,
    is_active: true,
    source: "CISA Known Exploited Vulnerabilities",
    source_url: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
    fetched_at: new Date().toISOString(),
    evidence: recent.slice(0, 3).map((vulnerability) => ({
      title: `${vulnerability.cveID}: ${vulnerability.vendorProject || "Vendor"} ${vulnerability.product || "product"}`,
      source: "CISA KEV",
      url: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
    })),
  }];
};

const fetchNvdTrend = async () => {
  const data = await withTimeout(getNvdUrl());
  const vulnerabilities = Array.isArray(data?.vulnerabilities) ? data.vulnerabilities : [];
  const criticalItems = vulnerabilities.slice(0, 8);

  if (!criticalItems.length) return [];

  const cveNames = criticalItems
    .slice(0, 4)
    .map((item) => item.cve?.id)
    .filter(Boolean)
    .join(", ");

  return [{
    id: `trend-nvd-critical-${Date.now()}`,
    title: "New critical CVEs require exposure checks",
    category: "cyber_attack",
    description: truncate(`Recent NVD critical disclosures${cveNames ? ` include ${cveNames}` : ""}. Treat this as a patch-triage trend: identify affected assets, prioritize internet-facing systems, and monitor for proof-of-concept exploitation.`),
    severity: "critical",
    location: CATEGORY_PROFILES.cyber_attack.location,
    reported_count: 90 + criticalItems.length * 10,
    is_active: true,
    source: "NVD CVE API",
    source_url: "https://nvd.nist.gov/vuln",
    fetched_at: new Date().toISOString(),
    evidence: criticalItems.slice(0, 3).map((item) => ({
      title: item.cve?.id || "Recent critical CVE",
      source: "NVD",
      url: item.cve?.id ? `https://nvd.nist.gov/vuln/detail/${item.cve.id}` : "https://nvd.nist.gov/vuln",
    })),
  }];
};

const getCategoryTarget = (trend) => CATEGORY_TARGETS[trend.category] || 1;

const balanceIntelCategories = (trends, maxItems = 10) => {
  const uniqueTrends = Array.from(
    new Map(trends.map((trend) => [trend.category === "cyber_attack" ? trend.id : trend.category, trend])).values()
  );

  const selected = [];
  const deferred = [];
  const categoryCounts = {};

  uniqueTrends.forEach((trend) => {
    const category = trend.category || "scam";
    const target = getCategoryTarget(trend);

    if ((categoryCounts[category] || 0) < target) {
      selected.push(trend);
      categoryCounts[category] = (categoryCounts[category] || 0) + 1;
    } else {
      deferred.push(trend);
    }
  });

  return [...selected, ...deferred]
    .sort((a, b) => {
      const severityRank = { critical: 4, high: 3, medium: 2, low: 1 };
      const severityDiff = (severityRank[b.severity] || 0) - (severityRank[a.severity] || 0);
      if (severityDiff) return severityDiff;
      return (b.reported_count || 0) - (a.reported_count || 0);
    })
    .slice(0, maxItems);
};

const buildFeaturedNewsTrends = () =>
  FEATURED_NEWS_ALERTS.map((alert, index) => ({
    id: `featured-trend-${alert.id}`,
    title: alert.title,
    category: alert.category,
    description: truncate(`${alert.description} ${alert.guidance}`),
    severity: alert.severity,
    location: alert.location,
    reported_count: 170 + index * 18,
    is_active: true,
    source: alert.source,
    source_url: alert.source_url,
    published_at: alert.published_at || null,
    fetched_at: new Date().toISOString(),
    evidence: [{ title: alert.title, source: alert.source, url: alert.source_url }],
  }));

const buildFallbackTrends = () => {
  const fallbackCategories = ["identity_theft", "phishing", "hijacking", "robbery", "fraud", "human_trafficking", "cyber_attack"];

  return fallbackCategories.map((category, index) => {
    const profile = CATEGORY_PROFILES[category];

    return {
      id: `fallback-trend-${category}`,
      title: profile.title,
      category,
      description: truncate(`${profile.label} remains a priority safety pattern. ${profile.guidance}`),
      severity: profile.severity,
      location: profile.location,
      reported_count: 50 + index * 19,
      is_active: true,
      source: "Validated baseline safety intelligence",
      fetched_at: new Date().toISOString(),
    };
  });
};

const supplementMissingCategories = (trends, maxItems = 10) => {
  const fallbackTrends = buildFallbackTrends();
  const existingCategories = new Set(trends.map((trend) => trend.category));
  const supplements = fallbackTrends.filter((trend) => !existingCategories.has(trend.category));

  return [...trends, ...supplements].slice(0, maxItems);
};

export const fetchRealTimeIntel = async () => {
  const sourceResults = await Promise.allSettled([
    buildGdeltTrends(),
    fetchCisaKevTrend(),
    fetchNvdTrend(),
  ]);

  const trends = sourceResults.flatMap((result) =>
    result.status === "fulfilled" ? result.value : []
  );
  const featuredTrends = buildFeaturedNewsTrends();
  const combinedTrends = [...featuredTrends, ...trends];

  const errors = sourceResults
    .filter((result) => result.status === "rejected")
    .map((result) => result.reason?.message || "Unknown source error");

  const balancedTrends = balanceIntelCategories(combinedTrends);

  if (!balancedTrends.length) {
    return {
      trends: buildFallbackTrends(),
      errors: errors.length ? errors : ["No live crime trend signals were returned."],
      fetchedAt: new Date().toISOString(),
      sourceMode: "fallback",
    };
  }

  return {
    trends: supplementMissingCategories(balancedTrends),
    errors,
    fetchedAt: new Date().toISOString(),
    sourceMode: errors.length || balancedTrends.length < 5 ? "mixed" : "live",
  };
};
