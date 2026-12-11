import { useState, useEffect } from "react";

const RESUME = `
Name: Manish Kumar
Role: Java Full Stack Developer, 4 years experience
Skills: Java 8/21, Spring Boot, Microservices, Kafka, React.js, AWS, Docker, Jenkins, Harness, MySQL, MongoDB, DynamoDB, Spring Cloud, Hibernate, REST APIs, JUnit, Solace, SonarQube, Veracode, Saga pattern, Event-driven architecture, Spring AI, RAG, CI/CD
Domain: Airlines (current project), distributed systems
Achievements: Reduced API response time by 35%, 40% reduction in debugging time with AI tools, 90%+ unit test coverage
Certifications: Java SE Developer (Infosys), Spring Microservices (Infosys)
`;

const SYSTEM_PROMPT = `You are a job search assistant. Based on the user's resume, search and return Java backend or Java React full-stack developer jobs posted in the last 7 days.

Resume context:
${RESUME}

Rules:
- Return ONLY jobs from: mid-sized startups OR travel/airlines industry companies (like airlines, travel tech, booking platforms, aviation software)
- Location: India or Remote
- Package: >14 LPA (or equivalent, or unspecified but matching seniority)
- Sort by probability of getting shortlisted (match score based on skills overlap, domain fit, experience level)
- Return ONLY valid JSON array, no markdown, no preamble

Each job must have:
{
  "id": "unique string",
  "company": "Company name",
  "role": "Job title",
  "location": "City, India or Remote",
  "package": "e.g. 18-25 LPA or Not disclosed",
  "matchScore": 85,
  "matchReason": "Short reason why this is a strong match",
  "skills": ["Java", "Spring Boot"],
  "postedDate": "X days ago",
  "applyUrl": "https://...",
  "industry": "Airlines" or "Travel Tech" or "Startup",
  "source": "LinkedIn / Naukri / Company Site"
}

Return 8-12 jobs sorted by matchScore descending. Use real company names and real job portals. If a real URL is uncertain, use the company's careers page or a major job portal search URL. Be realistic — only include jobs that actually exist for Java developers in India.`;

const scoreColor = (s) => s >= 80 ? "#16a34a" : s >= 65 ? "#d97706" : "#dc2626";
const scoreBg = (s) => s >= 80 ? "#f0fdf4" : s >= 65 ? "#fffbeb" : "#fef2f2";

export default function JobBundle() {
  const [jobs, setJobs] = useState([]);
  const [saved, setSaved] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("search");
  const [lastSearched, setLastSearched] = useState(null);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    loadSaved();
  }, []);

  const loadSaved = async () => {
    try {
      const r = await window.storage.get("job_bundle_saved");
      if (r) setSaved(JSON.parse(r.value));
    } catch {}
  };

  const persistSaved = async (list) => {
    try { await window.storage.set("job_bundle_saved", JSON.stringify(list)); } catch {}
  };

  const toggleSave = (job) => {
    setSaved(prev => {
      const exists = prev.find(j => j.id === job.id);
      const next = exists ? prev.filter(j => j.id !== job.id) : [...prev, job];
      persistSaved(next);
      return next;
    });
  };

  const isSaved = (id) => saved.some(j => j.id === id);

  const searchJobs = async () => {
    setLoading(true);
    setError("");
    setJobs([]);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 4000,
          tools: [{ type: "web_search_20250305", name: "web_search" }],
          system: SYSTEM_PROMPT,
          messages: [{
            role: "user",
            content: `Search for Java backend and Java React full-stack developer jobs posted in the last 7 days on LinkedIn, Naukri, Indeed, Glassdoor, and company career pages. Focus on: mid-size startups and travel/airlines industry. Location: India or Remote. Package > 14 LPA. Today's date context: May 2026. Return a valid JSON array only.`
          }]
        })
      });
      const data = await res.json();
      const textBlock = data.content?.find(b => b.type === "text");
      if (!textBlock) throw new Error("No response from AI");
      let raw = textBlock.text.replace(/```json|```/g, "").trim();
      const start = raw.indexOf("[");
      const end = raw.lastIndexOf("]");
      if (start === -1) throw new Error("Could not parse job listings");
      raw = raw.slice(start, end + 1);
      const parsed = JSON.parse(raw);
      setJobs(parsed);
      setLastSearched(new Date().toLocaleTimeString());
      setTab("search");
    } catch (e) {
      setError("Search failed: " + e.message + ". Try again.");
    }
    setLoading(false);
  };

  const filtered = tab === "saved" ? saved : jobs.filter(j => {
    if (filter === "all") return true;
    if (filter === "airlines") return j.industry?.toLowerCase().includes("airline") || j.industry?.toLowerCase().includes("aviation");
    if (filter === "travel") return j.industry?.toLowerCase().includes("travel");
    if (filter === "startup") return j.industry?.toLowerCase().includes("startup");
    return true;
  });

  return (
    <div style={{ fontFamily: "var(--font-sans)", padding: "1rem 0", color: "var(--color-text-primary)" }}>
      <h2 style={{ fontSize: 20, fontWeight: 500, margin: "0 0 4px" }}>
        <i className="ti ti-briefcase" style={{ marginRight: 8, fontSize: 20 }} aria-hidden="true" />
        Job Bundle
      </h2>
      <p style={{ fontSize: 13, color: "var(--color-text-secondary)", margin: "0 0 20px" }}>
        AI-powered job search • Java & Full-Stack • India / Remote • &gt;14 LPA
      </p>

      <button
        onClick={searchJobs}
        disabled={loading}
        style={{
          width: "100%", padding: "12px", fontSize: 15, fontWeight: 500,
          background: loading ? "var(--color-background-secondary)" : "var(--color-text-primary)",
          color: loading ? "var(--color-text-secondary)" : "var(--color-background-primary)",
          border: "none", borderRadius: "var(--border-radius-md)", cursor: loading ? "not-allowed" : "pointer",
          marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "center", gap: 8
        }}
      >
        {loading
          ? <><i className="ti ti-loader-2" style={{ fontSize: 18 }} aria-hidden="true" /> Searching jobs across LinkedIn, Naukri, Indeed…</>
          : <><i className="ti ti-search" style={{ fontSize: 18 }} aria-hidden="true" /> Search Jobs (Last 7 Days)</>
        }
      </button>

      {lastSearched && (
        <p style={{ fontSize: 12, color: "var(--color-text-tertiary)", marginBottom: 12 }}>
          Last searched at {lastSearched} · {jobs.length} jobs found
        </p>
      )}

      {error && (
        <div style={{ background: "var(--color-background-danger)", color: "var(--color-text-danger)", padding: "10px 14px", borderRadius: "var(--border-radius-md)", fontSize: 13, marginBottom: 14 }}>
          <i className="ti ti-alert-circle" style={{ marginRight: 6 }} aria-hidden="true" />{error}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {["search", "saved"].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: "6px 16px", fontSize: 13, borderRadius: "var(--border-radius-md)",
            border: "0.5px solid var(--color-border-secondary)",
            background: tab === t ? "var(--color-text-primary)" : "transparent",
            color: tab === t ? "var(--color-background-primary)" : "var(--color-text-secondary)",
            cursor: "pointer", fontWeight: tab === t ? 500 : 400
          }}>
            {t === "search" ? `Results (${jobs.length})` : `Saved (${saved.length})`}
          </button>
        ))}
        {tab === "search" && jobs.length > 0 && (
          <select value={filter} onChange={e => setFilter(e.target.value)} style={{
            marginLeft: "auto", fontSize: 12, padding: "4px 10px",
            borderRadius: "var(--border-radius-md)", border: "0.5px solid var(--color-border-secondary)",
            background: "var(--color-background-secondary)", color: "var(--color-text-secondary)"
          }}>
            <option value="all">All industries</option>
            <option value="airlines">Airlines / Aviation</option>
            <option value="travel">Travel Tech</option>
            <option value="startup">Startup</option>
          </select>
        )}
      </div>

      {filtered.length === 0 && !loading && (
        <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--color-text-tertiary)" }}>
          <i className="ti ti-search" style={{ fontSize: 36, display: "block", marginBottom: 8 }} aria-hidden="true" />
          <p style={{ margin: 0, fontSize: 14 }}>
            {tab === "saved" ? "No saved jobs yet. Search and save jobs you like." : "Click 'Search Jobs' to find relevant openings."}
          </p>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {filtered.map(job => (
          <div key={job.id} style={{
            background: "var(--color-background-primary)",
            border: "0.5px solid var(--color-border-tertiary)",
            borderRadius: "var(--border-radius-lg)",
            padding: "14px 16px"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                  <span style={{ fontSize: 15, fontWeight: 500 }}>{job.role}</span>
                  <span style={{
                    fontSize: 11, padding: "2px 8px", borderRadius: "var(--border-radius-md)",
                    background: scoreBg(job.matchScore), color: scoreColor(job.matchScore), fontWeight: 500
                  }}>
                    {job.matchScore}% match
                  </span>
                </div>
                <p style={{ margin: "0 0 6px", fontSize: 14, color: "var(--color-text-secondary)", fontWeight: 500 }}>
                  {job.company}
                </p>
                <div style={{ display: "flex", gap: 12, fontSize: 12, color: "var(--color-text-tertiary)", flexWrap: "wrap", marginBottom: 8 }}>
                  <span><i className="ti ti-map-pin" style={{ fontSize: 13, verticalAlign: -1, marginRight: 3 }} aria-hidden="true" />{job.location}</span>
                  <span><i className="ti ti-currency-rupee" style={{ fontSize: 13, verticalAlign: -1, marginRight: 3 }} aria-hidden="true" />{job.package}</span>
                  <span><i className="ti ti-clock" style={{ fontSize: 13, verticalAlign: -1, marginRight: 3 }} aria-hidden="true" />{job.postedDate}</span>
                  <span style={{
                    background: "var(--color-background-info)", color: "var(--color-text-info)",
                    padding: "1px 6px", borderRadius: "var(--border-radius-md)"
                  }}>{job.industry}</span>
                </div>
                <p style={{ margin: "0 0 8px", fontSize: 12, color: "var(--color-text-secondary)", lineHeight: 1.5 }}>
                  <i className="ti ti-sparkles" style={{ fontSize: 12, marginRight: 4 }} aria-hidden="true" />
                  {job.matchReason}
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                  {(job.skills || []).slice(0, 6).map(s => (
                    <span key={s} style={{
                      fontSize: 11, padding: "2px 8px", background: "var(--color-background-secondary)",
                      borderRadius: "var(--border-radius-md)", color: "var(--color-text-secondary)",
                      border: "0.5px solid var(--color-border-tertiary)"
                    }}>{s}</span>
                  ))}
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-end", flexShrink: 0 }}>
                <button onClick={() => toggleSave(job)} title={isSaved(job.id) ? "Unsave" : "Save"} style={{
                  background: "transparent", border: "0.5px solid var(--color-border-secondary)",
                  borderRadius: "var(--border-radius-md)", padding: "6px 8px", cursor: "pointer",
                  color: isSaved(job.id) ? "#d97706" : "var(--color-text-secondary)", fontSize: 16
                }}>
                  <i className={isSaved(job.id) ? "ti ti-bookmark-filled" : "ti ti-bookmark"} aria-label={isSaved(job.id) ? "Saved" : "Save job"} />
                </button>
                <a href={job.applyUrl} target="_blank" rel="noopener noreferrer" style={{
                  fontSize: 12, padding: "6px 12px", borderRadius: "var(--border-radius-md)",
                  border: "0.5px solid var(--color-border-secondary)", textDecoration: "none",
                  color: "var(--color-text-primary)", display: "flex", alignItems: "center", gap: 4,
                  background: "var(--color-background-secondary)"
                }}>
                  Apply <i className="ti ti-external-link" style={{ fontSize: 12 }} aria-hidden="true" />
                </a>
                <span style={{ fontSize: 11, color: "var(--color-text-tertiary)" }}>{job.source}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}