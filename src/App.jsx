import React, { useState, useEffect, useRef, useCallback } from "react";
import { ChevronRight, ChevronLeft, Brain, Activity, Users, Award, ArrowRight, ExternalLink, UserCog, Package, Star, Globe, Plus, Trash2, Pencil, X, LogOut, Clock, Handshake, FlaskConical, Mail, Lock } from "lucide-react";
import { subscribeToData, saveData, uploadImage, imagePath } from "./db.js";
import { auth } from "./firebase.js";
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from "firebase/auth";

const ICON_MAP = { Brain, Activity, Users, Globe, Star, Package, FlaskConical };
function getIcon(n) { return ICON_MAP[n] || Brain; }
function nid(a) { return a.length ? Math.max(...a.map(x => x.id)) + 1 : 1; }

// Image → base64 for preview + upload
function toBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onerror = rej;
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX = 800;
        let w = img.width, h = img.height;
        if (w > h) { if (w > MAX) { h = h * MAX / w; w = MAX; } }
        else { if (h > MAX) { w = w * MAX / h; h = MAX; } }
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        res(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = rej;
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
}

// Hook: subscribe to Firestore collection, fallback to defaults
function useFirestoreData(key, defaults) {
  const [data, setData] = useState(defaults);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const unsub = subscribeToData(key, (items) => {
        if (items !== null) setData(items);
        setLoaded(true);
      });
      return () => { try { unsub(); } catch(e) {} };
    } catch (e) {
      console.error("Firestore hook error:", e);
      setLoaded(true); // use defaults
      return () => {};
    }
  }, [key]);
  return [data, setData, loaded];
}

// Error boundary to catch crashes
class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error("[CAIR] ErrorBoundary caught:", error, info); }
  render() {
    if (this.state.error) {
      return (
        <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:40,fontFamily:"Poppins,sans-serif",textAlign:"center"}}>
          <h2 style={{color:"#4c0033",marginBottom:12}}>Something went wrong</h2>
          <p style={{color:"#8a7580",fontSize:14,maxWidth:400,marginBottom:20}}>{this.state.error.message}</p>
          <button onClick={() => window.location.reload()} style={{background:"#4c0033",color:"#fff",border:"none",padding:"12px 24px",borderRadius:8,cursor:"pointer",fontFamily:"Poppins",fontWeight:600}}>Reload</button>
        </div>
      );
    }
    return this.props.children;
  }
}

const CAIR_EMAIL = "contact@coralairesearch.com";

const D_TEAM = [
  { id:1, name:"Burhan Latief Dar", role:"Co-Founder & Data Scientist", initials:"BD", color:"#4c0033", bio:"Leads data science and algorithm development. Architected the Vertical algorithm (Fed-CPA v2) and the Diagonal platform for preclinical neurodegenerative detection.", img:"", email:"burhan@coralairesearch.com" },
  { id:2, name:"Dr. Shafaq Muzafar", role:"Co-Founder & Medical Sciences Lead", initials:"SM", color:"#6b1a4a", bio:"Leads biomarker validation and ensures Diagonal's scientific foundation aligns with clinical standards.", img:"", email:"shafaq@coralairesearch.com" },
  { id:3, name:"Zulkifl Hussain Rabbani", role:"Co-Founder & Computational Physics", initials:"ZR", color:"#8a3562", bio:"PhD candidate contributing to Vertical's variational entropy-based reconciliation and convergence guarantees.", img:"", email:"zulkifl@coralairesearch.com" },
  { id:4, name:"Ayesha Khan", role:"ML Engineer", initials:"AK", color:"#a04d79", bio:"Builds and optimizes federated learning pipelines across hospital networks.", img:"", email:"" },
  { id:5, name:"Ravi Mehta", role:"Backend Engineer", initials:"RM", color:"#4c0033", bio:"Architects server infrastructure and APIs for secure data communication.", img:"", email:"" },
  { id:6, name:"Fatima Noor", role:"Clinical Research Associate", initials:"FN", color:"#6b1a4a", bio:"Coordinates with hospital partners for clinical validation studies.", img:"", email:"" },
  { id:7, name:"Arjun Patel", role:"Frontend Developer", initials:"AP", color:"#8a3562", bio:"Designs physician-facing interfaces for Diagonal and Osler.", img:"", email:"" },
  { id:8, name:"Sara Rizvi", role:"Data Privacy Officer", initials:"SR", color:"#a04d79", bio:"Ensures compliance with HIPAA, DISHA, and GDPR regulations.", img:"", email:"" },
  { id:9, name:"Omar Siddiqui", role:"DevOps Engineer", initials:"OS", color:"#4c0033", bio:"Manages cloud infrastructure and CI/CD pipelines.", img:"", email:"" },
  { id:10, name:"Priya Sharma", role:"UX Researcher", initials:"PS", color:"#6b1a4a", bio:"Conducts user research with clinicians to optimize workflows.", img:"", email:"" },
];

const D_PRODUCTS = [
  { id:1, name:"Diagonal", tagline:"Preclinical Neurodegenerative Detection", icon:"Brain", description:"A federated AI platform for detecting neurodegenerative disorders years before symptoms appear. Tier 1 screens routine blood biomarkers already collected at hospitals; Tier 2 triggers confirmatory AD-specific tests only when anomalies are flagged.", features:"Federated Causal Discovery,Blood-Based Biomarker Screening,Two-Tier Architecture,Privacy-Preserving", img:"/diagonal.png", link:"https://www.diagonalcair.com" },
  { id:2, name:"Osler", tagline:"India's SovereignAI LLM", icon:"Activity", description:"Osler is India's answer to the global LLM race — a competitive large language model built from India, for India. Championing the SovereignAI movement, Osler goes head-to-head with Western LLMs like GPT, Claude, and Gemini, while prioritizing data sovereignty, local context understanding, and the unique needs of India's 1.4 billion people. Built to ensure India's AI future is owned by India.", features:"SovereignAI Architecture,Competitive with GPT/Claude/Gemini,Built for Indian Context,Data Sovereignty First", img:"/osler.png", link:"https://www.myosler.com" },
];

const D_FEATURED = [
  { id:1, event:"Web Summit Qatar 2026", type:"Event", description:"CoralAI Research was featured at Web Summit Qatar 2026, showcasing Diagonal's federated AI platform to a global audience of investors, founders, and technology leaders.", img:"", link:"https://qatar.websummit.com/appearances/qat26/49cca73f-ba82-452e-8e81-fdde546bc505/coralai-research/" },
  { id:2, event:"KNS Coverage", type:"Press", description:"CoralAI's innovative approach to federated causal discovery and early-stage neurodegeneration screening was highlighted in KNS articles.", img:"", link:"https://www.knskashmir.com/kashmiri-origin-trio-s-ai-startup-makes-waves-in-global-health-tech-202372" },
];

const D_TIMELINE = [
  { id:1, date:"October 2025", title:"CoralAI Research Founded", desc:"Three co-founders came together with a shared vision: detecting neurodegeneration before symptoms appear, using AI and federated learning.", img:"" },
  { id:2, date:"November 2025", title:"Fed-CPA v1 Research Completed", desc:"Initial clustered federated aggregation research concluded at Pace University, laying the foundation for what would become Vertical.", img:"" },
  { id:3, date:"December 2025", title:"CAIR Registered in Hyderabad", desc:"CoralAI Research officially registered as a company in Hyderabad, India.", img:"" },
  { id:4, date:"January 2026", title:"Vertical (Fed-CPA v2) Validated", desc:"The core algorithm powering Diagonal was validated — replacing gradient-based similarity with Jensen-Shannon Divergence.", img:"" },
  { id:5, date:"February 2026", title:"Web Summit Qatar 2026", desc:"CoralAI was featured at Web Summit Qatar, presenting Diagonal to a global audience.", img:"" },
  { id:6, date:"March 2026", title:"Diagonal Demo & KNS Feature", desc:"Working investor demo completed. KNS published coverage of the team's global health-tech journey.", img:"" },
];

const STAT_DATA = [
  { n:"55M+", l:"People Living with Dementia Globally", info:"According to the World Health Organization, over 55 million people worldwide are living with dementia, with nearly 10 million new cases diagnosed every year.", source:"https://www.who.int/news-room/fact-sheets/detail/dementia", sourceLabel:"WHO Fact Sheet" },
  { n:"10M", l:"New Cases Every Year", info:"The global incidence of dementia is approximately 10 million new cases per year, meaning one new case every 3.2 seconds.", source:"https://www.alzint.org/about/dementia-facts-figures/", sourceLabel:"Alzheimer's Disease International" },
  { n:"75%", l:"Cases Undiagnosed Early", info:"An estimated 75% of people with dementia worldwide have not been diagnosed, missing the critical window for early intervention and planning.", source:"https://www.who.int/news-room/fact-sheets/detail/dementia", sourceLabel:"WHO Report" },
  { n:"<2%", l:"Effective Early Treatments Available", info:"Despite decades of research, fewer than 2% of clinical trials for Alzheimer's treatments have succeeded, and effective early-stage therapies remain extremely limited.", source:"https://www.nature.com/articles/s41591-023-02314-1", sourceLabel:"Nature Medicine" },
];

// ═══════════════════════════════════════════
// ROUTING: completely separate admin and public
// ═══════════════════════════════════════════
const IS_ADMIN = window.location.pathname.includes('admin') ||
                 window.location.search.includes('admin') ||
                 window.location.hash.includes('admin');

console.log("[CAIR] URL:", window.location.href, "IS_ADMIN:", IS_ADMIN);

export default function AppWrapper() {
  console.log("[CAIR] AppWrapper rendering, IS_ADMIN:", IS_ADMIN);
  return <ErrorBoundary>{IS_ADMIN ? <AdminApp /> : <PublicApp />}</ErrorBoundary>;
}

// ── PUBLIC APP: has loader, shows site ──
function PublicApp() {
  const [loaderPhase, setLoaderPhase] = useState("loading");
  const [team, setTeam, teamLoaded] = useFirestoreData("team", D_TEAM);
  const [products, setProducts, prodLoaded] = useFirestoreData("products", D_PRODUCTS);
  const [featured, setFeatured, featLoaded] = useFirestoreData("featured", D_FEATURED);
  const [timeline, setTimeline, timeLoaded] = useFirestoreData("timeline", D_TIMELINE);
  const allLoaded = teamLoaded && prodLoaded && featLoaded && timeLoaded;

  useEffect(() => { if (!allLoaded) return; const t = setTimeout(() => setLoaderPhase("transitioning"), 1800); return () => clearTimeout(t); }, [allLoaded]);
  useEffect(() => { if (loaderPhase !== "transitioning") return; const t = setTimeout(() => setLoaderPhase("done"), 1000); return () => clearTimeout(t); }, [loaderPhase]);
  useEffect(() => { if (allLoaded) { const t = setTimeout(() => setLoaderPhase(p => p === "loading" ? "transitioning" : p), 2500); return () => clearTimeout(t); } }, [allLoaded]);

  const siteReady = loaderPhase === "transitioning" || loaderPhase === "done";

  return (
    <>
      {loaderPhase !== "done" && (
        <div className={`loader-wrap ${loaderPhase}`}>
          <div className={`loader-center ${loaderPhase}`}>
            <img src="/brain.png" alt="CoralAI" className="loader-brain" />
            <div className="loader-brand">
              <span className="loader-c1">Coral</span>
              <span className="loader-c2">AI Research</span>
            </div>
          </div>
          <div className={`loader-bar ${loaderPhase}`}>
            <div className="loader-bar-fill" />
          </div>
          <div className={`loader-text ${loaderPhase}`}>Loading...</div>
        </div>
      )}
      {siteReady && (
        <div className={`page-reveal ${loaderPhase}`}>
          <Site team={team} products={products} featured={featured} timeline={timeline} />
        </div>
      )}
    </>
  );
}

// ── ADMIN APP: no loader, handles auth, fully independent ──
function AdminApp() {
  console.log("[CAIR Admin] AdminApp mounted");
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [team, setTeam, teamLoaded] = useFirestoreData("team", D_TEAM);
  const [products, setProducts, prodLoaded] = useFirestoreData("products", D_PRODUCTS);
  const [featured, setFeatured, featLoaded] = useFirestoreData("featured", D_FEATURED);
  const [timeline, setTimeline, timeLoaded] = useFirestoreData("timeline", D_TIMELINE);

  useEffect(() => {
    console.log("[CAIR Admin] Setting up auth listener");
    const unsub = onAuthStateChanged(auth, (u) => {
      console.log("[CAIR Admin] Auth state:", u ? u.email : "not logged in");
      setUser(u);
      setAuthReady(true);
    });
    const timeout = setTimeout(() => {
      console.log("[CAIR Admin] Auth timeout - forcing ready");
      setAuthReady(true);
    }, 3000);
    return () => { unsub(); clearTimeout(timeout); };
  }, []);

  console.log("[CAIR Admin] Render - authReady:", authReady, "user:", user?.email || null);

  const goHome = () => { window.location.href = '/'; };
  const saveTeam = async (d) => { setTeam(d); await saveData("team", d); };
  const saveProducts = async (d) => { setProducts(d); await saveData("products", d); };
  const saveFeatured = async (d) => { setFeatured(d); await saveData("featured", d); };
  const saveTimeline = async (d) => { setTimeline(d); await saveData("timeline", d); };

  if (!authReady) {
    return (
      <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",background:"#faf8f9",gap:16}}>
        <img src="/brain.png" alt="" style={{width:60,animation:"loaderPulse 1.5s ease-in-out infinite"}} />
        <div style={{color:"#8a7580",fontSize:13}}>Connecting...</div>
      </div>
    );
  }

  if (!user) {
    return <AdminLogin goHome={goHome} />;
  }

  return <Admin team={team} setTeam={saveTeam} products={products} setProducts={saveProducts} featured={featured} setFeatured={saveFeatured} timeline={timeline} setTimeline={saveTimeline} goHome={goHome} user={user} />;
}

// ═══════════════════════════════════════════
// WEBSITE
// ═══════════════════════════════════════════
function Site({ team, products, featured, timeline }) {
  const [scrolled, setScrolled] = useState(false);
  const [brainVis, setBrainVis] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  useEffect(() => { const h = () => setScrolled(window.scrollY > 60); window.addEventListener("scroll", h); return () => window.removeEventListener("scroll", h); }, []);
  useEffect(() => { setTimeout(() => setBrainVis(true), 400); }, []);

  const navClick = () => setMobileMenu(false);

  return (
    <div>
      <nav className={`nav ${scrolled ? "scrolled" : ""}`}>
        <a className="nav-logo" href="#hero">
          <img src="/logo.png" alt="CoralAI" />
          <div className="nav-logo-text"><span className="c1">Coral</span><span className="c2">AI Research</span></div>
        </a>
        <div className={`nav-links ${mobileMenu ? "open" : ""}`}>
          <a href="#about" onClick={navClick}>About</a>
          <a href="#products" onClick={navClick}>Products</a>
          <a href="#team" onClick={navClick}>Team</a>
          <a href="#timeline" onClick={navClick}>Journey</a>
          <a href="#featured" onClick={navClick}>Featured</a>
          <a href="#join" onClick={navClick}>Join Us</a>
        </div>
        <button className="hamburger" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Menu">
          {mobileMenu ? <X size={24} color="#4c0033" /> : <div className="hamburger-bars"><span/><span/><span/></div>}
        </button>
      </nav>

      {/* HERO */}
      <section className="hero" id="hero">
        <div className={`hero-brain ${brainVis ? "visible" : ""}`}>
          <img src="/logo.png" alt="" />
        </div>
        <div className="hero-content">
          <div className="hero-badge"><span>Healthtech · AI · Neuroscience</span></div>
          <h1>Detecting Neurodegeneration<br /><span className="accent">Before Symptoms Appear</span></h1>
          <p>CoralAI Research builds federated AI platforms for preclinical detection of neurodegenerative disorders, using routine clinical data hospitals already collect.</p>
          <div className="hero-buttons">
            <a href="#products" className="btn-primary">Explore Our Work <ChevronRight size={18} /></a>
            <a href="#team" className="btn-outline">Meet the Team</a>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section className="section section-alt" id="about">
        <div className="section-inner">
          <div className="section-header">
            <p className="section-label">About CAIR</p>
            <h2 className="section-title">The Problem We're Solving</h2>
            <p className="section-desc">Alzheimer's pathology begins 10–30 years before cognitive symptoms. By the time impairment is detectable, irreversible neuronal loss has occurred. We're building the technology to change that.</p>
          </div>
          <StatsGrid />
        </div>
      </section>

      {/* PRODUCTS */}
      <section className="section" id="products">
        <div className="section-inner">
          <div className="section-header">
            <p className="section-label">Our Products</p>
            <h2 className="section-title">Platforms That Save Lives Earlier</h2>
          </div>
          <div className="products-grid">
            {products.map(p => {
              const Icon = getIcon(p.icon);
              const feats = (p.features || "").split(",").map(f => f.trim()).filter(Boolean);
              return (
                <div className="product-card" key={p.id} onClick={() => p.link && window.open(p.link, "_blank")}>
                  <div className="product-header">
                    {p.img
                      ? <img src={p.img} alt={p.name} className="product-logo" />
                      : <div className="product-logo-fallback"><Icon size={24} color="#4c0033" /></div>
                    }
                    <div><h3>{p.name}</h3><span className="tagline">{p.tagline}</span></div>
                  </div>
                  <div className="product-body">
                    <p>{p.description}</p>
                    <div className="product-tags">{feats.map((f, j) => <span className="product-tag" key={j}>{f}</span>)}</div>
                    {p.link && <div className="product-link">Visit {p.name} <ExternalLink size={14} /></div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* TEAM */}
      <section className="section section-alt" id="team">
        <div className="section-inner">
          <div className="section-header">
            <p className="section-label">Our Team</p>
            <h2 className="section-title">The People Behind CoralAI</h2>
            <p className="section-desc">A multidisciplinary team combining data science, medicine, engineering, and design.</p>
          </div>
          <TeamCarousel team={team} />
        </div>
      </section>

      {/* TIMELINE */}
      <section className="section" id="timeline">
        <div className="section-inner">
          <div className="section-header">
            <p className="section-label">Our Journey</p>
            <h2 className="section-title">From Idea to Impact</h2>
          </div>
          <AutoCarousel items={timeline} renderItem={(t) => (
            <div className="timeline-card" key={t.id}>
              <div className="timeline-text">
                <div className="timeline-date">{t.date}</div>
                <h3>{t.title}</h3>
                <p>{t.desc}</p>
              </div>
              <div className="timeline-img">
                {t.img ? <img src={t.img} alt={t.title} /> : <div className="placeholder"><Clock size={32} /></div>}
              </div>
            </div>
          )} itemWidth={532} />
        </div>
      </section>

      {/* FEATURED */}
      <section className="section section-alt" id="featured">
        <div className="section-inner">
          <div className="section-header">
            <p className="section-label">Recognition</p>
            <h2 className="section-title">Featured On</h2>
          </div>
          <div className="featured-grid">
            {featured.map(f => (
              <div className="featured-card" key={f.id} onClick={() => f.link && window.open(f.link, "_blank")}>
                <div className="featured-top">
                  {f.img ? <img src={f.img} alt={f.event} className="featured-logo" /> : <div />}
                  <span className="featured-type">{f.type}</span>
                </div>
                <h3>{f.event}</h3>
                <p>{f.description}</p>
                {f.link && <div className="product-link" style={{marginTop:12}}>Read More <ExternalLink size={14} /></div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* JOIN US */}
      <section className="section" id="join">
        <div className="section-inner">
          <div className="section-header">
            <p className="section-label">Careers & Partnerships</p>
            <h2 className="section-title">Join Us</h2>
          </div>
          <div className="join-grid">
            <div className="join-card">
              <div className="join-icon"><FlaskConical size={28} /></div>
              <h3>Researchers</h3>
              <p>Shape the future of preclinical detection. Work on federated causal discovery, biomarker validation, and clinical AI — pushing the boundaries of what's possible in early neurodegenerative screening.</p>
              <a href={`mailto:${CAIR_EMAIL}?subject=Research%20Opportunity%20at%20CAIR`} className="btn-primary"><Mail size={16} /> Get in Touch</a>
            </div>
            <div className="join-card">
              <div className="join-icon"><Handshake size={28} /></div>
              <h3>Investors</h3>
              <p>Back the team building the infrastructure for preclinical neurodegeneration detection at scale. We're raising our pre-seed round to fund clinical validation, and hospital partnerships.</p>
              <a href={`mailto:${CAIR_EMAIL}?subject=Investment%20Inquiry%20-%20CAIR`} className="btn-primary"><Mail size={16} /> Connect With Us</a>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-top">
            <div className="footer-brand">
              <div className="footer-brand-name">CoralAI Research Pvt. Ltd.</div>
              <div className="footer-brand-sub">CAIR · Hyderabad, India</div>
              <p>Federated AI for preclinical neurodegenerative detection. Discovering what's hidden in the data hospitals already have.</p>
            </div>
            <div className="footer-cols">
              <div className="footer-col">
                <h4>Platform</h4>
                {products.map(p => <a key={p.id} href={p.link} target="_blank" rel="noreferrer">{p.name}</a>)}
                <a>Vertical (Fed-CPA v2)</a>
              </div>
              <div className="footer-col">
                <h4>Company</h4>
                <a href="#team">Team</a><a href="#about">About</a><a href="#timeline">Journey</a><a href={`mailto:${CAIR_EMAIL}`}>Contact</a>
              </div>
            </div>
          </div>
          <div className="footer-bottom">© 2026 CoralAI Research Pvt. Ltd. (CAIR). All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}

// ── Bottom Sheet (mobile-friendly overlay) ──
function BottomSheet({ open, onClose, children }) {
  if (!open) return null;
  return (
    <div className="bottomsheet-overlay" onClick={onClose}>
      <div className="bottomsheet" onClick={e => e.stopPropagation()}>
        <button className="bottomsheet-close" onClick={onClose}><X size={20} color="#999" /></button>
        {children}
      </div>
    </div>
  );
}

// ── useIsMobile hook ──
function useIsMobile(breakpoint = 900) {
  const [mobile, setMobile] = useState(window.innerWidth <= breakpoint);
  useEffect(() => {
    const h = () => setMobile(window.innerWidth <= breakpoint);
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, [breakpoint]);
  return mobile;
}

// ── Stats Grid with mobile bottom sheet ──
function StatsGrid() {
  const isMobile = useIsMobile();
  const [activeStat, setActiveStat] = useState(null);

  const handleStatClick = (s) => {
    if (isMobile) setActiveStat(s);
  };

  return (
    <>
      <div className="stats-grid">
        {STAT_DATA.map((s, i) => (
          <div className="stat-card" key={i} onClick={() => handleStatClick(s)}>
            <div className="stat-num">{s.n}</div>
            <div className="stat-label">{s.l}</div>
            {/* Desktop-only hover popup */}
            {!isMobile && (
              <div className="stat-popup">
                <p>{s.info}</p>
                <a href={s.source} target="_blank" rel="noreferrer">Source: {s.sourceLabel} →</a>
              </div>
            )}
          </div>
        ))}
      </div>
      {/* Mobile bottom sheet */}
      <BottomSheet open={!!activeStat} onClose={() => setActiveStat(null)}>
        {activeStat && (
          <div style={{ padding: 4 }}>
            <div style={{ fontSize: 32, fontWeight: 800, color: "#4c0033", marginBottom: 4 }}>{activeStat.n}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#8a7580", marginBottom: 14 }}>{activeStat.l}</div>
            <p style={{ fontSize: 14, lineHeight: 1.8, color: "#5a4a52", marginBottom: 14 }}>{activeStat.info}</p>
            <a href={activeStat.source} target="_blank" rel="noreferrer" style={{ color: "#4c0033", fontWeight: 600, fontSize: 13, textDecoration: "underline" }}>Source: {activeStat.sourceLabel} →</a>
          </div>
        )}
      </BottomSheet>
    </>
  );
}

// ── Team Carousel with detail card ──
function TeamCarousel({ team }) {
  const ref = useRef(null);
  const scroll = (dir) => { if (ref.current) ref.current.scrollBy({ left: dir * 234, behavior: "smooth" }); };
  const [hovered, setHovered] = useState(null);
  const [tapped, setTapped] = useState(null);
  const [pos, setPos] = useState({ x: 0, y: 0, placeBelow: false });
  const cardRefs = useRef({});
  const isMobile = useIsMobile();

  const handleEnter = useCallback((m, id) => {
    if (isMobile) return;
    const el = cardRefs.current[id];
    if (el) {
      const r = el.getBoundingClientRect();
      const detailH = 260;
      const spaceAbove = r.top;
      const spaceBelow = window.innerHeight - r.bottom;
      const placeBelow = spaceAbove < detailH + 20 && spaceBelow > detailH + 20;
      let x = r.left + r.width / 2 - 170;
      x = Math.max(12, Math.min(x, window.innerWidth - 352));
      const y = placeBelow ? r.bottom + 12 : r.top - 12;
      setPos({ x, y, placeBelow });
    }
    setHovered(m);
  }, [isMobile]);

  const handleClick = (m) => {
    if (isMobile) setTapped(m);
  };

  const detailContent = (m) => (
    <>
      <div className="team-detail-top">
        <div className="avatar" style={{ background: m.img ? 'transparent' : `linear-gradient(135deg, ${m.color || "#4c0033"}, #c79fb1)` }}>
          {m.img ? <img src={m.img} alt={m.name} /> : (m.initials || "")}
        </div>
        <div className="info">
          <h3>{m.name}</h3>
          <p>{m.role}</p>
        </div>
      </div>
      <div className="team-detail-body">
        <p>{m.bio || "Team member at CoralAI Research."}</p>
        {m.email && <a className="email-link" href={`mailto:${m.email}`} onClick={e => e.stopPropagation()}><Mail size={14} /> {m.email}</a>}
      </div>
    </>
  );

  return (
    <div style={{ position: "relative" }}>
      <button className="carousel-btn left" onClick={() => scroll(-1)}><ChevronLeft size={20} /></button>
      <div ref={ref} className="carousel-track" style={{ display:"flex",gap:24,overflowX:"auto",scrollBehavior:"smooth",scrollbarWidth:"none",WebkitOverflowScrolling:"touch" }}>
        {team.map(m => (
          <div
            className="team-card"
            key={m.id}
            ref={el => { cardRefs.current[m.id] = el; }}
            onMouseEnter={() => handleEnter(m, m.id)}
            onMouseLeave={() => setHovered(null)}
            onClick={() => handleClick(m)}
          >
            <div className="team-avatar" style={{ background: m.img ? "transparent" : `linear-gradient(135deg, ${m.color || "#4c0033"}, #c79fb1)` }}>
              {m.img ? <img src={m.img} alt={m.name} /> : (m.initials || m.name.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase())}
            </div>
            <div className="team-name">{m.name}</div>
            <div className="team-role">{m.role}</div>
          </div>
        ))}
      </div>
      <button className="carousel-btn right" onClick={() => scroll(1)}><ChevronRight size={20} /></button>

      {/* Desktop: floating detail card */}
      {!isMobile && hovered && (
        <div
          className="team-detail-overlay show"
          style={{
            position: 'fixed',
            left: pos.x,
            top: pos.placeBelow ? pos.y : 'auto',
            bottom: pos.placeBelow ? 'auto' : `${window.innerHeight - pos.y}px`,
            zIndex: 200,
          }}
        >
          <div className="team-detail-card">{detailContent(hovered)}</div>
        </div>
      )}

      {/* Mobile: bottom sheet */}
      <BottomSheet open={!!tapped} onClose={() => setTapped(null)}>
        {tapped && <div className="team-detail-card" style={{ border: "none", boxShadow: "none" }}>{detailContent(tapped)}</div>}
      </BottomSheet>
    </div>
  );
}

// ── Auto-advancing Carousel ──
function AutoCarousel({ items, renderItem, itemWidth = 532 }) {
  const ref = useRef(null);
  const timerRef = useRef(null);

  // Get actual card width from first child
  const getScrollDist = () => {
    if (ref.current && ref.current.children.length > 0) {
      return ref.current.children[0].offsetWidth + 32;
    }
    return itemWidth + 32;
  };

  const scroll = (dir) => { if (ref.current) ref.current.scrollBy({ left: dir * getScrollDist(), behavior: "smooth" }); };

  const startAuto = useCallback(() => {
    timerRef.current = setInterval(() => {
      if (ref.current) {
        const { scrollLeft, scrollWidth, clientWidth } = ref.current;
        if (scrollLeft + clientWidth >= scrollWidth - 10) {
          ref.current.scrollTo({ left: 0, behavior: "smooth" });
        } else {
          ref.current.scrollBy({ left: getScrollDist(), behavior: "smooth" });
        }
      }
    }, 3000);
  }, [itemWidth]);

  const pauseAuto = useCallback(() => { if (timerRef.current) clearInterval(timerRef.current); }, []);
  const resumeAuto = useCallback(() => { pauseAuto(); startAuto(); }, [pauseAuto, startAuto]);

  useEffect(() => { startAuto(); return pauseAuto; }, [startAuto, pauseAuto]);

  const handleManual = (dir) => { pauseAuto(); scroll(dir); setTimeout(resumeAuto, 5000); };

  return (
    <div style={{ position: "relative" }} onMouseEnter={pauseAuto} onMouseLeave={resumeAuto}>
      <button className="carousel-btn left" onClick={() => handleManual(-1)}><ChevronLeft size={20} /></button>
      <div ref={ref} className="carousel-track" style={{ display:"flex",gap:32,overflowX:"auto",scrollBehavior:"smooth",scrollbarWidth:"none",WebkitOverflowScrolling:"touch" }}>
        {items.map(renderItem)}
      </div>
      <button className="carousel-btn right" onClick={() => handleManual(1)}><ChevronRight size={20} /></button>
    </div>
  );
}

// ═══════════════════════════════════════════
// ADMIN DASHBOARD
// ═══════════════════════════════════════════
// ADMIN LOGIN
// ═══════════════════════════════════════════
function AdminLogin({ goHome }) {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, pass);
    } catch (err) {
      setError(err.code === "auth/invalid-credential" ? "Invalid email or password." : err.message);
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#faf8f9",padding:24 }}>
      <div style={{ background:"#fff",borderRadius:16,padding:40,width:400,maxWidth:"100%",boxShadow:"0 4px 24px rgba(76,0,51,.08)" }}>
        <div style={{ textAlign:"center",marginBottom:28 }}>
          <img src="/logo.png" alt="CoralAI" style={{ height:48,marginBottom:12 }} />
          <h2 style={{ color:"#4c0033",fontSize:22,fontWeight:700 }}>Admin Access</h2>
          <p style={{ color:"#8a7580",fontSize:13,marginTop:4 }}>Sign in to manage your website</p>
        </div>
        <div className="admin-form" onKeyDown={e => { if (e.key === 'Enter') handleLogin(e); }}>
          <div className="admin-input-group">
            <label>Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" autoFocus />
          </div>
          <div className="admin-input-group">
            <label>Password</label>
            <input type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="••••••••" />
          </div>
          {error && <div style={{ color:"#e53935",fontSize:12,fontWeight:500 }}>{error}</div>}
          <button className="btn-primary" onClick={handleLogin} disabled={loading} style={{ width:"100%",justifyContent:"center",marginTop:8,opacity:loading?.6:1 }}>
            <Lock size={16} /> {loading ? "Signing in..." : "Sign In"}
          </button>
          <button className="btn-outline" onClick={goHome} style={{ width:"100%",justifyContent:"center",marginTop:4,fontSize:13 }}>Back to Site</button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════
// ADMIN DASHBOARD
// ═══════════════════════════════════════════
function Admin({ team, setTeam, products, setProducts, featured, setFeatured, timeline, setTimeline, goHome, user }) {
  const [tab, setTab] = useState("team");
  const [saving, setSaving] = useState(false);
  const [seeded, setSeeded] = useState(false);
  const tabs = [
    { key:"team", label:"Team", icon:UserCog },
    { key:"products", label:"Products", icon:Package },
    { key:"featured", label:"Featured", icon:Star },
    { key:"timeline", label:"Timeline", icon:Clock },
  ];

  const handleLogout = async () => {
    await signOut(auth);
    goHome();
  };

  // Seed defaults — only if Firestore has no data yet
  const seedDefaults = async () => {
    const confirmed = window.confirm(
      "WARNING: This will OVERWRITE all current data with defaults.\n\nOnly use this if your Firestore is empty (first-time setup).\n\nContinue?"
    );
    if (!confirmed) return;
    setSaving(true);
    await setTeam(D_TEAM);
    await setProducts(D_PRODUCTS);
    await setFeatured(D_FEATURED);
    await setTimeline(D_TIMELINE);
    setSaving(false);
    setSeeded(true);
    setTimeout(() => setSeeded(false), 3000);
  };

  // Wrap setData to show saving indicator
  const wrapSave = (fn) => async (d) => { setSaving(true); await fn(d); setSaving(false); };

  return (
    <div className="admin-page">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-logo"><img src="/logo.png" alt="" /><span>Admin</span></div>
        {tabs.map(({ key, label, icon: Icon }) => (
          <button key={key} className={`admin-nav-item ${tab === key ? "active" : ""}`} onClick={() => setTab(key)}><Icon size={18} /> {label}</button>
        ))}
        <div style={{ position:"absolute",bottom:60,left:0,right:0,padding:"0 12px" }}>
          <div style={{ color:"rgba(255,255,255,.4)",fontSize:10,textAlign:"center",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{user?.email}</div>
        </div>
        <button className="admin-nav-item" onClick={handleLogout} style={{ position:"absolute",bottom:16,left:0,right:0 }}><LogOut size={18} /> Sign Out</button>
      </aside>
      <main className="admin-main">
        {saving && <div style={{ position:"fixed",top:0,left:240,right:0,height:3,background:"linear-gradient(90deg,#4c0033,#c79fb1)",zIndex:999,animation:"loaderFill .8s ease infinite alternate" }} />}
        {seeded && <div style={{ background:"#e8f5e9",color:"#2e7d32",padding:"10px 16px",borderRadius:8,marginBottom:16,fontSize:13,fontWeight:500 }}>All defaults published to cloud successfully.</div>}
        {tab === "team" && <CrudTable title="Team Members" section="team" data={team} setData={wrapSave(setTeam)} fields={[
          { key:"name", label:"Full Name", type:"text" },
          { key:"role", label:"Role", type:"text" },
          { key:"initials", label:"Initials", type:"text", max:2 },
          { key:"color", label:"Color", type:"color" },
          { key:"email", label:"Email", type:"text" },
          { key:"bio", label:"Bio", type:"textarea" },
          { key:"img", label:"Photo", type:"image" },
        ]} columns={["name","role","initials"]} />}
        {tab === "products" && <CrudTable title="Products" section="products" data={products} setData={wrapSave(setProducts)} fields={[
          { key:"name", label:"Product Name", type:"text" },
          { key:"tagline", label:"Tagline", type:"text" },
          { key:"icon", label:"Fallback Icon", type:"select", options:Object.keys(ICON_MAP) },
          { key:"description", label:"Description", type:"textarea" },
          { key:"features", label:"Features (comma-separated)", type:"text" },
          { key:"link", label:"Website URL", type:"text" },
          { key:"img", label:"Logo Image", type:"image" },
        ]} columns={["name","tagline"]} />}
        {tab === "featured" && <CrudTable title="Featured On" section="featured" data={featured} setData={wrapSave(setFeatured)} fields={[
          { key:"event", label:"Event / Publication", type:"text" },
          { key:"type", label:"Type", type:"select", options:["Event","Press","Award","Conference"] },
          { key:"description", label:"Description", type:"textarea" },
          { key:"link", label:"External URL", type:"text" },
          { key:"img", label:"Logo Image", type:"image" },
        ]} columns={["event","type"]} />}
        {tab === "timeline" && <CrudTable title="Timeline" section="timeline" data={timeline} setData={wrapSave(setTimeline)} fields={[
          { key:"date", label:"Date (e.g. March 2026)", type:"text" },
          { key:"title", label:"Title", type:"text" },
          { key:"desc", label:"Description", type:"textarea" },
          { key:"img", label:"Image", type:"image" },
        ]} columns={["date","title"]} />}
        <div style={{ marginTop:40,paddingTop:20,borderTop:"1px solid #f0e8ec",display:"flex",alignItems:"center",gap:12 }}>
          <button className="btn-sm btn-danger" onClick={seedDefaults} disabled={saving} style={{ fontSize:11,padding:"6px 12px",opacity:.7 }}>
            Reset All to Defaults
          </button>
          <span style={{ fontSize:10,color:"#aaa" }}>Caution: overwrites all current data with hardcoded defaults</span>
        </div>
      </main>
    </div>
  );
}

function CrudTable({ title, section, data, setData, fields, columns }) {
  const [modal, setModal] = useState(null);
  const del = (id) => { if (confirm("Delete?")) setData(data.filter(x => x.id !== id)); };
  const onSave = (d) => { if (d.id) setData(data.map(x => x.id === d.id ? d : x)); else setData([...data, { ...d, id: nid(data) }]); setModal(null); };
  return (
    <>
      <div className="admin-header">
        <h1>{title} ({data.length})</h1>
        <button className="btn-primary" onClick={() => setModal("add")}><Plus size={16} /> Add</button>
      </div>
      <div className="admin-card">
        <table className="admin-table">
          <thead><tr>{columns.map(c => <th key={c}>{c}</th>)}<th style={{width:100}}>Actions</th></tr></thead>
          <tbody>
            {data.map(row => (
              <tr key={row.id}>
                {columns.map(c => <td key={c} style={c === columns[0] ? {fontWeight:600} : {}}>{
                  c === "initials" && row.color ? <span style={{background:row.color,color:"#fff",padding:"3px 10px",borderRadius:6,fontSize:11,fontWeight:700}}>{row[c]}</span> :
                  c === "type" ? <span className="featured-type">{row[c]}</span> : row[c]
                }</td>)}
                <td><div style={{display:"flex",gap:6}}>
                  <button className="btn-sm btn-edit" onClick={() => setModal({...row})}><Pencil size={12} /></button>
                  <button className="btn-sm btn-danger" onClick={() => del(row.id)}><Trash2 size={12} /></button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {modal && <FormModal key={modal === "add" ? "add" : modal.id} section={section} fields={fields} initial={modal === "add" ? null : modal} onSave={onSave} onClose={() => setModal(null)} />}
    </>
  );
}

function FormModal({ fields, section, initial, onSave, onClose }) {
  const [form, setForm] = useState(() => {
    if (initial) return { ...initial };
    return fields.reduce((a, f) => ({ ...a, [f.key]: f.type === "color" ? "#4c0033" : "" }), {});
  });
  const [uploading, setUploading] = useState(false);

  const fileRefs = useRef({});
  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const handleFile = useCallback(async (key, file) => {
    if (!file) return;
    setUploading(true);
    try {
      // Convert to base64
      const b64 = await toBase64(file);
      // Upload to Firebase Storage → get permanent URL
      const path = imagePath(section, form.id || Date.now(), key);
      const url = await uploadImage(path, b64);
      setForm(prev => ({ ...prev, [key]: url }));
    } catch (e) {
      console.error("Upload failed:", e);
      alert("Image upload failed: " + e.message);
    }
    setUploading(false);
    if (fileRefs.current[key]) fileRefs.current[key].value = '';
  }, [section, form.id]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20 }}>
          <h2>{initial ? "Edit" : "Add New"}</h2>
          <button onClick={onClose} style={{background:"none",border:"none",cursor:"pointer"}}><X size={20} color="#999" /></button>
        </div>
        <div className="admin-form">
          {fields.map(f => {
            if (f.type === "image") {
              return (
                <div className="admin-input-group" key={f.key}>
                  <label>{f.label}</label>
                  <div className="file-upload" onClick={() => !uploading && fileRefs.current[f.key]?.click()}>
                    {uploading
                      ? <span style={{color:"#4c0033",fontWeight:500}}>Uploading...</span>
                      : form[f.key]
                        ? <><img src={form[f.key]} alt="" /><br /><span style={{fontSize:11}}>Click to replace</span></>
                        : <span>Click to upload image</span>
                    }
                  </div>
                  <input
                    ref={el => { fileRefs.current[f.key] = el; }}
                    type="file"
                    accept="image/*"
                    style={{display:"none"}}
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) handleFile(f.key, file);
                    }}
                  />
                  {form[f.key] && !uploading && <button className="btn-sm btn-danger" style={{marginTop:4}} onClick={() => set(f.key, "")}>Remove</button>}
                </div>
              );
            }
            return (
              <div className="admin-input-group" key={f.key}>
                <label>{f.label}</label>
                {f.type === "textarea" ? <textarea value={form[f.key]||""} onChange={e => set(f.key, e.target.value)} rows={3} /> :
                 f.type === "select" ? <select value={form[f.key]||""} onChange={e => set(f.key, e.target.value)}>{(f.options||[]).map(o => <option key={o} value={o}>{o}</option>)}</select> :
                 f.type === "color" ? <input type="color" value={form[f.key]||"#4c0033"} onChange={e => set(f.key, e.target.value)} style={{height:40,padding:4}} /> :
                 <input type="text" value={form[f.key]||""} onChange={e => set(f.key, f.max ? e.target.value.toUpperCase().slice(0,f.max) : e.target.value)} maxLength={f.max} />}
              </div>
            );
          })}
          <div style={{ display:"flex",gap:12,justifyContent:"flex-end",marginTop:8 }}>
            <button className="btn-outline" onClick={onClose} style={{padding:"10px 20px",fontSize:13}}>Cancel</button>
            <button className="btn-primary" onClick={() => onSave(form)} disabled={uploading} style={{fontSize:13,opacity:uploading?.5:1}}>{initial ? "Save Changes" : "Add"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
