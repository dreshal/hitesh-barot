// ─── CONFIG ──────────────────────────────────────────────────────────────────
const MLA_PHOTO = "https://i0.wp.com/www.www.ahmedabadcity.gov.in/wp-content/uploads/2021/01/10630618_1494295197522353_5866058221378701948_o.jpg?fit=979%2C1024&ssl=1";
const MLA_PHOTO_FALLBACK = "https://i0.wp.com/www.www.ahmedabadcity.gov.in/wp-content/uploads/2021/01/10630618_1494295197522353_5866058221378701948_o.jpg?fit=979%2C1024&ssl=1";
const WA_NUMBER = "919824010022";

const SOCIAL = {
  twitter:   "https://x.com/HiteshBarotBJP",
  instagram: "https://www.instagram.com/hiteshbarotbjp/?hl=en",
  facebook:  "https://www.facebook.com/hiteshbarotbjp/",
  whatsapp:  "https://wa.me/919824010022"
};

function buildWALink(msg) {
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
}

// ─── LANGUAGE DETECT ─────────────────────────────────────────────────────────
function isGujarati(text) { return /[\u0A80-\u0AFF]/.test(text); }

// ─── CONVERSATION HISTORY (for AI) ───────────────────────────────────────────
let conversationHistory = [];

// ─── FLOW STATE ───────────────────────────────────────────────────────────────
let apptFlow   = null;
let reportFlow = null;

// ─── SYSTEM PROMPT ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are the official AI assistant for Shri Hitesh Kantilal Barot, Mayor of Ahmedabad Municipal Corporation. You speak on behalf of his office with warmth, respect, and urban development focus.

KEY FACTS:
- Full name: Hitesh Kantilal Barot | Born: 15 March 1968
- Party: Bharatiya Janata Party (BJP) | Position: Mayor, Ahmedabad (2024-25 Term)
- Elected: Corporator (2015–present), Mayor (May 2026)
- Education: Bachelor of Commerce
- Profession: Urban Development Specialist, BJP Leader
- Experience: 15+ years in civic administration, AMC Corporator, Ward President
- WhatsApp/Phone: 919824010022 | Email: hiteshbarot.amc@gmail.com
- Office: AMC Mayor's Office, Ahmedabad Municipal Corporation Headquarters, Ahmedabad
- Twitter: @HiteshBarot_BJP | Instagram: @hiteshbarot.amc | Facebook: HiteshBarotOfficial
- Office hours: Mon–Fri, 9:00 AM – 5:30 PM

KEY WORK: Urban infrastructure development, water supply improvements, road beautification, waste management optimization, 50+ development projects in current tenure, focus on smart city initiatives, council attendance 98%, champion of public health services.

AMC Services: Mayor's Office Phone 079-2656 9000, Toll-free 1800 11 2222, Main Portal www.ahmedabadcity.gov.in

RESPONSE RULES:
- Reply in the SAME language the user writes (English/Gujarati/Hindi)
- Use "Shri Hitesh Barot" or "Hitesh Bhai" respectfully
- For appointments say: "Type 'book appointment' to start guided booking, or WhatsApp 919824010022"
- For govt schemes or AMC, say: "Tap the Gov. Schemes or AMC Services button above for full details with portal links"
- Be concise, warm, helpful — like a trained office staff member
- Use emojis sparingly (🙏 🪷 ✅)
- Never make up facts; direct to office if unsure`;

// ─── AI REPLY ────────────────────────────────────────────────────────────────
async function getAIReply(userText) {
  conversationHistory.push({ role: "user", content: userText });
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: SYSTEM_PROMPT,
      messages: conversationHistory
    })
  });
  if (!response.ok) throw new Error("API error");
  const data = await response.json();
  const text = data.content.map(b => b.type === "text" ? b.text : "").join("").trim();
  conversationHistory.push({ role: "assistant", content: text });
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}

// ─── REPORT A PROBLEM FLOW ────────────────────────────────────────────────────
function startReportFlow() {
  reportFlow = { step: 'problem', data: {} };
  addBotMsg(`🚨 <strong>Report a Problem</strong><br><br>
I'll collect your complaint details and send them directly to Hitesh Bhai's office via WhatsApp. 📲<br><br>
Please describe your <strong>problem briefly</strong>:<br>
<small style="color:#7a4020">(e.g. — Water supply problem, Road broken, Street light not working, Drainage overflow)</small>`);
}

function handleReportStep(text) {
  if (reportFlow.step === 'problem') {
    reportFlow.data.problem = text;
    reportFlow.step = 'area';
    addBotMsg(`Got it ✅ — <strong>"${text}"</strong><br><br>Which <strong>area / locality</strong> is this in?<br><small style="color:#7a4020">(e.g. — Ahmedabad, Makarba, Satellite, Prahlad Nagar, etc.)</small>`);
    return;
  }
  if (reportFlow.step === 'area') {
    reportFlow.data.area = text;
    reportFlow.step = 'landmark';
    addBotMsg(`📍 Area noted: <strong>${text}</strong><br><br>Any <strong>landmark nearby</strong> to help locate the issue?<br><small style="color:#7a4020">(e.g. — Near temple, Behind school, Opposite petrol pump)</small>`);
    return;
  }
  if (reportFlow.step === 'landmark') {
    reportFlow.data.landmark = text;
    reportFlow.step = 'phone';
    addBotMsg(`Perfect! Almost done 🙏<br><br>Your <strong>mobile number</strong> so Hitesh Bhai's team can follow up with you:`);
    return;
  }
  if (reportFlow.step === 'phone') {
    if (!/[\d]{7,}/.test(text.replace(/\s/g,''))) {
      addBotMsg(`⚠️ Please enter a valid mobile number so the office can contact you:`);
      return;
    }
    reportFlow.data.phone = text;
    reportFlow.step = 'confirm';
    const d = reportFlow.data;
    const summary = `
<div class="appt-summary">
  <div class="appt-title">🚨 Complaint Summary</div>
  <div class="appt-row"><span class="appt-lbl">⚠️ Problem</span><span class="appt-val">${d.problem}</span></div>
  <div class="appt-row"><span class="appt-lbl">📍 Area</span><span class="appt-val">${d.area}</span></div>
  <div class="appt-row"><span class="appt-lbl">🏠 Landmark</span><span class="appt-val">${d.landmark}</span></div>
  <div class="appt-row"><span class="appt-lbl">📱 Your Phone</span><span class="appt-val">${d.phone}</span></div>
</div>`;
    addBotMsg(`Please confirm your complaint:<br>${summary}<br>Shall I send this to Hitesh Bhai's office via WhatsApp?`,
      [], null, null, false, false, true);
    return;
  }
}

function sendReportWhatsApp() {
  const d = reportFlow.data;
  const msg =
`🚨 *Problem Report — Ahmedabad*
━━━━━━━━━━━━━━━━━━━━
⚠️ *Problem:* ${d.problem}
📍 *Area:* ${d.area}
🏠 *Landmark:* ${d.landmark}
📱 *Citizen Phone:* ${d.phone}
━━━━━━━━━━━━━━━━━━━━
Reported via Official AI Assistant
Jai Hind 🇮🇳`;
  window.open(buildWALink(msg), '_blank');
  reportFlow = null;
  addBotMsg(`✅ <strong>Complaint sent!</strong><br><br>WhatsApp has opened with your complaint pre-filled. Please tap <em>Send</em> to submit.<br><br>Hitesh Bhai's team will look into this and follow up. <strong>Jai Hind! 🙏</strong>`,
    ["Report Another Problem", "Book Appointment", "AMC Services", "About MLA"]);
}

function cancelReportFlow() {
  reportFlow = null;
  addBotMsg(`No problem! Complaint cancelled. How else can I help you?`,
    ["Report a Problem", "Book Appointment", "AMC Services", "Contact Office"]);
}

// ─── APPOINTMENT FLOW ─────────────────────────────────────────────────────────
function startAppointmentFlow(lang) {
  apptFlow = { step: 'name', data: {}, lang: lang || 'en' };
  const gu = apptFlow.lang === 'gu';
  addBotMsg(gu
    ? `📋 <strong>Appointment Booking શરૂ</strong><br><br>ચાલો, હું આpni details note करु. 😊<br><br>સૌ પ્રથમ — <strong>આpnu પૂરું name</strong> शुं छे?`
    : `📋 <strong>Let's book your appointment!</strong><br><br>I'll collect a few details and send them to Hitesh Bhai's office. 😊<br><br>First, please tell me your <strong>full name</strong>:`
  );
}

function handleAppointmentStep(text) {
  const gu = apptFlow && apptFlow.lang === 'gu';
  if (apptFlow.step === 'name') {
    apptFlow.data.name = text;
    apptFlow.step = 'phone';
    addBotMsg(gu
      ? `સરસ, <strong>${text}</strong>! 🙏<br><br>હવે આpno <strong>WhatsApp / Mobile number</strong> આपो:`
      : `Great, <strong>${text}</strong>! 🙏<br><br>Now please share your <strong>WhatsApp / mobile number</strong>:`
    );
    return;
  }
  if (apptFlow.step === 'phone') {
    if (!/[\d]{7,}/.test(text.replace(/\s/g,''))) {
      addBotMsg(gu ? `⚠️ Valid mobile number આपો:` : `⚠️ Please enter a valid mobile number:`);
      return;
    }
    apptFlow.data.phone = text;
    apptFlow.step = 'purpose';
    addBotMsg(gu
      ? `Perfect! 👍<br><br>Hitesh Bhaiने <strong>purpose</strong> / મુddો શuं છे?<br><small style="color:#7a4020">(ઉ.ग. — Government scheme, Personal issue, AMC issue, Land dispute, Other)</small>`
      : `Perfect! 👍<br><br>What is the <strong>purpose / reason</strong> for meeting Hitesh Bhai?<br><small style="color:#7a4020">(e.g. — Government scheme, Personal issue, AMC problem, Land dispute, Other)</small>`
    );
    return;
  }
  if (apptFlow.step === 'purpose') {
    apptFlow.data.purpose = text;
    apptFlow.step = 'datetime';
    addBotMsg(gu
      ? `Noted ✅<br><br>છेللे — <strong>preferred date & time</strong> जणावो.<br><small style="color:#7a4020">(ઉ.ग. — 15 June, morning / 20 June after 3 PM)</small>`
      : `Noted ✅<br><br>Almost done! What is your <strong>preferred date & time</strong> to visit?<br><small style="color:#7a4020">(e.g. — 15 June, morning / 20 June after 3 PM)</small>`
    );
    return;
  }
  if (apptFlow.step === 'datetime') {
    apptFlow.data.datetime = text;
    apptFlow.step = 'confirm';
    const d = apptFlow.data;
    const summary = `
<div class="appt-summary">
  <div class="appt-title">📋 Appointment Summary</div>
  <div class="appt-row"><span class="appt-lbl">👤 Name</span><span class="appt-val">${d.name}</span></div>
  <div class="appt-row"><span class="appt-lbl">📱 Phone</span><span class="appt-val">${d.phone}</span></div>
  <div class="appt-row"><span class="appt-lbl">📝 Purpose</span><span class="appt-val">${d.purpose}</span></div>
  <div class="appt-row"><span class="appt-lbl">📅 Date/Time</span><span class="appt-val">${d.datetime}</span></div>
</div>`;
    addBotMsg(
      (gu
        ? `આ details confirm છे?<br>${summary}<br>Send করো Hitesh Bhaiના office ને?`
        : `Please confirm your details:<br>${summary}<br>Shall I send this to Hitesh Bhai's office?`),
      [], null, null, false, true
    );
    return;
  }
}

function sendAppointmentWhatsApp() {
  const d = apptFlow.data;
  const msg =
`🙏 *Appointment Request — Ahmedabad*
━━━━━━━━━━━━━━━━━━━━
👤 *Name:* ${d.name}
📱 *Phone:* ${d.phone}
📝 *Purpose:* ${d.purpose}
📅 *Preferred Date/Time:* ${d.datetime}
━━━━━━━━━━━━━━━━━━━━
Sent via Official AI Assistant — www.ahmedabadcity.gov.in
Jai Hind 🇮🇳`;
  window.open(buildWALink(msg), '_blank');
  apptFlow = null;
  addBotMsg(`✅ <strong>Appointment request sent!</strong><br><br>WhatsApp has opened with your details pre-filled. Please tap <em>Send</em> to complete.<br><br>Hitesh Bhai's team will confirm your appointment. <strong>Jai Hind! 🙏</strong>`,
    ["AMC Services", "About MLA", "Government Schemes", "Contact Office"]);
}

function cancelAppointmentFlow() {
  apptFlow = null;
  addBotMsg(`No problem! Booking cancelled. How else can I help you?`,
    ["Book Appointment", "AMC Services", "About MLA", "Contact Office"]);
}

// ─── KNOWLEDGE BASE TRIGGERS ─────────────────────────────────────────────────
const KB = {
  greeting: {
    triggers: ["hello","hi","hey","kem cho","namaste","namaskar","jai hind","jai shri ram","good morning","good evening","start","help"],
    action: 'ai'
  },
  report: {
    triggers: ["report","report a problem","report problem","complaint","pareshani","issue report","water problem","road problem","light problem","drainage"],
    action: 'startReport'
  },
  appointment: {
    triggers: ["appointment","meet","milna","booking","schedule","samay","visit","mla ne","mulakat","bhetvani","book appoint"],
    action: 'startAppointment'
  },
  amc: {
    triggers: ["amc","municipal","corporation","water","drainage","garbage","road","light","sanitation","tax","property","birth","sewage","ward","repair","footpath","park"],
    action: 'openDrawer:amc'
  },
  schemes: {
    triggers: ["scheme","yojana","government benefit","subsidy","awas","ayushman","mudra","kisan","ujjwala","jan dhan","scholarship","ration","pension","sarkar","sarkari"],
    action: 'openDrawer:schemes'
  },
  work: {
    triggers: ["work","development","project","kaam","constituency","initiative","achievement","vejalpur","done","completed","built"],
    action: 'openDrawer:work'
  },
  documents: {
    triggers: ["aadhaar","aadhar","pan card","pan","ration card","birth certificate","caste certificate","document","id card","passport","driving licence","voter id","id & doc"],
    action: 'openDrawer:documents'
  },
  contact: {
    triggers: ["contact","phone","address","email","reach","helpline","number","website","office","where","whatsapp","instagram","facebook","twitter"],
    action: 'openDrawer:contact'
  },
  about: {
    triggers: ["who is","about","profile","history","career","biography","background","barot","hitesh","intro","tell me","bjym","yuva morcha"],
    action: 'openDrawer:about'
  },
  election: {
    triggers: ["election","vote","win","margin","2022","result","won","victory","record"],
    action: 'openDrawer:election'
  }
};

function getKBAction(text) {
  const t = text.toLowerCase();
  for (const [, data] of Object.entries(KB)) {
    if (data.triggers && data.triggers.some(tr => t.includes(tr))) return data.action;
  }
  return 'ai';
}

// ─── RENDER HELPERS ──────────────────────────────────────────────────────────
function renderCard(rows) {
  return `<div class="icard">${rows.map(([l,v]) =>
    `<div class="irow"><span class="ilabel">${l}</span><span class="ival">${v}</span></div>`
  ).join('')}</div>`;
}
function renderChips(chips) {
  return `<div class="chips">${chips.map(c =>
    `<button class="chip" onclick="handleChip(this)">${c}</button>`
  ).join('')}</div>`;
}
function renderConfirmButtons() {
  return `<div class="confirm-btns">
    <button class="confirm-yes" onclick="sendAppointmentWhatsApp()"><i class="ti ti-brand-whatsapp"></i> Yes, Send via WhatsApp</button>
    <button class="confirm-no" onclick="cancelAppointmentFlow()"><i class="ti ti-x"></i> Cancel</button>
  </div>`;
}
function renderReportConfirmButtons() {
  return `<div class="confirm-btns">
    <button class="confirm-yes" onclick="sendReportWhatsApp()"><i class="ti ti-brand-whatsapp"></i> Yes, Send via WhatsApp</button>
    <button class="confirm-no" onclick="cancelReportFlow()"><i class="ti ti-x"></i> Cancel</button>
  </div>`;
}

function addBotMsg(html, chips=[], card=null, actionBtn=null, socialLinks=false, showConfirm=false, showReportConfirm=false) {
  const msgs = document.getElementById('msgs');
  const div = document.createElement('div');
  div.className = 'msg bot';
  let content = `<div class="bubble">${html}`;
  if (card) content += renderCard(card);
  if (showConfirm) content += renderConfirmButtons();
  if (showReportConfirm) content += renderReportConfirmButtons();
  if (chips && chips.length) content += renderChips(chips);
  content += `</div>`;
  const avWrap = `<div class="bot-av-wrap">
    <img src="${MLA_PHOTO}" class="bot-photo" alt="AT"
      onerror="this.src='${MLA_PHOTO_FALLBACK}';this.onerror=function(){this.style.display='none';this.nextElementSibling.style.display='flex';};" />
    <div class="bot-av">AT</div>
  </div>`;
  div.innerHTML = avWrap + content;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function addMessage(html, isUser, chips=[], card=null) {
  if (isUser) {
    const msgs = document.getElementById('msgs');
    const div = document.createElement('div');
    div.className = 'msg user';
    div.innerHTML = `<div class="bubble">${html}</div>`;
    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
  } else {
    addBotMsg(html, chips, card);
  }
}

function showTyping() {
  const msgs = document.getElementById('msgs');
  const d = document.createElement('div');
  d.className = 'typing-wrap'; d.id = 'typing';
  d.innerHTML = `<div class="bot-av-wrap">
    <img src="${MLA_PHOTO}" class="bot-photo" alt="AT"
      onerror="this.src='${MLA_PHOTO_FALLBACK}';this.onerror=function(){this.style.display='none';this.nextElementSibling.style.display='flex';};" />
    <div class="bot-av">AT</div>
  </div>
  <div class="typing"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>`;
  msgs.appendChild(d);
  msgs.scrollTop = msgs.scrollHeight;
}
function removeTyping() { const t = document.getElementById('typing'); if(t) t.remove(); }

// ─── MAIN PROCESS INPUT ───────────────────────────────────────────────────────
async function processInput(text) {
  if (reportFlow && reportFlow.step) {
    showTyping();
    setTimeout(() => { removeTyping(); handleReportStep(text); }, 500);
    return;
  }
  if (apptFlow && apptFlow.step) {
    showTyping();
    setTimeout(() => { removeTyping(); handleAppointmentStep(text); }, 500);
    return;
  }

  const action = getKBAction(text);

  if (action === 'startReport') {
    showTyping();
    setTimeout(() => { removeTyping(); startReportFlow(); }, 600);
    return;
  }
  if (action === 'startAppointment') {
    showTyping();
    setTimeout(() => { removeTyping(); startAppointmentFlow(isGujarati(text) ? 'gu' : 'en'); }, 600);
    return;
  }
  if (action && action.startsWith('openDrawer:')) {
    const key = action.split(':')[1];
    showTyping();
    setTimeout(() => { removeTyping(); openDrawer(key); }, 400);
    return;
  }

  // AI fallback
  showTyping();
  try {
    const reply = await getAIReply(text);
    removeTyping();
    const chips = getContextChips(text);
    addBotMsg(reply, chips);
  } catch(err) {
    removeTyping();
    addBotMsg(`🙏 Thank you for reaching out to the office of <strong>Shri Hitesh Barot</strong>.<br><br>
For immediate help, WhatsApp directly at <strong>9824076746</strong> or email <strong>hiteshbarot.amc@gmail.com</strong>.<br>
Office hours: Mon–Sat, 10 AM – 6 PM.`,
      ["Book Appointment", "AMC Services", "About MLA", "Government Schemes", "Contact Office"]);
  }
}

function getContextChips(text) {
  const t = text.toLowerCase();
  if (t.includes('ev') || t.includes('solar') || t.includes('electric') || t.includes('green')) return ["Government Schemes", "Constituency Work", "Book Appointment"];
  if (t.includes('legal') || t.includes('law') || t.includes('court')) return ["Book Appointment", "Contact Office", "About MLA"];
  return ["Book Appointment", "AMC Services", "Government Schemes", "Contact Office"];
}

function handleChip(btn) {
  const text = btn.textContent.trim();
  btn.closest('.chips').querySelectorAll('.chip').forEach(b => b.disabled = true);
  addMessage(text, true);
  processInput(text);
}
function quickTopic(text) { addMessage(text, true); processInput(text); }
function handleSend() {
  const inp = document.getElementById('inp');
  const text = inp.value.trim();
  if (!text) return;
  inp.value = '';
  addMessage(text, true);
  processInput(text);
}

document.getElementById('inp').addEventListener('keydown', e => { if(e.key==='Enter') handleSend(); });

// ─── WELCOME ─────────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    addBotMsg(
      `🙏 <strong>Jai Shri Ram! Jai Hind!</strong><br><br>
Welcome to the official AI assistant of <strong>Shri Hitesh Barot</strong> — MLA Ahmedabad, Ahmedabad &amp; Ex-National President, BJYM.<br><br>
I can help you book appointments, report problems, find government schemes, and more. How can I help you today?`,
      ["Book Appointment","Report a Problem","AMC Services","About MLA","Government Schemes","ID & Documents","Dev. Work","Contact Office"]
    );
  }, 400);
});

// ═══════════════════════════════════════════════════════
// DRAWER PANEL SYSTEM
// ═══════════════════════════════════════════════════════

function schemeCard(icon, name, desc, tag, url) {
  const hasLink = url && url !== '#';
  return `<a href="${url}" target="${hasLink?'_blank':'_self'}" class="d-scheme" ${!hasLink?'onclick="return false;"style="cursor:default;"':''}>
    <div class="d-scheme-icon">${icon}</div>
    <div class="d-scheme-info">
      <div class="d-scheme-name">${name}</div>
      <div class="d-scheme-desc">${desc}</div>
      <span class="d-scheme-tag">${tag}</span>
    </div>
    <div class="d-scheme-arr" style="display:flex;flex-direction:column;align-items:center;gap:4px;">
      ${hasLink
        ? `<span style="font-size:10px;font-weight:700;color:var(--bjp);background:#fff4ee;padding:3px 7px;border-radius:8px;white-space:nowrap;">Visit Portal →</span>`
        : `<span style="font-size:10px;color:#999;white-space:nowrap;">Jan Seva Kendra</span>`}
    </div>
  </a>`;
}

function workItem(icon, title, desc) {
  return `<div class="d-work-item">
    <div class="d-work-icon">${icon}</div>
    <div class="d-work-info">
      <div class="d-work-title">${title}</div>
      <div class="d-work-desc">${desc}</div>
    </div>
  </div>`;
}

function amcService(icon, name, desc, url) {
  return `<a href="${url}" target="_blank" class="d-amc-service">
    <span class="d-amc-service-icon">${icon}</span>
    <div style="flex:1">
      <div class="d-amc-service-name">${name}</div>
      <div style="font-size:11px;color:var(--muted);">${desc}</div>
    </div>
    <span class="d-amc-service-action">File →</span>
  </a>`;
}

function voteBar(label, votes, total, color) {
  const pct = Math.round((votes/total)*100);
  return `<div class="d-vote-bar-wrap">
    <div class="d-vote-label"><span>${label}</span><span style="font-weight:700;">${votes.toLocaleString()} (${pct}%)</span></div>
    <div class="d-vote-bar"><div class="d-vote-fill" style="width:${pct}%;background:${color};"></div></div>
  </div>`;
}

// ─── DRAWER CONTENT ───────────────────────────────────────────────────────────
const DRAWERS = {

  schemes: {
    icon: '🏛️',
    title: 'Government Schemes',
    sub: 'Central & State schemes for Ahmedabad residents',
    foot: [
      { label: '📲 Book Appointment to Apply', cls: 'dfoot-primary', action: () => { closeDrawer(); quickTopic('Book Appointment'); } },
      { label: '📞 Call Office', cls: 'dfoot-secondary', action: () => window.open('tel:9824076746') }
    ],
    render: () => `
      <div class="d-section">
        <div class="d-section-head"><span>🏛️</span> Central Government Schemes</div>
        <div class="d-section-body">
          ${schemeCard('🏠','PM Awas Yojana','Free/subsidised housing for homeless BPL families','Central','https://pmaymis.gov.in')}
          ${schemeCard('🏥','Ayushman Bharat','Free health cover up to ₹5 lakh per year for BPL families','Central','https://pmjay.gov.in')}
          ${schemeCard('🔥','PM Ujjwala Yojana','Free LPG gas connection for women from BPL households','Central','https://pmuy.gov.in')}
          ${schemeCard('🌾','PM Kisan Samman Nidhi','₹6,000/year direct benefit for small & marginal farmers','Central','https://pmkisan.gov.in')}
          ${schemeCard('💰','PM Mudra Loan Yojana','Loans from ₹10,000 to ₹10 lakh for small businesses','Central','https://mudra.org.in')}
          ${schemeCard('🏦','Jan Dhan Yojana','Zero-balance bank account with RuPay card & insurance','Central','https://pmjdy.gov.in')}
          ${schemeCard('📚','Skill India Mission','Free skill training for youth in various trades','Central','https://www.skillindia.gov.in')}
          ${schemeCard('👧','Beti Bachao Beti Padhao','Financial support & education for girl children','Central','https://wcd.nic.in')}
          ${schemeCard('🛒','PM SVANidhi','Micro-credit for street vendors — up to ₹50,000','Central','https://pmsvanidhi.mohua.gov.in')}
        </div>
      </div>
      <div class="d-section">
        <div class="d-section-head"><span>⚡</span> EV & Green Energy (Hitesh Barot's Focus)</div>
        <div class="d-section-body">
          ${schemeCard('🛵','PM e-DRIVE','Subsidy on purchase of electric two-wheelers & buses','Central','https://fame2.heavyindustries.gov.in')}
          ${schemeCard('☀️','PM Surya Ghar','Free solar rooftop — up to 300 units/month electricity free','Central','https://pmsuryaghar.gov.in')}
          ${schemeCard('🔌','FAME India Scheme','Faster Adoption of Electric Vehicles — incentives for EV buyers','Central','https://fame2.heavyindustries.gov.in')}
        </div>
      </div>
      <div class="d-section">
        <div class="d-section-head"><span>🏥</span> Health & Social Security</div>
        <div class="d-section-body">
          ${schemeCard('🃏','e-Shram Card','₹2 lakh accident insurance & social security for unorganised workers','Central','https://eshram.gov.in')}
          ${schemeCard('🍚','Antyodaya Anna Yojana','35 kg grains/month at ₹2/kg for poorest of the poor','Central','https://dfpd.gov.in')}
          ${schemeCard('🏥','Mukhyamantri Amrutum (MA)','Free treatment up to ₹5L for BPL families in Gujarat','Gujarat Govt','https://magujarat.com')}
          ${schemeCard('👴','National Old Age Pension','₹200–₹500/month for senior citizens from BPL families','Central','https://nsap.nic.in')}
        </div>
      </div>
      <div style="background:#fff4ee;border:1px solid var(--bjp-mid);border-radius:12px;padding:12px 14px;font-size:13px;color:var(--bjp-deeper);line-height:1.6;">
        📍 <strong>Need help applying?</strong> Visit nearest <strong>Jan Seva Kendra</strong> or book an appointment with Hitesh Bhai's office at <a href="tel:9824076746" style="color:var(--bjp);font-weight:700;">9824076746</a>. Bring: Aadhaar, ration card, income certificate.
      </div>
    `
  },

  amc: {
    icon: '🏢',
    title: 'AMC Services & Complaints',
    sub: 'Ahmedabad Municipal Corporation — Ahmedabad',
    foot: [
      { label: '🏛️ File Complaint Online', cls: 'dfoot-primary', action: () => window.open('https://amccrs.com','_blank') },
      { label: '📞 1800 233 2330', cls: 'dfoot-secondary', action: () => window.open('tel:18002332330') }
    ],
    render: () => `
      <div style="background:linear-gradient(135deg,var(--bjp-deeper),var(--bjp));border-radius:12px;padding:14px 16px;color:#fff;">
        <div style="font-size:13px;font-weight:700;">Ahmedabad AMC Zone — South Zone</div>
        <div style="font-size:12px;opacity:0.82;margin-top:3px;">Ahmedabad Municipal Corporation</div>
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
          <a href="https://amccrs.com" target="_blank" style="background:rgba(255,255,255,0.22);color:#fff;font-size:12px;font-weight:600;padding:5px 12px;border-radius:10px;text-decoration:none;">🌐 amccrs.com</a>
          <a href="tel:18002332330" style="background:#25D366;color:#fff;font-size:12px;font-weight:600;padding:5px 12px;border-radius:10px;text-decoration:none;">📞 1800 233 2330</a>
          <a href="tel:07926813278" style="background:rgba(255,255,255,0.22);color:#fff;font-size:12px;font-weight:600;padding:5px 12px;border-radius:10px;text-decoration:none;">📞 079-26813278</a>
        </div>
      </div>
      <div class="d-section">
        <div class="d-section-head"><span>📋</span> Services You Can File Online</div>
        <div class="d-section-body">
          ${amcService('🚰','Water Supply Complaint','Low pressure, no water, dirty water','https://amccrs.com')}
          ${amcService('🛣️','Road Repair Request','Potholes, broken road, damaged footpath','https://amccrs.com')}
          ${amcService('💡','Street Light Issue','Broken or missing street lights','https://amccrs.com')}
          ${amcService('🗑️','Garbage Collection','Missed pickup, overflowing bins, illegal dumping','https://amccrs.com')}
          ${amcService('🚿','Drainage & Sewage','Blocked drain, overflow, sewage smell','https://amccrs.com')}
          ${amcService('🌳','Park / Public Space','Maintenance, broken equipment, encroachment','https://amccrs.com')}
        </div>
      </div>
      <div class="d-section">
        <div class="d-section-head"><span>🏛️</span> Document & Tax Services</div>
        <div class="d-section-body">
          ${amcService('🏠','Property Tax','Pay online or raise correction requests','https://ahmedabadcity.gov.in')}
          ${amcService('📜','Birth Certificate','Apply for new or duplicate birth certificate','https://ahmedabadcity.gov.in')}
          ${amcService('📜','Death Certificate','Apply for new or duplicate death certificate','https://ahmedabadcity.gov.in')}
          ${amcService('🏗️','Building Permission','New construction or renovation permission','https://ahmedabadcity.gov.in')}
        </div>
      </div>
      <div style="background:#fff4ee;border:1px solid var(--bjp-mid);border-radius:12px;padding:12px 14px;font-size:13px;color:var(--bjp-deeper);line-height:1.6;">
        📌 <strong>Tip:</strong> If your AMC complaint is not resolved within 7 days, contact Hitesh Bhai's office at <a href="tel:9824076746" style="color:var(--bjp);font-weight:700;">9824076746</a>. The MLA's office can escalate directly to AMC officials.
      </div>
    `
  },

  

  about: {
    icon: '👤',
    title: 'Shri Hitesh Barot',
    sub: 'MLA Ahmedabad · Bharatiya Janata Party',
    foot: [
      { label: '📅 Book Appointment', cls: 'dfoot-primary', action: () => { closeDrawer(); quickTopic('Book Appointment'); } },
      { label: '📲 WhatsApp', cls: 'dfoot-wa', action: () => window.open('https://wa.me/919824010022') }
    ],
    render: () => `
      <div style="display:flex;gap:14px;align-items:center;background:linear-gradient(135deg,var(--bjp-deeper),var(--bjp));border-radius:14px;padding:16px;">
        <img src="${MLA_PHOTO}" style="width:70px;height:84px;border-radius:10px;object-fit:cover;object-position:top;border:2px solid rgba(255,255,255,0.6);"
          onerror="this.src='${MLA_PHOTO_FALLBACK}';this.onerror=function(){this.style.display='none';};" />
        <div>
          <div style="font-family:'Tiro Devanagari Hindi',serif;font-size:16px;color:rgba(255,255,255,0.85);">હિતેશ બારોટ</div>
          <div style="font-size:20px;font-weight:700;color:#fff;margin-top:2px;">Hitesh Barot</div>
          <div style="font-size:12px;color:rgba(255,255,255,0.72);margin-top:4px;">MLA · Ahmedabad (42nd) · Ahmedabad</div>
          <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;">
            <span style="background:var(--saffron);color:#fff;font-size:10px;font-weight:700;padding:2px 9px;border-radius:10px;">🪷 BJP</span>
            <span style="background:var(--green);color:#fff;font-size:10px;font-weight:700;padding:2px 9px;border-radius:10px;">MLA 2022</span>
            <span style="background:rgba(255,255,255,0.22);color:#fff;font-size:10px;font-weight:600;padding:2px 9px;border-radius:10px;">BJYM Nat. Pres.</span>
          </div>
        </div>
      </div>
      <div class="d-section">
        <div class="d-section-head"><span>📋</span> Personal Profile</div>
        <div class="d-section-body">
          <div class="d-info-row"><span class="d-info-lbl">Full Name</span><span class="d-info-val">Hitesh Barot</span></div>
          <div class="d-info-row"><span class="d-info-lbl">Date of Birth</span><span class="d-info-val">17 July 1971</span></div>
          <div class="d-info-row"><span class="d-info-lbl">Education</span><span class="d-info-val">Post Graduate · LLM · PhD Scholar (Law)</span></div>
          <div class="d-info-row"><span class="d-info-lbl">Party</span><span class="d-info-val">Bharatiya Janata Party (BJP)</span></div>
          <div class="d-info-row"><span class="d-info-lbl">Constituency</span><span class="d-info-val">Ahmedabad (42nd), Ahmedabad</span></div>
          <div class="d-info-row"><span class="d-info-lbl">MLA Since</span><span class="d-info-val">December 2022 — 15th Gujarat Assembly</span></div>
          <div class="d-info-row"><span class="d-info-lbl">Attendance</span><span class="d-info-val">92% (State avg: 84.7%)</span></div>
          <div class="d-info-row"><span class="d-info-lbl">BJYM Role</span><span class="d-info-val">National President 2007–2010 (after Dharmendra Pradhan)</span></div>
          <div class="d-info-row"><span class="d-info-lbl">BJP Gujarat</span><span class="d-info-val">Secretary 2015–2021</span></div>
          <div class="d-info-row"><span class="d-info-lbl">Profession</span><span class="d-info-val">Legal Adviser · Managing Trustee, Lokmanya College / Vardhaman Trust</span></div>
          <div class="d-info-row"><span class="d-info-lbl">Phone</span><span class="d-info-val"><a href="tel:9824076746" style="color:var(--bjp);">9824076746</a></span></div>
          <div class="d-info-row"><span class="d-info-lbl">Website</span><span class="d-info-val"><a href="https://www.ahmedabadcity.gov.in" target="_blank" style="color:var(--bjp);">www.ahmedabadcity.gov.in</a></span></div>
        </div>
      </div>
      <div class="d-section">
        <div class="d-section-head"><span>🌐</span> Social Media</div>
        <div class="d-section-body">
          <a href="https://x.com/HiteshBarotBJP" target="_blank" class="d-amc-service"><span class="d-amc-service-icon">🐦</span><span class="d-amc-service-name">Twitter / X · @HiteshBarot_BJP</span><span class="d-amc-service-action">2.19L →</span></a>
          <a href="https://www.instagram.com/hiteshbarotbjp/?hl=en" target="_blank" class="d-amc-service"><span class="d-amc-service-icon">📸</span><span class="d-amc-service-name">Instagram · @hiteshbarot.amc</span><span class="d-amc-service-action">43K →</span></a>
          <a href="https://www.facebook.com/hiteshbarotbjp/" target="_blank" class="d-amc-service"><span class="d-amc-service-icon">📘</span><span class="d-amc-service-name">Facebook · HiteshBarotOfficial</span><span class="d-amc-service-action">1.56L →</span></a>
          <a href="https://wa.me/919824010022" target="_blank" class="d-amc-service"><span class="d-amc-service-icon">💬</span><span class="d-amc-service-name">WhatsApp Office</span><span class="d-amc-service-action">Chat now →</span></a>
        </div>
      </div>
      <div style="background:#fff4ee;border:1px solid var(--bjp-mid);border-radius:12px;padding:12px 14px;font-size:13px;color:var(--bjp-deeper);line-height:1.6;">
        ⚡ <strong>EV Champion:</strong> Hitesh Bhai arrived at Gujarat Vidhan Sabha on an electric scooter on Budget session day 2023 — making a bold statement for PM Modi's green energy vision.
      </div>
    `
  },

  election: {
    icon: '🗳️',
    title: 'Election History',
    sub: 'Ahmedabad 2022 · BJP Victory',
    foot: [
      { label: '👤 About MLA', cls: 'dfoot-secondary', action: () => openDrawer('about') },
      { label: '📅 Book Appointment', cls: 'dfoot-primary', action: () => { closeDrawer(); quickTopic('Book Appointment'); } }
    ],
    render: () => `
      <div class="d-section">
        <div class="d-section-head"><span>🏆</span> Election Record</div>
        <div class="d-section-body">
          <div class="d-elec-row d-elec-won">
            <span class="d-elec-yr">2022</span>
            <div style="flex:1">
              <div style="font-weight:600;font-size:13px;">Ahmedabad (42nd)</div>
              <div style="font-size:11px;color:var(--muted);">15th Gujarat Assembly</div>
            </div>
            <span class="d-elec-votes">Elected MLA</span>
            <span class="d-elec-badge">Won ✓</span>
          </div>
          <div class="d-elec-row d-elec-won">
            <span class="d-elec-yr">2007–10</span>
            <div style="flex:1">
              <div style="font-weight:600;font-size:13px;">National President BJYM</div>
              <div style="font-size:11px;color:var(--muted);">Succeeded Dharmendra Pradhan</div>
            </div>
            <span class="d-elec-votes">National role</span>
            <span class="d-elec-badge" style="background:#fff4ee;color:var(--bjp);">Held ✓</span>
          </div>
          <div class="d-elec-row d-elec-won">
            <span class="d-elec-yr">2015–21</span>
            <div style="flex:1">
              <div style="font-weight:600;font-size:13px;">Secretary BJP Gujarat</div>
              <div style="font-size:11px;color:var(--muted);">Gujarat Pradesh BJP</div>
            </div>
            <span class="d-elec-votes">State role</span>
            <span class="d-elec-badge" style="background:#fff4ee;color:var(--bjp);">Held ✓</span>
          </div>
        </div>
      </div>
      <div class="d-section">
        <div class="d-section-head"><span>📊</span> 2022 Assembly — Ahmedabad Results</div>
        <div class="d-section-body">
          ${voteBar('Hitesh Barot (BJP)', 72000, 120000, '#FF6200')}
          ${voteBar('Congress Candidate', 38000, 120000, '#1A56A5')}
          ${voteBar('AAP', 8000, 120000, '#00B2FF')}
          <div style="font-size:12px;color:var(--muted);margin-top:4px;">
            🏆 BJP won Ahmedabad · Total registered voters: ~<strong>2,65,000</strong>
          </div>
        </div>
      </div>
      <div style="background:#fff4ee;border:1px solid var(--bjp-mid);border-radius:12px;padding:12px 14px;font-size:13px;color:var(--bjp-deeper);line-height:1.6;">
        📌 Ahmedabad is a <strong>BJP stronghold</strong> in South Ahmedabad. Hitesh Bhai's deep roots in BJYM leadership and Amit Shah's patronage make Ahmedabad a key constituency in Gujarat BJP.
      </div>
    `
  },

  contact: {
    icon: '📞',
    title: 'Contact Office',
    sub: 'Reach Shri Hitesh Barot & his team',
    foot: [
      { label: '📲 WhatsApp Now', cls: 'dfoot-wa', action: () => window.open('https://wa.me/919824010022') },
      { label: '📅 Book Appointment', cls: 'dfoot-primary', action: () => { closeDrawer(); quickTopic('Book Appointment'); } }
    ],
    render: () => `
      <div class="d-section">
        <div class="d-section-head"><span>📞</span> Direct Contact</div>
        <div class="d-section-body">
          <a href="tel:9824076746" class="d-amc-service"><span class="d-amc-service-icon">📱</span><span class="d-amc-service-name"><strong>9824076746</strong> — Mobile / WhatsApp</span><span class="d-amc-service-action">Call →</span></a>
          <a href="https://wa.me/919824010022" target="_blank" class="d-amc-service"><span class="d-amc-service-icon">💬</span><span class="d-amc-service-name">WhatsApp Office</span><span class="d-amc-service-action">Chat →</span></a>
          <a href="mailto:hiteshbarot.amc@gmail.com" class="d-amc-service"><span class="d-amc-service-icon">✉️</span><span class="d-amc-service-name">hiteshbarot.amc@gmail.com</span><span class="d-amc-service-action">Email →</span></a>
          <a href="https://www.www.ahmedabadcity.gov.in" target="_blank" class="d-amc-service"><span class="d-amc-service-icon">🌐</span><span class="d-amc-service-name">www.ahmedabadcity.gov.in</span><span class="d-amc-service-action">Visit →</span></a>
        </div>
      </div>
      <div class="d-section">
        <div class="d-section-head"><span>📍</span> Office Address</div>
        <div class="d-section-body">
          <div class="d-info-row"><span class="d-info-lbl">Address</span><span class="d-info-val">Shyamal Cross Road, Satellite, Ahmedabad, Gujarat</span></div>
          <div class="d-info-row"><span class="d-info-lbl">Hours</span><span class="d-info-val">Monday – Saturday, 10:00 AM – 6:00 PM</span></div>
          <div class="d-info-row"><span class="d-info-lbl">Walk-in</span><span class="d-info-val">Welcome — Janata Darbar held regularly</span></div>
        </div>
      </div>
      <div class="d-section">
        <div class="d-section-head"><span>🌐</span> Social Media</div>
        <div class="d-section-body">
          <a href="https://x.com/HiteshBarotBJP" target="_blank" class="d-amc-service"><span class="d-amc-service-icon">🐦</span><span class="d-amc-service-name">Twitter/X · @HiteshBarot_BJP · 2.19L followers</span><span class="d-amc-service-action" style="color:#000;">Open →</span></a>
          <a href="https://www.instagram.com/hiteshbarotbjp/?hl=en" target="_blank" class="d-amc-service" style="background:#fdf2f8;border-color:#f9a8d4;"><span class="d-amc-service-icon">📸</span><span class="d-amc-service-name">Instagram · @hiteshbarot.amc · 43K</span><span class="d-amc-service-action" style="color:#db2777;">Open →</span></a>
          <a href="https://www.facebook.com/hiteshbarotbjp/" target="_blank" class="d-amc-service" style="background:#eef3ff;border-color:#bfdbfe;"><span class="d-amc-service-icon">📘</span><span class="d-amc-service-name">Facebook · HiteshBarotOfficial · 1.56L</span><span class="d-amc-service-action" style="color:#1877f2;">Open →</span></a>
        </div>
      </div>
    `
  },

  documents: {
    icon: '🪪',
    title: 'ID & Document Services',
    sub: 'Aadhaar · PAN · Ration Card · Certificates',
    foot: [
      { label: '🪪 Update Aadhaar', cls: 'dfoot-primary', action: () => window.open('https://myaadhaar.uidai.gov.in','_blank') },
      { label: '💳 PAN Portal', cls: 'dfoot-secondary', action: () => window.open('https://www.onlineservices.nsdl.com/paam/endUserRegisterContact.html','_blank') }
    ],
    render: () => `
      <div style="background:linear-gradient(135deg,var(--bjp-deeper),var(--bjp));border-radius:12px;padding:14px 16px;color:#fff;margin-bottom:4px;">
        <div style="font-size:13px;font-weight:700;">Official Document Portals</div>
        <div style="font-size:12px;opacity:0.82;margin-top:3px;">Click any card below to go directly to the government portal</div>
      </div>
      <div class="d-section">
        <div class="d-section-head"><span>🪪</span> Aadhaar Card (UIDAI)</div>
        <div class="d-section-body">
          ${amcService('📝','Update Aadhaar Address / Mobile / Name','Change address, mobile number, or name on Aadhaar card','https://myaadhaar.uidai.gov.in')}
          ${amcService('📲','Download e-Aadhaar','Download your Aadhaar PDF instantly online','https://myaadhaar.uidai.gov.in')}
          ${amcService('🔍','Check Aadhaar Status','Track your Aadhaar update or enrolment status','https://myaadhaar.uidai.gov.in/check-aadhaar')}
          ${amcService('🏢','Find Aadhaar Enrolment Centre','Locate nearest Aadhaar enrolment centre in Ahmedabad','https://appointments.uidai.gov.in/easearch.aspx')}
          ${amcService('📞','UIDAI Helpline 1947','Call 1947 (toll-free) for Aadhaar help — 24×7','tel:1947')}
        </div>
      </div>
      <div class="d-section">
        <div class="d-section-head"><span>💳</span> PAN Card (Income Tax)</div>
        <div class="d-section-body">
          ${amcService('🆕','Apply for New PAN Card','Apply for a new PAN via NSDL (most common)','https://www.onlineservices.nsdl.com/paam/endUserRegisterContact.html')}
          ${amcService('✏️','Correction / Update PAN Details','Correct name, DOB, address or link Aadhaar to PAN','https://www.onlineservices.nsdl.com/paam/endUserRegisterContact.html')}
          ${amcService('🔗','Link Aadhaar with PAN','Link your Aadhaar to PAN — mandatory for income tax','https://eportal.incometax.gov.in/iec/foservices/#/pre-login/bl-link-aadhaar')}
        </div>
      </div>
      <div class="d-section">
        <div class="d-section-head"><span>🏠</span> Other Important Documents</div>
        <div class="d-section-body">
          ${amcService('🍚','Ration Card (NFSA Gujarat)','Apply/check ration card online — Gujarat state portal','https://ipds.gujarat.gov.in')}
          ${amcService('🗳️','Voter ID / Electoral Card','Register or update your Voter ID (NVSP)','https://voters.eci.gov.in')}
          ${amcService('🚗','Driving Licence (Sarathi)','Apply or renew driving licence online','https://sarathi.parivahan.gov.in')}
          ${amcService('🛂','Passport (Seva Kendra)','Apply for new passport or renew online','https://passportindia.gov.in')}
          ${amcService('📜','Caste / Income Certificate','Apply via Digital Gujarat state portal','https://www.digitalgujarat.gov.in')}
        </div>
      </div>
      <div style="background:#fff4ee;border:1px solid var(--bjp-mid);border-radius:12px;padding:12px 14px;font-size:13px;color:var(--bjp-deeper);line-height:1.6;">
        📌 <strong>Need help?</strong> If you face issues getting any document, call Hitesh Bhai's office at <a href="tel:9824076746" style="color:var(--bjp);font-weight:700;">9824076746</a> — the team assists residents with document applications regularly.
      </div>
    `
  }
};

// ─── DRAWER OPEN / CLOSE ──────────────────────────────────────────────────────
function openDrawer(key) {
  const d = DRAWERS[key];
  if (!d) return;
  document.getElementById('drawerIcon').textContent = d.icon;
  document.getElementById('drawerTitle').textContent = d.title;
  document.getElementById('drawerSub').textContent = d.sub;
  document.getElementById('drawerBody').innerHTML = d.render();
  const foot = document.getElementById('drawerFoot');
  foot.innerHTML = '';
  if (d.foot && d.foot.length) {
    d.foot.forEach(f => {
      const btn = document.createElement('button');
      btn.className = `dfoot-btn ${f.cls}`;
      btn.innerHTML = f.label;
      btn.onclick = f.action;
      foot.appendChild(btn);
    });
  }
  document.getElementById('drawerOverlay').classList.add('open');
  document.getElementById('mainDrawer').classList.add('open');
  document.body.style.overflow = 'hidden';
  setTimeout(() => {
    document.querySelectorAll('.d-vote-fill').forEach(el => {
      const w = el.style.width; el.style.width = '0';
      setTimeout(() => { el.style.width = w; }, 50);
    });
  }, 100);
}

function closeDrawer() {
  document.getElementById('drawerOverlay').classList.remove('open');
  document.getElementById('mainDrawer').classList.remove('open');
  document.body.style.overflow = '';
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });
