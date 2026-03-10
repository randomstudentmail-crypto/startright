import { useState, useEffect, useRef } from "react";

// ── Design Tokens ─────────────────────────────────────────────────────────────
const DM = {
  bg:"#080a0e", surface:"#0e1117", card:"#13161d", border:"#1e2330",
  border2:"#252a38", text:"#e8eaf0", muted:"#8a90a0", subtle:"#3a4055",
  gold:"#c8a96e", goldDim:"#8b6914", goldBg:"#1a1500", green:"#22c55e",
  greenBg:"#0a1f0a", red:"#ef4444", redBg:"#1f0a0a", amber:"#f59e0b",
  amberBg:"#1f1500", blue:"#3b82f6", blueBg:"#0a0f1f",
};
const card = { background:DM.card, border:`1px solid ${DM.border}`, borderRadius:16, padding:18 };
const btnPrimary = { background:`linear-gradient(135deg,${DM.gold},${DM.goldDim})`, color:"#080808", border:"none", borderRadius:10, padding:"12px 24px", fontWeight:700, fontSize:"0.87rem", cursor:"pointer" };
const btnSecondary = { background:"transparent", color:DM.gold, border:`1px solid ${DM.border2}`, borderRadius:10, padding:"12px 20px", fontWeight:500, fontSize:"0.87rem", cursor:"pointer" };
const inputStyle = { width:"100%", background:DM.surface, border:`1px solid ${DM.border2}`, borderRadius:10, padding:"11px 14px", color:DM.text, fontSize:"0.87rem", outline:"none", boxSizing:"border-box" };
const labelStyle = { display:"block", fontSize:"0.72rem", color:DM.muted, marginBottom:6, textTransform:"uppercase", letterSpacing:0.6 };

// ── Storage Helpers ───────────────────────────────────────────────────────────
const store = {
  async get(key) {
    try { const r = await window.storage.get(key); return r ? JSON.parse(r.value) : null; } catch { return null; }
  },
  async set(key, val) {
    try { await window.storage.set(key, JSON.stringify(val)); return true; } catch { return false; }
  },
  async del(key) {
    try { await window.storage.delete(key); return true; } catch { return false; }
  },
  async list(prefix) {
    try { const r = await window.storage.list(prefix); return r?.keys || []; } catch { return []; }
  }
};

// ── Business Data ─────────────────────────────────────────────────────────────
const BUSINESS_TYPES = [
  { id:"sole", name:"Sole Proprietorship", tag:"Simplest", description:"One owner, personal liability. Best for small local businesses.", steps:["MSME/Udyam registration","Open current bank account","GST registration (if turnover > ₹20L)","Obtain local trade license"], documents:["Identity proof (Aadhaar/PAN)","Address proof","Bank details","Business address proof"], timeline:"1–2 weeks", cost:"₹1,000 – ₹5,000" },
  { id:"llp", name:"Limited Liability Partnership", tag:"Hybrid", description:"Hybrid of partnership & company. Great for professionals and service firms.", steps:["Obtain DIN for all partners","Reserve LLP name on MCA portal","File FiLLiP form","Draft & file LLP Agreement","Apply for PAN & TAN"], documents:["PAN of all partners","Aadhaar of all partners","Address proof","Registered office proof (NOC + utility bill)","Subscriber sheet"], timeline:"2–4 weeks", cost:"₹5,000 – ₹15,000" },
  { id:"pvt", name:"Private Limited Company", tag:"Most Popular", description:"Preferred by startups. Investor-friendly, limited liability, high credibility.", steps:["Get DSC & DIN for directors","Reserve name via SPICe+","File SPICe+ incorporation form","Certificate of Incorporation issued","Apply for PAN, TAN & GST","Open current bank account"], documents:["PAN & Aadhaar of directors","Address proof","Registered office proof (NOC + utility bill)","Memorandum of Association","Articles of Association"], timeline:"7–15 days", cost:"₹7,000 – ₹25,000" },
  { id:"opc", name:"One Person Company", tag:"Solo Founder", description:"Single promoter with limited liability. Best for solo entrepreneurs.", steps:["Get DSC & DIN","Reserve company name","File SPICe+ form","Nominate a nominee director","Certificate of Incorporation","Apply for PAN & TAN"], documents:["PAN & Aadhaar of owner","Address proof","NOC from property owner","Nominee consent letter","MoA & AoA"], timeline:"7–15 days", cost:"₹5,000 – ₹15,000" },
];

const EXPERTS = [
  { id:1, name:"Adv. Priya Sharma", role:"Lawyer", specialization:"Company Incorporation & Compliance", experience:"12 years", rating:4.9, fee:"₹2,000/hr", available:true, initials:"PS", bio:"Senior advocate with 12+ years handling MCA filings, SPICe+ registrations, and startup compliance.", slots:["10:00 AM","11:00 AM","2:00 PM","4:00 PM"] },
  { id:2, name:"CA Rahul Mehta", role:"Chartered Accountant", specialization:"GST, Taxation & Audit", experience:"9 years", rating:4.8, fee:"₹1,500/hr", available:true, initials:"RM", bio:"CA specialising in GST advisory, income tax returns, and financial audits for early-stage startups.", slots:["9:00 AM","11:30 AM","3:00 PM"] },
  { id:3, name:"CS Ananya Iyer", role:"Company Secretary", specialization:"LLP & Secretarial Services", experience:"7 years", rating:4.7, fee:"₹1,200/hr", available:false, initials:"AI", bio:"ICSI member with expertise in LLP formations, board resolutions, and annual MCA filings.", slots:[] },
  { id:4, name:"Adv. Kiran Nair", role:"IP Attorney", specialization:"Trademark & Patent Registration", experience:"15 years", rating:5.0, fee:"₹2,500/hr", available:true, initials:"KN", bio:"IP attorney with 200+ successful trademark registrations across FMCG, tech, and fashion sectors.", slots:["10:30 AM","1:00 PM","5:00 PM"] },
];

const DEFAULT_REMINDERS = [
  { id:"r1", title:"GST Monthly Return (GSTR-3B)", category:"GST", dueDate:"2026-03-20", repeat:"monthly", priority:"high", notes:"File by 20th of every month", enabled:true },
  { id:"r2", title:"Income Tax Return Filing", category:"Tax", dueDate:"2026-07-31", repeat:"yearly", priority:"high", notes:"Due date for non-audit cases", enabled:true },
  { id:"r3", title:"MCA Annual Return (MGT-7)", category:"MCA", dueDate:"2026-11-29", repeat:"yearly", priority:"medium", notes:"Within 60 days of AGM", enabled:true },
  { id:"r4", title:"TDS Return (Q4)", category:"Tax", dueDate:"2026-05-31", repeat:"quarterly", priority:"medium", notes:"Quarterly TDS filing", enabled:true },
  { id:"r5", title:"DSC Renewal", category:"Compliance", dueDate:"2026-06-15", repeat:"yearly", priority:"low", notes:"Digital Signature Certificate expires", enabled:false },
  { id:"r6", title:"Trademark Renewal", category:"IP", dueDate:"2027-01-10", repeat:"10 years", priority:"high", notes:"Renew before expiry to avoid lapse", enabled:true },
];

// ── Anthropic AI Chat ─────────────────────────────────────────────────────────
async function askClaude(messages) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method:"POST",
    headers:{ "Content-Type":"application/json" },
    body:JSON.stringify({
      model:"claude-sonnet-4-20250514",
      max_tokens:1000,
      system:`You are StartRight's expert legal assistant for Indian entrepreneurs. You specialize in:
- Business registration (Sole Proprietorship, LLP, Pvt Ltd, OPC)
- MCA portal, SPICe+ filings, DIN/DSC applications
- GST registration and return filing
- Startup India & DPIIT recognition
- Tax compliance (TDS, ITR, advance tax)
- Trademark and IP registration
- Company law, LLP Act, Companies Act 2013

Be concise, practical, and India-specific. Use bullet points for steps. Always mention relevant government portals (mca.gov.in, gst.gov.in, etc.). If someone asks something outside your scope, politely redirect to the relevant authority. Respond in 2-4 short paragraphs max.`,
      messages: messages.map(m => ({ role: m.role, content: m.text }))
    })
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.content[0].text;
}

// ── UI Helpers ────────────────────────────────────────────────────────────────
const Tag = ({ children, color }) => (
  <span style={{ background: color?`${color}20`:"#1a1a2e", color:color||DM.gold, fontSize:"0.65rem", padding:"2px 8px", borderRadius:20, fontWeight:700, letterSpacing:0.5, textTransform:"uppercase", border:`1px solid ${color?`${color}40`:`${DM.gold}40`}` }}>{children}</span>
);
const StarRating = ({ rating }) => (
  <span style={{ color:DM.gold, fontSize:"0.75rem" }}>{"★".repeat(Math.floor(rating))}{"☆".repeat(5-Math.floor(rating))}<span style={{ color:DM.muted, marginLeft:4 }}>{rating}</span></span>
);
const ErrorMsg = ({ children }) => (
  <div style={{ background:DM.redBg, border:`1px solid ${DM.red}33`, borderRadius:10, padding:"10px 14px", marginBottom:14 }}>
    <span style={{ color:DM.red, fontSize:"0.82rem" }}>⚠ {children}</span>
  </div>
);
const Field = ({ label, type="text", placeholder, value, onChange, required }) => (
  <div style={{ marginBottom:16 }}>
    <label style={labelStyle}>{label}{required&&" *"}</label>
    <input type={type} placeholder={placeholder} value={value} onChange={e=>onChange(e.target.value)} style={inputStyle} />
  </div>
);
const Toast = ({ msg, onDone }) => {
  useEffect(() => { const t = setTimeout(onDone, 2500); return ()=>clearTimeout(t); }, []);
  return (
    <div style={{ position:"fixed", bottom:100, left:"50%", transform:"translateX(-50%)", background:DM.greenBg, border:`1px solid ${DM.green}44`, borderRadius:12, padding:"12px 20px", zIndex:2000, display:"flex", alignItems:"center", gap:8, whiteSpace:"nowrap" }}>
      <span style={{ color:DM.green, fontSize:"1rem" }}>✓</span>
      <span style={{ color:DM.green, fontSize:"0.85rem", fontWeight:600 }}>{msg}</span>
    </div>
  );
};

// ── Auth ──────────────────────────────────────────────────────────────────────
function AuthGate({ onAuth }) {
  const [screen, setScreen] = useState("landing");
  const [form, setForm] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const up = (k,v) => setForm(p=>({...p,[k]:v}));

  const login = async () => {
    setError(""); setLoading(true);
    try {
      const users = await store.get("users") || {};
      const u = users[form.email];
      if (!u || u.password !== form.password) { setError("Invalid email or password."); setLoading(false); return; }
      onAuth({ ...u, email: form.email });
    } catch { setError("Something went wrong. Try again."); setLoading(false); }
  };

  const signup = async () => {
    setError("");
    if (!form.name||!form.email||!form.password) { setError("Fill in all fields."); return; }
    if (form.password.length < 6) { setError("Password must be 6+ characters."); return; }
    if (!/\S+@\S+\.\S+/.test(form.email)) { setError("Enter a valid email."); return; }
    setLoading(true);
    try {
      const users = await store.get("users") || {};
      if (users[form.email]) { setError("Email already registered."); setLoading(false); return; }
      const newUser = { name: form.name, password: form.password, type:"user", createdAt: new Date().toISOString() };
      users[form.email] = newUser;
      await store.set("users", users);
      onAuth({ ...newUser, email: form.email });
    } catch { setError("Could not create account. Try again."); setLoading(false); }
  };

  if (screen === "landing") return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"32px 20px", textAlign:"center", background:DM.bg }}>
      <div style={{ display:"inline-flex", width:68, height:68, borderRadius:22, background:`linear-gradient(135deg,${DM.gold},${DM.goldDim})`, alignItems:"center", justifyContent:"center", fontSize:"2rem", marginBottom:24, boxShadow:`0 0 40px ${DM.gold}40` }}>⚖️</div>
      <h1 style={{ fontFamily:"'Playfair Display',Georgia,serif", fontSize:"2.2rem", color:DM.text, fontWeight:700, marginBottom:10 }}>StartRight</h1>
      <p style={{ color:DM.muted, fontSize:"0.9rem", lineHeight:1.8, maxWidth:300, margin:"0 auto 36px" }}>India's legal companion for entrepreneurs. Register smarter, stay compliant, grow faster.</p>
      <div style={{ width:"100%", maxWidth:340, display:"flex", flexDirection:"column", gap:12 }}>
        <button onClick={()=>{setScreen("login");setForm({});setError("");}} style={{ ...btnPrimary, padding:"16px", fontSize:"0.95rem", borderRadius:14 }}>👤 Sign In</button>
        <button onClick={()=>{setScreen("signup");setForm({});setError("");}} style={{ ...btnSecondary, padding:"16px", fontSize:"0.95rem", borderRadius:14 }}>✨ Create Free Account</button>
      </div>
    </div>
  );

  if (screen === "login") return (
    <div style={{ minHeight:"100vh", maxWidth:480, margin:"0 auto", display:"flex", flexDirection:"column", background:DM.bg }}>
      <div style={{ padding:"20px 20px 0" }}><button onClick={()=>setScreen("landing")} style={{ width:34, height:34, borderRadius:"50%", background:DM.surface, border:`1px solid ${DM.border}`, color:DM.muted, cursor:"pointer" }}>←</button></div>
      <div style={{ padding:"32px 24px 28px", textAlign:"center" }}>
        <div style={{ display:"inline-flex", width:56, height:56, borderRadius:16, background:`${DM.gold}15`, border:`1px solid ${DM.gold}44`, alignItems:"center", justifyContent:"center", fontSize:"1.6rem", marginBottom:16 }}>⚖️</div>
        <h2 style={{ fontFamily:"'Playfair Display',Georgia,serif", color:DM.text, fontSize:"1.5rem", fontWeight:700, marginBottom:6 }}>Welcome back</h2>
        <p style={{ color:DM.muted, fontSize:"0.83rem" }}>Sign in to your StartRight account</p>
      </div>
      <div style={{ flex:1, padding:"0 16px 40px" }}>
        <div style={card}>
          <Field label="Email Address" type="email" placeholder="you@email.com" value={form.email||""} onChange={v=>up("email",v)} />
          <Field label="Password" type="password" placeholder="Your password" value={form.password||""} onChange={v=>up("password",v)} />
          {error && <ErrorMsg>{error}</ErrorMsg>}
          <button onClick={login} disabled={loading} style={{ ...btnPrimary, width:"100%", marginTop:8, padding:14, opacity:loading?0.7:1 }}>{loading?"Signing in…":"Sign In"}</button>
          <div style={{ textAlign:"center", marginTop:20 }}>
            <span style={{ color:DM.subtle, fontSize:"0.82rem" }}>No account? </span>
            <button onClick={()=>{setScreen("signup");setForm({});setError("");}} style={{ background:"none", border:"none", color:DM.gold, fontSize:"0.82rem", cursor:"pointer", fontWeight:600 }}>Sign up free →</button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", maxWidth:480, margin:"0 auto", display:"flex", flexDirection:"column", background:DM.bg }}>
      <div style={{ padding:"20px 20px 0" }}><button onClick={()=>setScreen("landing")} style={{ width:34, height:34, borderRadius:"50%", background:DM.surface, border:`1px solid ${DM.border}`, color:DM.muted, cursor:"pointer" }}>←</button></div>
      <div style={{ padding:"32px 24px 28px", textAlign:"center" }}>
        <div style={{ display:"inline-flex", width:56, height:56, borderRadius:16, background:`${DM.gold}15`, border:`1px solid ${DM.gold}44`, alignItems:"center", justifyContent:"center", fontSize:"1.6rem", marginBottom:16 }}>✨</div>
        <h2 style={{ fontFamily:"'Playfair Display',Georgia,serif", color:DM.text, fontSize:"1.5rem", fontWeight:700, marginBottom:6 }}>Create Account</h2>
        <p style={{ color:DM.muted, fontSize:"0.83rem" }}>Start your business journey with StartRight</p>
      </div>
      <div style={{ flex:1, padding:"0 16px 40px" }}>
        <div style={card}>
          <Field label="Full Name" placeholder="Your full name" value={form.name||""} onChange={v=>up("name",v)} />
          <Field label="Email Address" type="email" placeholder="you@email.com" value={form.email||""} onChange={v=>up("email",v)} />
          <Field label="Password" type="password" placeholder="Min. 6 characters" value={form.password||""} onChange={v=>up("password",v)} />
          {error && <ErrorMsg>{error}</ErrorMsg>}
          <button onClick={signup} disabled={loading} style={{ ...btnPrimary, width:"100%", marginTop:8, padding:14, opacity:loading?0.7:1 }}>{loading?"Creating account…":"Create Account"}</button>
          <div style={{ textAlign:"center", marginTop:20 }}>
            <span style={{ color:DM.subtle, fontSize:"0.82rem" }}>Already have an account? </span>
            <button onClick={()=>{setScreen("login");setForm({});setError("");}} style={{ background:"none", border:"none", color:DM.gold, fontSize:"0.82rem", cursor:"pointer", fontWeight:600 }}>Sign in →</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Home Page ─────────────────────────────────────────────────────────────────
function HomePage({ user, setPage }) {
  const [stats, setStats] = useState({ reminders:0, bookings:0, docs:0 });
  useEffect(() => {
    (async () => {
      const remKeys = await store.list(`rem:${user.email}:`);
      const bkKeys = await store.list(`booking:${user.email}:`);
      const docData = await store.get(`docs:${user.email}`) || {};
      const totalChecked = Object.values(docData).filter(Boolean).length;
      setStats({ reminders: remKeys.length, bookings: bkKeys.length, docs: totalChecked });
    })();
  }, []);

  return (
    <div>
      <div style={{ paddingTop:32, paddingBottom:32, textAlign:"center" }}>
        <div style={{ display:"inline-block", background:`linear-gradient(135deg,${DM.gold},#e8c98e)`, borderRadius:16, padding:"10px 18px", marginBottom:20, boxShadow:`0 0 40px ${DM.gold}30` }}><span style={{ fontSize:"1.5rem" }}>⚖️</span></div>
        <h1 style={{ fontSize:"clamp(1.8rem,5vw,2.6rem)", fontFamily:"'Playfair Display',Georgia,serif", fontWeight:700, margin:"0 0 12px", color:DM.text }}>Welcome back,<br /><span style={{ color:DM.gold }}>{user.name.split(" ")[0]}</span></h1>
        <p style={{ color:DM.muted, fontSize:"0.9rem", maxWidth:360, margin:"0 auto 28px", lineHeight:1.7 }}>Your legal companion for building a compliant business in India.</p>
        <div style={{ display:"flex", gap:12, justifyContent:"center", flexWrap:"wrap" }}>
          <button onClick={()=>setPage("explore")} style={btnPrimary}>Explore Business Types</button>
          <button onClick={()=>setPage("chat")} style={btnSecondary}>Ask AI →</button>
        </div>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:28 }}>
        {[{ n:stats.reminders||DEFAULT_REMINDERS.length, l:"Reminders", p:"reminders" }, { n:stats.bookings, l:"Bookings", p:"experts" }, { n:stats.docs, l:"Docs Done", p:"documents" }].map(s=>(
          <div key={s.l} onClick={()=>setPage(s.p)} style={{ ...card, textAlign:"center", cursor:"pointer" }}>
            <div style={{ fontSize:"1.8rem", fontFamily:"'Playfair Display',Georgia,serif", color:DM.gold, fontWeight:700 }}>{s.n}</div>
            <div style={{ fontSize:"0.7rem", color:DM.muted, marginTop:4 }}>{s.l}</div>
          </div>
        ))}
      </div>
      {[{ icon:"◈", title:"Business Type Guide", desc:"Pvt Ltd, LLP, OPC & Proprietorship — steps & costs.", page:"explore" },
        { icon:"☰", title:"Document Checklists", desc:"Know exactly what papers you need and where to submit.", page:"documents" },
        { icon:"◷", title:"Compliance Reminders", desc:"Never miss a GST filing, MCA return or renewal.", page:"reminders" },
        { icon:"◉", title:"Book an Expert", desc:"Verified lawyers, CAs and Company Secretaries.", page:"experts" },
        { icon:"◎", title:"AI Legal Assistant", desc:"Real-time answers powered by Claude AI, 24/7.", page:"chat" },
      ].map(f=>(
        <div key={f.title} onClick={()=>setPage(f.page)} style={{ ...card, display:"flex", gap:16, alignItems:"flex-start", cursor:"pointer", marginBottom:10 }}>
          <div style={{ fontSize:"1.4rem", color:DM.gold, minWidth:28 }}>{f.icon}</div>
          <div style={{ flex:1 }}><div style={{ fontWeight:600, color:DM.text, marginBottom:4 }}>{f.title}</div><div style={{ fontSize:"0.82rem", color:DM.muted, lineHeight:1.6 }}>{f.desc}</div></div>
          <div style={{ color:DM.subtle, alignSelf:"center" }}>›</div>
        </div>
      ))}
    </div>
  );
}

// ── Explore Page ──────────────────────────────────────────────────────────────
function ExplorePage() {
  const [selected, setSelected] = useState(null);
  if (selected) return (
    <div>
      <button onClick={()=>setSelected(null)} style={{ ...btnSecondary, marginBottom:20, fontSize:"0.82rem" }}>← Back</button>
      <div style={card}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:12 }}>
          <h3 style={{ color:DM.text, fontFamily:"'Playfair Display',Georgia,serif", fontSize:"1.3rem", margin:0 }}>{selected.name}</h3>
          <Tag>{selected.tag}</Tag>
        </div>
        <p style={{ color:DM.muted, fontSize:"0.85rem", lineHeight:1.7, marginBottom:20 }}>{selected.description}</p>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:20 }}>
          {[{l:"Timeline",v:selected.timeline},{l:"Est. Cost",v:selected.cost}].map(({l,v})=>(
            <div key={l} style={{ background:DM.surface, borderRadius:10, padding:14 }}>
              <div style={{ fontSize:"0.7rem", color:DM.gold, textTransform:"uppercase", letterSpacing:1, marginBottom:6 }}>{l}</div>
              <div style={{ color:DM.text, fontWeight:600 }}>{v}</div>
            </div>
          ))}
        </div>
        <div style={{ fontSize:"0.75rem", color:DM.gold, textTransform:"uppercase", letterSpacing:1, marginBottom:10 }}>Registration Steps</div>
        {selected.steps.map((s,i)=>(
          <div key={i} style={{ display:"flex", gap:12, alignItems:"flex-start", marginBottom:10 }}>
            <div style={{ width:22, height:22, borderRadius:"50%", background:"#1a1a2e", border:`1px solid ${DM.gold}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"0.65rem", color:DM.gold, fontWeight:700, flexShrink:0 }}>{i+1}</div>
            <div style={{ color:DM.muted, fontSize:"0.85rem", lineHeight:1.5, paddingTop:3 }}>{s}</div>
          </div>
        ))}
        <div style={{ marginTop:20, fontSize:"0.75rem", color:DM.gold, textTransform:"uppercase", letterSpacing:1, marginBottom:10 }}>Required Documents</div>
        {selected.documents.map((d,i)=>(
          <div key={i} style={{ display:"flex", gap:10, alignItems:"center", padding:"8px 0", borderBottom:i<selected.documents.length-1?`1px solid ${DM.border}`:"none" }}>
            <span style={{ color:DM.gold, fontSize:"0.8rem" }}>📄</span>
            <span style={{ color:DM.muted, fontSize:"0.85rem" }}>{d}</span>
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <div>
      <h2 style={{ fontFamily:"'Playfair Display',Georgia,serif", color:DM.text, fontSize:"1.4rem", fontWeight:700, marginBottom:8 }}>Business Structures</h2>
      <p style={{ color:DM.muted, fontSize:"0.85rem", marginBottom:24, lineHeight:1.6 }}>Choose the right structure. Tap to see registration steps, timeline & documents.</p>
      {BUSINESS_TYPES.map(bt=>(
        <div key={bt.id} onClick={()=>setSelected(bt)} style={{ ...card, cursor:"pointer", display:"flex", gap:14, alignItems:"flex-start", marginBottom:12 }}>
          <div style={{ flex:1 }}>
            <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:6 }}><span style={{ fontWeight:600, color:DM.text }}>{bt.name}</span><Tag>{bt.tag}</Tag></div>
            <p style={{ color:DM.muted, fontSize:"0.82rem", margin:0, lineHeight:1.6 }}>{bt.description}</p>
            <div style={{ display:"flex", gap:16, marginTop:10 }}><span style={{ fontSize:"0.75rem", color:DM.subtle }}>⏱ {bt.timeline}</span><span style={{ fontSize:"0.75rem", color:DM.subtle }}>₹ {bt.cost}</span></div>
          </div>
          <div style={{ color:DM.subtle, alignSelf:"center" }}>›</div>
        </div>
      ))}
    </div>
  );
}

// ── Documents Page ────────────────────────────────────────────────────────────
function DocumentsPage({ user }) {
  const [activeType, setActiveType] = useState("pvt");
  const [checked, setChecked] = useState({});
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  useEffect(() => {
    store.get(`docs:${user.email}`).then(d => { if (d) setChecked(d); setLoading(false); });
  }, []);

  const toggle = async (doc) => {
    const key = `${activeType}:${doc}`;
    const next = { ...checked, [key]: !checked[key] };
    setChecked(next);
    await store.set(`docs:${user.email}`, next);
    if (!checked[key]) setToast("Document marked ready ✓");
  };

  const current = BUSINESS_TYPES.find(b=>b.id===activeType);
  const doneCount = current ? current.documents.filter(d=>checked[`${activeType}:${d}`]).length : 0;

  return (
    <div>
      <h2 style={{ fontFamily:"'Playfair Display',Georgia,serif", color:DM.text, fontSize:"1.4rem", fontWeight:700, marginBottom:8 }}>Document Checklists</h2>
      <p style={{ color:DM.muted, fontSize:"0.85rem", marginBottom:16, lineHeight:1.6 }}>Track which documents you've gathered. Progress is saved automatically.</p>
      {toast && <Toast msg={toast} onDone={()=>setToast("")} />}
      <div style={{ display:"flex", gap:8, overflowX:"auto", paddingBottom:4, marginBottom:20, scrollbarWidth:"none" }}>
        {BUSINESS_TYPES.map(bt=>(
          <button key={bt.id} onClick={()=>setActiveType(bt.id)} style={{ padding:"6px 14px", borderRadius:20, border:"1px solid", borderColor:activeType===bt.id?DM.gold:DM.border, background:activeType===bt.id?"#1a1a2e":"transparent", color:activeType===bt.id?DM.gold:DM.muted, fontSize:"0.78rem", cursor:"pointer", whiteSpace:"nowrap", fontWeight:activeType===bt.id?600:400 }}>{bt.name}</button>
        ))}
      </div>
      {current && !loading && (
        <>
          <div style={{ ...card, marginBottom:16, padding:"14px 18px" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
              <span style={{ fontSize:"0.8rem", color:DM.text, fontWeight:600 }}>Preparation Progress</span>
              <span style={{ fontSize:"0.78rem", color:DM.gold, fontWeight:700 }}>{doneCount} / {current.documents.length}</span>
            </div>
            <div style={{ height:6, background:DM.surface, borderRadius:3, overflow:"hidden" }}>
              <div style={{ height:"100%", width:`${(doneCount/current.documents.length)*100}%`, background:`linear-gradient(90deg,${DM.gold},#e8c98e)`, borderRadius:3, transition:"width 0.4s" }} />
            </div>
          </div>
          <div style={card}>
            <div style={{ fontSize:"0.7rem", color:DM.gold, textTransform:"uppercase", letterSpacing:1, marginBottom:16 }}>Required Documents — tap to mark ready</div>
            {current.documents.map((doc,i)=>{
              const isChecked = checked[`${activeType}:${doc}`];
              return (
                <div key={i} onClick={()=>toggle(doc)} style={{ display:"flex", alignItems:"center", gap:12, padding:"13px 0", borderBottom:i<current.documents.length-1?`1px solid ${DM.border}`:"none", cursor:"pointer" }}>
                  <div style={{ width:22, height:22, borderRadius:6, border:`2px solid ${isChecked?DM.green:DM.border2}`, background:isChecked?DM.greenBg:"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, transition:"all 0.2s" }}>
                    {isChecked && <span style={{ color:DM.green, fontSize:"0.7rem", fontWeight:700 }}>✓</span>}
                  </div>
                  <span style={{ fontSize:"0.87rem", color:isChecked?DM.subtle:DM.text, textDecoration:isChecked?"line-through":"none", lineHeight:1.4 }}>{doc}</span>
                </div>
              );
            })}
          </div>
          {doneCount===current.documents.length && (
            <div style={{ background:DM.greenBg, border:`1px solid ${DM.green}44`, borderRadius:14, padding:"14px 18px", marginTop:16, display:"flex", gap:12, alignItems:"center" }}>
              <span style={{ fontSize:"1.5rem" }}>🎉</span>
              <div><div style={{ color:DM.green, fontWeight:700, fontSize:"0.9rem" }}>All documents ready!</div><div style={{ color:DM.muted, fontSize:"0.78rem", marginTop:2 }}>You're set to proceed with registration.</div></div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── Reminders Page ────────────────────────────────────────────────────────────
const P_COLOR = { high:"#ef4444", medium:"#f59e0b", low:"#22c55e" };
const P_BG = { high:"#1f0a0a", medium:"#1f1500", low:"#0a1f0a" };
const getDays = d => Math.ceil((new Date(d)-new Date().setHours(0,0,0,0))/864e5);
const fmtDate = d => new Date(d).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});

function RemindersPage({ user }) {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({ title:"", category:"GST", dueDate:"", repeat:"monthly", priority:"medium", notes:"" });
  const [toast, setToast] = useState("");
  const KEY = `reminders:${user.email}`;

  useEffect(() => {
    (async () => {
      const saved = await store.get(KEY);
      setReminders(saved || DEFAULT_REMINDERS);
      setLoading(false);
    })();
  }, []);

  const save = async (list) => { setReminders(list); await store.set(KEY, list); };

  const toggle = async id => {
    const next = reminders.map(r=>r.id===id?{...r,enabled:!r.enabled}:r);
    await save(next);
  };
  const del = async id => { await save(reminders.filter(r=>r.id!==id)); setToast("Reminder deleted"); };

  const openAdd = () => { setForm({title:"",category:"GST",dueDate:"",repeat:"monthly",priority:"medium",notes:""}); setEditItem(null); setShowForm(true); };
  const openEdit = r => { setForm({title:r.title,category:r.category,dueDate:r.dueDate,repeat:r.repeat,priority:r.priority,notes:r.notes}); setEditItem(r.id); setShowForm(true); };

  const handleSave = async () => {
    if (!form.title||!form.dueDate) return;
    if (editItem) {
      const next = reminders.map(r=>r.id===editItem?{...r,...form}:r);
      await save(next); setToast("Reminder updated");
    } else {
      const next = [...reminders, {...form, id:`r${Date.now()}`, enabled:true}];
      await save(next); setToast("Reminder added");
    }
    setShowForm(false);
  };

  const cats = ["All","GST","Tax","MCA","Compliance","IP"];
  const sorted = [...reminders].filter(r=>filter==="All"||r.category===filter).sort((a,b)=>new Date(a.dueDate)-new Date(b.dueDate));
  const overdue = reminders.filter(r=>getDays(r.dueDate)<0).length;
  const dueSoon = reminders.filter(r=>{const d=getDays(r.dueDate);return d>=0&&d<=30;}).length;

  if (loading) return <div style={{ color:DM.muted, padding:40, textAlign:"center" }}>Loading…</div>;

  if (showForm) return (
    <div>
      <button onClick={()=>setShowForm(false)} style={{ ...btnSecondary, marginBottom:20, fontSize:"0.82rem" }}>← Back</button>
      <div style={card}>
        <h3 style={{ color:DM.text, fontSize:"1rem", marginBottom:20 }}>{editItem?"Edit Reminder":"Add Reminder"}</h3>
        <Field label="Title" required value={form.title} onChange={v=>setForm(p=>({...p,title:v}))} placeholder="e.g. GST Filing" />
        <Field label="Due Date" required type="date" value={form.dueDate} onChange={v=>setForm(p=>({...p,dueDate:v}))} />
        <Field label="Notes" value={form.notes} onChange={v=>setForm(p=>({...p,notes:v}))} placeholder="Optional notes" />
        {[{l:"Category",k:"category",opts:["GST","Tax","MCA","Compliance","IP"]},{l:"Repeat",k:"repeat",opts:["monthly","quarterly","yearly","none"]},{l:"Priority",k:"priority",opts:["high","medium","low"]}].map(f=>(
          <div key={f.k} style={{ marginBottom:16 }}>
            <label style={labelStyle}>{f.l}</label>
            <select value={form[f.k]} onChange={e=>setForm(p=>({...p,[f.k]:e.target.value}))} style={{ ...inputStyle, appearance:"none" }}>{f.opts.map(o=><option key={o}>{o}</option>)}</select>
          </div>
        ))}
        <button onClick={handleSave} style={{ ...btnPrimary, width:"100%" }}>Save Reminder</button>
      </div>
    </div>
  );

  return (
    <div>
      {toast && <Toast msg={toast} onDone={()=>setToast("")} />}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
        <h2 style={{ fontFamily:"'Playfair Display',Georgia,serif", color:DM.text, fontSize:"1.4rem", fontWeight:700 }}>Reminders</h2>
        <button onClick={openAdd} style={{ ...btnPrimary, padding:"8px 14px", fontSize:"0.78rem" }}>+ Add</button>
      </div>
      <p style={{ color:DM.muted, fontSize:"0.85rem", marginBottom:20, lineHeight:1.6 }}>Stay on top of filings, renewals & compliance deadlines.</p>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:24 }}>
        {[{l:"Overdue",v:overdue,c:DM.red,bg:DM.redBg},{l:"Due Soon",v:dueSoon,c:DM.amber,bg:DM.amberBg},{l:"Total",v:reminders.length,c:DM.gold,bg:DM.goldBg}].map(s=>(
          <div key={s.l} style={{ background:s.bg, border:`1px solid ${s.c}22`, borderRadius:12, padding:"14px 10px", textAlign:"center" }}>
            <div style={{ fontSize:"1.6rem", fontFamily:"'Playfair Display',Georgia,serif", color:s.c, fontWeight:700 }}>{s.v}</div>
            <div style={{ fontSize:"0.65rem", color:DM.muted, marginTop:3, textTransform:"uppercase", letterSpacing:0.5 }}>{s.l}</div>
          </div>
        ))}
      </div>
      <div style={{ display:"flex", gap:7, overflowX:"auto", paddingBottom:4, marginBottom:20, scrollbarWidth:"none" }}>
        {cats.map(c=>(
          <button key={c} onClick={()=>setFilter(c)} style={{ padding:"5px 12px", borderRadius:20, border:"1px solid", borderColor:filter===c?DM.gold:DM.border2, background:filter===c?"#1a1a2e":"transparent", color:filter===c?DM.gold:DM.muted, fontSize:"0.75rem", cursor:"pointer", whiteSpace:"nowrap", fontWeight:filter===c?600:400 }}>{c}</button>
        ))}
      </div>
      {sorted.map(r=>{
        const days=getDays(r.dueDate); const isOverdue=days<0; const isSoon=days>=0&&days<=7;
        return (
          <div key={r.id} style={{ ...card, marginBottom:10, opacity:r.enabled?1:0.5, borderLeft:`3px solid ${isOverdue?DM.red:isSoon?DM.amber:DM.border}` }}>
            <div style={{ display:"flex", gap:12, alignItems:"flex-start" }}>
              <div style={{ flex:1 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:8 }}>
                  <span style={{ color:DM.text, fontWeight:600, fontSize:"0.9rem", lineHeight:1.4 }}>{r.title}</span>
                  <span style={{ fontSize:"0.65rem", padding:"2px 7px", borderRadius:20, background:P_BG[r.priority], color:P_COLOR[r.priority], flexShrink:0, fontWeight:700, textTransform:"uppercase" }}>{r.priority}</span>
                </div>
                <div style={{ display:"flex", gap:10, marginTop:6, flexWrap:"wrap" }}>
                  <span style={{ fontSize:"0.75rem", color:isOverdue?DM.red:isSoon?DM.amber:DM.muted }}>{isOverdue?`⚠ ${Math.abs(days)}d overdue`:days===0?"⚠ Due today!":`⏱ ${days}d left`}</span>
                  <span style={{ fontSize:"0.72rem", color:DM.subtle }}>📅 {fmtDate(r.dueDate)}</span>
                  <span style={{ fontSize:"0.7rem", color:DM.subtle, background:DM.surface, padding:"1px 7px", borderRadius:20 }}>↻ {r.repeat}</span>
                </div>
                {r.notes && <div style={{ fontSize:"0.78rem", color:DM.subtle, marginTop:6 }}>{r.notes}</div>}
              </div>
            </div>
            <div style={{ display:"flex", gap:8, marginTop:14, paddingTop:12, borderTop:`1px solid ${DM.border}` }}>
              <button onClick={()=>toggle(r.id)} style={{ flex:1, padding:"7px 0", borderRadius:8, border:`1px solid ${DM.border}`, background:r.enabled?DM.greenBg:DM.surface, color:r.enabled?DM.green:DM.subtle, fontSize:"0.75rem", cursor:"pointer" }}>{r.enabled?"● On":"○ Off"}</button>
              <button onClick={()=>openEdit(r)} style={{ flex:1, padding:"7px 0", borderRadius:8, border:`1px solid ${DM.border}`, background:"transparent", color:DM.muted, fontSize:"0.75rem", cursor:"pointer" }}>✎ Edit</button>
              <button onClick={()=>del(r.id)} style={{ flex:1, padding:"7px 0", borderRadius:8, border:`1px solid ${DM.redBg}`, background:"transparent", color:DM.red, fontSize:"0.75rem", cursor:"pointer" }}>✕ Delete</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Experts Page ──────────────────────────────────────────────────────────────
function ExpertsPage({ user }) {
  const [booking, setBooking] = useState(null);
  const [form, setForm] = useState({ date:"", slot:"", message:"" });
  const [myBookings, setMyBookings] = useState([]);
  const [tab, setTab] = useState("experts");
  const [toast, setToast] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const keys = await store.list(`booking:${user.email}:`);
      const all = await Promise.all(keys.map(k=>store.get(k)));
      setMyBookings(all.filter(Boolean));
    })();
  }, []);

  const handleBook = async () => {
    if (!form.date||!form.slot) return;
    setSubmitting(true);
    const b = { id:`bk${Date.now()}`, expertId:booking.id, expertName:booking.name, expertRole:booking.role, date:form.date, slot:form.slot, message:form.message, status:"confirmed", bookedAt:new Date().toISOString(), fee:booking.fee };
    await store.set(`booking:${user.email}:${b.id}`, b);
    setMyBookings(p=>[...p, b]);
    setBooking(null); setForm({date:"",slot:"",message:""});
    setSubmitting(false); setToast("Booking confirmed! 🎉"); setTab("bookings");
  };

  const cancel = async (id) => {
    await store.del(`booking:${user.email}:${id}`);
    setMyBookings(p=>p.filter(b=>b.id!==id));
    setToast("Booking cancelled");
  };

  if (booking) return (
    <div>
      <button onClick={()=>setBooking(null)} style={{ ...btnSecondary, marginBottom:20, fontSize:"0.82rem" }}>← Back</button>
      <div style={card}>
        <div style={{ display:"flex", gap:14, alignItems:"center", marginBottom:24, paddingBottom:20, borderBottom:`1px solid ${DM.border}` }}>
          <div style={{ width:48, height:48, borderRadius:"50%", background:`linear-gradient(135deg,${DM.gold},${DM.goldDim})`, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontWeight:700 }}>{booking.initials}</div>
          <div>
            <div style={{ color:DM.text, fontWeight:600 }}>{booking.name}</div>
            <div style={{ color:DM.muted, fontSize:"0.8rem" }}>{booking.specialization}</div>
            <div style={{ color:DM.gold, fontSize:"0.8rem", marginTop:2 }}>{booking.fee}</div>
          </div>
        </div>
        <Field label="Preferred Date" required type="date" value={form.date} onChange={v=>setForm(p=>({...p,slot:"",date:v}))} />
        <div style={{ marginBottom:16 }}>
          <label style={labelStyle}>Available Slot *</label>
          <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
            {booking.slots.map(s=>(
              <button key={s} onClick={()=>setForm(p=>({...p,slot:s}))} style={{ padding:"8px 14px", borderRadius:8, border:`1px solid ${form.slot===s?DM.gold:DM.border2}`, background:form.slot===s?"#1a1a2e":"transparent", color:form.slot===s?DM.gold:DM.muted, fontSize:"0.82rem", cursor:"pointer" }}>{s}</button>
            ))}
          </div>
        </div>
        <div style={{ marginBottom:16 }}>
          <label style={labelStyle}>Your Query (optional)</label>
          <textarea value={form.message} onChange={e=>setForm(p=>({...p,message:e.target.value}))} rows={3} placeholder="Briefly describe what you need help with..." style={{ ...inputStyle, resize:"none", lineHeight:1.7 }} />
        </div>
        <button onClick={handleBook} disabled={!form.date||!form.slot||submitting} style={{ ...btnPrimary, width:"100%", opacity:(!form.date||!form.slot||submitting)?0.5:1 }}>{submitting?"Confirming…":"Confirm Booking"}</button>
      </div>
    </div>
  );

  return (
    <div>
      {toast && <Toast msg={toast} onDone={()=>setToast("")} />}
      <h2 style={{ fontFamily:"'Playfair Display',Georgia,serif", color:DM.text, fontSize:"1.4rem", fontWeight:700, marginBottom:8 }}>Expert Advisors</h2>
      <div style={{ display:"flex", gap:8, marginBottom:24 }}>
        {["experts","bookings"].map(t=>(
          <button key={t} onClick={()=>setTab(t)} style={{ padding:"6px 16px", borderRadius:20, border:"1px solid", borderColor:tab===t?DM.gold:DM.border, background:tab===t?"#1a1a2e":"transparent", color:tab===t?DM.gold:DM.muted, fontSize:"0.8rem", cursor:"pointer", fontWeight:tab===t?600:400, textTransform:"capitalize" }}>{t==="experts"?"Find Experts":`My Bookings (${myBookings.length})`}</button>
        ))}
      </div>

      {tab==="experts" && EXPERTS.map(e=>(
        <div key={e.id} style={{ ...card, marginBottom:12 }}>
          <div style={{ display:"flex", gap:14, alignItems:"flex-start" }}>
            <div style={{ width:46, height:46, borderRadius:"50%", background:e.available?`linear-gradient(135deg,${DM.gold},${DM.goldDim})`:DM.surface, display:"flex", alignItems:"center", justifyContent:"center", color:e.available?"#fff":DM.subtle, fontWeight:700, fontSize:"0.9rem", flexShrink:0 }}>{e.initials}</div>
            <div style={{ flex:1 }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                <div><div style={{ color:DM.text, fontWeight:600, marginBottom:2 }}>{e.name}</div><div style={{ color:DM.muted, fontSize:"0.75rem" }}>{e.role} · {e.experience}</div></div>
                <span style={{ fontSize:"0.72rem", padding:"2px 8px", borderRadius:20, background:e.available?DM.greenBg:DM.surface, color:e.available?DM.green:DM.subtle }}>{e.available?"● Available":"● Busy"}</span>
              </div>
              <div style={{ color:DM.muted, fontSize:"0.8rem", marginTop:6, marginBottom:6 }}>{e.bio}</div>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}><StarRating rating={e.rating} /><span style={{ color:DM.gold, fontSize:"0.82rem", fontWeight:600 }}>{e.fee}</span></div>
            </div>
          </div>
          {e.available && <button onClick={()=>setBooking(e)} style={{ ...btnPrimary, width:"100%", marginTop:14, fontSize:"0.82rem", padding:"10px 0" }}>Book Session</button>}
        </div>
      ))}

      {tab==="bookings" && (
        myBookings.length===0
          ? <div style={{ textAlign:"center", padding:"40px 0", color:DM.muted }}><div style={{ fontSize:"2.5rem", marginBottom:12 }}>📅</div><div>No bookings yet. Find an expert above!</div></div>
          : myBookings.map(b=>(
            <div key={b.id} style={{ ...card, marginBottom:12 }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
                <div><div style={{ color:DM.text, fontWeight:600, fontSize:"0.9rem" }}>{b.expertName}</div><div style={{ color:DM.muted, fontSize:"0.75rem", marginTop:2 }}>{b.expertRole}</div></div>
                <span style={{ fontSize:"0.65rem", padding:"2px 8px", borderRadius:20, background:DM.greenBg, color:DM.green, fontWeight:700 }}>✓ {b.status}</span>
              </div>
              <div style={{ fontSize:"0.8rem", color:DM.muted, marginBottom:4 }}>📅 {fmtDate(b.date)} at {b.slot}</div>
              <div style={{ fontSize:"0.8rem", color:DM.muted, marginBottom:4 }}>💰 {b.fee}</div>
              {b.message && <div style={{ fontSize:"0.78rem", color:DM.subtle, marginTop:6, fontStyle:"italic" }}>"{b.message}"</div>}
              <button onClick={()=>cancel(b.id)} style={{ marginTop:12, width:"100%", padding:"8px 0", borderRadius:8, border:`1px solid ${DM.redBg}`, background:"transparent", color:DM.red, fontSize:"0.78rem", cursor:"pointer" }}>Cancel Booking</button>
            </div>
          ))
      )}
    </div>
  );
}

// ── AI Chat Page ──────────────────────────────────────────────────────────────
function ChatPage({ user }) {
  const HIST_KEY = `chat:${user.email}`;
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [histLoaded, setHistLoaded] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    store.get(HIST_KEY).then(saved => {
      setMessages(saved || [{ role:"assistant", text:"Hello! I'm StartRight's AI legal assistant powered by Claude. Ask me anything about registering a business, GST, compliance, or startup law in India. 🇮🇳" }]);
      setHistLoaded(true);
    });
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:"smooth" }); }, [messages]);

  const send = async () => {
    if (!input.trim()||loading) return;
    const msg = input.trim(); setInput(""); setError("");
    const userMsg = { role:"user", text:msg };
    const next = [...messages, userMsg];
    setMessages(next);
    setLoading(true);
    try {
      const reply = await askClaude(next.filter(m=>m.role!=="assistant"||m!==next[0]));
      const withReply = [...next, { role:"assistant", text:reply }];
      setMessages(withReply);
      // persist last 20 messages to avoid storage bloat
      await store.set(HIST_KEY, withReply.slice(-20));
    } catch(e) {
      setError("AI unavailable. Check connection and try again.");
      setMessages(next);
    }
    setLoading(false);
  };

  const clearChat = async () => {
    const init = [{ role:"assistant", text:"Chat cleared. How can I help you today?" }];
    setMessages(init); await store.set(HIST_KEY, init);
  };

  const SUGGESTIONS = ["How do I register a Pvt Ltd company?","What documents do I need for GST?","Explain DPIIT startup recognition","Difference between LLP and Pvt Ltd","How to apply for trademark in India"];

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"calc(100vh - 160px)" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4 }}>
        <h2 style={{ fontFamily:"'Playfair Display',Georgia,serif", color:DM.text, fontSize:"1.4rem", fontWeight:700 }}>AI Legal Assistant</h2>
        {messages.length>1 && <button onClick={clearChat} style={{ fontSize:"0.72rem", color:DM.muted, background:"transparent", border:`1px solid ${DM.border}`, borderRadius:8, padding:"4px 10px", cursor:"pointer" }}>Clear</button>}
      </div>
      <p style={{ color:DM.muted, fontSize:"0.82rem", marginBottom:12 }}>Powered by Claude · Specialised in Indian startup law</p>

      {messages.length===1 && (
        <div style={{ marginBottom:16 }}>
          <div style={{ fontSize:"0.72rem", color:DM.subtle, marginBottom:8, textTransform:"uppercase", letterSpacing:0.5 }}>Suggested questions</div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
            {SUGGESTIONS.map(s=>(
              <button key={s} onClick={()=>{ setInput(s); }} style={{ background:DM.surface, border:`1px solid ${DM.border2}`, borderRadius:20, padding:"5px 12px", color:DM.muted, fontSize:"0.75rem", cursor:"pointer" }}>{s}</button>
            ))}
          </div>
        </div>
      )}

      <div style={{ flex:1, overflowY:"auto", paddingRight:4, scrollbarWidth:"thin", scrollbarColor:`${DM.border} transparent` }}>
        {messages.map((m,i)=>(
          <div key={i} style={{ display:"flex", justifyContent:m.role==="user"?"flex-end":"flex-start", marginBottom:12 }}>
            {m.role==="assistant" && <div style={{ width:28, height:28, borderRadius:"50%", background:`linear-gradient(135deg,${DM.gold},${DM.goldDim})`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"0.7rem", flexShrink:0, marginRight:8, marginTop:2 }}>⚖</div>}
            <div style={{ maxWidth:"80%", padding:"10px 14px", borderRadius:m.role==="user"?"16px 16px 4px 16px":"16px 16px 16px 4px", background:m.role==="user"?`linear-gradient(135deg,${DM.gold},${DM.goldDim})`:DM.surface, color:m.role==="user"?"#080808":DM.muted, fontSize:"0.87rem", lineHeight:1.8, border:m.role==="assistant"?`1px solid ${DM.border}`:"none", whiteSpace:"pre-wrap" }}>{m.text}</div>
          </div>
        ))}
        {loading && (
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:12 }}>
            <div style={{ width:28, height:28, borderRadius:"50%", background:`linear-gradient(135deg,${DM.gold},${DM.goldDim})`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"0.7rem" }}>⚖</div>
            <div style={{ background:DM.surface, borderRadius:12, padding:"10px 16px", border:`1px solid ${DM.border}`, display:"flex", gap:4 }}>
              {[0,1,2].map(i=><div key={i} style={{ width:6, height:6, borderRadius:"50%", background:DM.gold, animation:`pulse 1.2s ${i*0.2}s infinite`, opacity:0.6 }} />)}
            </div>
          </div>
        )}
        {error && <ErrorMsg>{error}</ErrorMsg>}
        <div ref={bottomRef} />
      </div>

      <div style={{ display:"flex", gap:10, paddingTop:12, borderTop:`1px solid ${DM.border}`, marginTop:8 }}>
        <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&send()} placeholder="Ask about business registration, GST, compliance..." style={{ ...inputStyle, flex:1, margin:0 }} />
        <button onClick={send} disabled={!input.trim()||loading} style={{ ...btnPrimary, padding:"10px 18px", opacity:(!input.trim()||loading)?0.5:1 }}>→</button>
      </div>
    </div>
  );
}

// ── Profile Page ──────────────────────────────────────────────────────────────
function ProfilePage({ user, onLogout }) {
  const [bookingCount, setBookingCount] = useState(0);
  const [reminderCount, setReminderCount] = useState(0);
  const [docCount, setDocCount] = useState(0);
  const [toast, setToast] = useState("");

  useEffect(() => {
    (async () => {
      const bk = await store.list(`booking:${user.email}:`);
      const rm = await store.get(`reminders:${user.email}`);
      const dc = await store.get(`docs:${user.email}`);
      setBookingCount(bk.length);
      setReminderCount((rm||DEFAULT_REMINDERS).length);
      setDocCount(Object.values(dc||{}).filter(Boolean).length);
    })();
  }, []);

  const clearAllData = async () => {
    const bk = await store.list(`booking:${user.email}:`);
    await Promise.all(bk.map(k=>store.del(k)));
    await store.del(`reminders:${user.email}`);
    await store.del(`docs:${user.email}`);
    await store.del(`chat:${user.email}`);
    setToast("All data cleared");
    setBookingCount(0); setDocCount(0); setReminderCount(DEFAULT_REMINDERS.length);
  };

  return (
    <div>
      {toast && <Toast msg={toast} onDone={()=>setToast("")} />}
      <div style={{ textAlign:"center", padding:"32px 0 28px" }}>
        <div style={{ width:72, height:72, borderRadius:"50%", background:`linear-gradient(135deg,${DM.gold},${DM.goldDim})`, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontWeight:700, fontSize:"1.5rem", margin:"0 auto 16px" }}>{user.name.split(" ").map(n=>n[0]).join("").slice(0,2)}</div>
        <h2 style={{ fontFamily:"'Playfair Display',Georgia,serif", color:DM.text, fontSize:"1.3rem", fontWeight:700, marginBottom:4 }}>{user.name}</h2>
        <p style={{ color:DM.muted, fontSize:"0.85rem" }}>{user.email}</p>
        <p style={{ fontSize:"0.72rem", color:DM.subtle, marginTop:4 }}>Member since {new Date(user.createdAt||Date.now()).toLocaleDateString("en-IN",{month:"long",year:"numeric"})}</p>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:24 }}>
        {[{l:"Bookings",v:bookingCount},{l:"Reminders",v:reminderCount},{l:"Docs Checked",v:docCount}].map(s=>(
          <div key={s.l} style={card}><div style={{ fontSize:"1.6rem", fontFamily:"'Playfair Display',Georgia,serif", color:DM.gold, fontWeight:700, textAlign:"center" }}>{s.v}</div><div style={{ fontSize:"0.65rem", color:DM.muted, marginTop:4, textAlign:"center" }}>{s.l}</div></div>
        ))}
      </div>
      <div style={card}>
        <div style={{ fontSize:"0.7rem", color:DM.gold, textTransform:"uppercase", letterSpacing:1, marginBottom:12 }}>Account</div>
        {[["Name", user.name], ["Email", user.email], ["Account Type", "Entrepreneur"]].map(([l,v])=>(
          <div key={l} style={{ display:"flex", justifyContent:"space-between", padding:"10px 0", borderBottom:`1px solid ${DM.border}` }}>
            <span style={{ fontSize:"0.78rem", color:DM.muted }}>{l}</span>
            <span style={{ fontSize:"0.82rem", color:DM.text, fontWeight:500 }}>{v}</span>
          </div>
        ))}
      </div>
      <div style={{ marginTop:16 }}>
        <button onClick={clearAllData} style={{ ...btnSecondary, width:"100%", marginBottom:10, color:DM.amber, borderColor:DM.amberBg }}>🗑 Clear All My Data</button>
        <button onClick={onLogout} style={{ ...btnSecondary, width:"100%", color:DM.red, borderColor:DM.redBg }}>Sign Out</button>
      </div>
    </div>
  );
}

// ── Nav & App Root ────────────────────────────────────────────────────────────
const NAV = [
  {id:"home",label:"Home",icon:"⌂"},
  {id:"explore",label:"Explore",icon:"◈"},
  {id:"documents",label:"Docs",icon:"☰"},
  {id:"reminders",label:"Remind",icon:"◷"},
  {id:"experts",label:"Experts",icon:"◉"},
  {id:"chat",label:"AI Chat",icon:"◎"},
  {id:"profile",label:"Profile",icon:"👤"},
];

export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("home");
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    store.get("session").then(s => { if (s) setUser(s); setAuthLoading(false); });
  }, []);

  const onAuth = async (u) => { await store.set("session", u); setUser(u); setPage("home"); };
  const onLogout = async () => { await store.del("session"); setUser(null); setPage("home"); };

  if (authLoading) return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:DM.bg }}>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontSize:"2rem", marginBottom:12 }}>⚖️</div>
        <div style={{ color:DM.muted, fontSize:"0.9rem" }}>Loading StartRight…</div>
      </div>
    </div>
  );

  if (!user) return <AuthGate onAuth={onAuth} />;

  const pages = {
    home: <HomePage user={user} setPage={setPage} />,
    explore: <ExplorePage />,
    documents: <DocumentsPage user={user} />,
    reminders: <RemindersPage user={user} />,
    experts: <ExpertsPage user={user} />,
    chat: <ChatPage user={user} />,
    profile: <ProfilePage user={user} onLogout={onLogout} />,
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@400;500;600&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        html,body,#root{background:${DM.bg}!important;min-height:100vh;}
        body{font-family:'DM Sans',sans-serif;color:${DM.muted};-webkit-font-smoothing:antialiased;}
        ::-webkit-scrollbar{width:3px;}::-webkit-scrollbar-thumb{background:${DM.border2};border-radius:4px;}
        input[type=date]::-webkit-calendar-picker-indicator{filter:invert(0.4);}
        select option{background:${DM.card};color:${DM.text};}
        input::placeholder,textarea::placeholder{color:${DM.subtle};}
        @keyframes pulse{0%,100%{opacity:0.3;transform:scale(0.8);}50%{opacity:1;transform:scale(1.2);}}
      `}</style>
      <div style={{ minHeight:"100vh", maxWidth:480, margin:"0 auto", padding:"0 0 88px", background:DM.bg }}>
        <div style={{ padding:"20px 20px 0", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <div style={{ fontFamily:"'Playfair Display',Georgia,serif", color:DM.text, fontSize:"1.1rem", fontWeight:700 }}>StartRight</div>
            <div style={{ fontSize:"0.6rem", color:DM.subtle, letterSpacing:1.5, textTransform:"uppercase" }}>Legal Guide · India</div>
          </div>
          <button onClick={()=>setPage("profile")} style={{ width:36, height:36, borderRadius:"50%", background:`linear-gradient(135deg,${DM.gold},${DM.goldDim})`, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontWeight:700, fontSize:"0.78rem", border:"none", cursor:"pointer" }}>{user.name.split(" ").map(n=>n[0]).join("").slice(0,2)}</button>
        </div>
        <div style={{ padding:"20px 16px 0" }}>{pages[page]}</div>
        <div style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:480, background:`rgba(8,10,14,0.98)`, borderTop:`1px solid ${DM.border}`, display:"flex", backdropFilter:"blur(24px)" }}>
          {NAV.map(n=>(
            <button key={n.id} onClick={()=>setPage(n.id)} style={{ flex:1, padding:"10px 0", background:"none", border:"none", cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
              <span style={{ fontSize:"1rem", color:page===n.id?DM.gold:DM.subtle }}>{n.icon}</span>
              <span style={{ fontSize:"0.5rem", color:page===n.id?DM.gold:DM.subtle, fontWeight:page===n.id?700:400 }}>{n.label}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}