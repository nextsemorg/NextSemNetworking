import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const ALLOWED_EMAIL = "manojkmr2403@gmail.com";
const STORAGE_KEY = "nextsem_networking_option_b_v2";
const THEME_KEY = "nextsem_networking_theme";

const firebaseConfig = {
  apiKey: "AIzaSyAomqO7clYp7gvv0i1xuXo6OUC7WIjUWdY",
  authDomain: "networking-nextsem.firebaseapp.com",
  projectId: "networking-nextsem",
  storageBucket: "networking-nextsem.firebasestorage.app",
  messagingSenderId: "974936420939",
  appId: "1:974936420939:web:eaf0154d3ba97914da93ce",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

const GUIDED_STEPS = [
  {
    id: 1,
    title: "Step 1: Verify Python & Git in Terminal",
    time: "10 mins",
    why: "Confirm your machine has Python 3 and Git ready before writing any code.",
    commands: "python --version\ngit --version",
    verifyText: "python --version",
    expected: "You should see Python 3.x.x and git version 2.x.x printed without errors.",
    task: "Type both commands in PowerShell or Linux Mint Terminal and read the versions.",
  },
  {
    id: 2,
    title: "Step 2: Create Your Own Git Practice Folder",
    time: "10 mins",
    why: "Build the daily habit of tracking your own code with Git instead of relying on an agent.",
    commands: "mkdir my-net-practice\ncd my-net-practice\ngit init\ngit status",
    verifyText: "git init",
    expected: "Initialized empty Git repository, followed by 'On branch main/master'.",
    task: "Create this folder anywhere on your PC and initialize a fresh Git repository.",
  },
  {
    id: 3,
    title: "Step 3: Run Real Network Diagnostics",
    time: "15 mins",
    why: "Every Cloud/Network Support interview tests how you check IPs, DNS, ports, and HTTP.",
    commands: "ping -n 3 8.8.8.8\nnslookup nextsem.online\ncurl -I https://nextsem.online",
    verifyText: "nslookup nextsem.online",
    expected: "Ping replies from 8.8.8.8, IP address from nslookup, and HTTP/2 200 from curl.",
    task: "Run these 3 commands (on Linux use 'ping -c 3 8.8.8.8'). Note the resolved IP.",
  },
  {
    id: 4,
    title: "Step 4: Run & Modify Lab 01 (TCP Port Scanner)",
    time: "15 mins",
    why: "Understand how Python's socket.connect_ex() tests whether a TCP port is open.",
    commands: "cd C:\\Users\\Manoj\\nextsemorg\\NextSemNetworking\\network-lab\npython 01_port_scanner.py",
    verifyText: "python 01_port_scanner.py",
    expected: "Shows OPEN/CLOSED for ports 22, 80, 443, 3389, 8080. Edit PORTS to add 8090 and re-run!",
    task: "Open 01_port_scanner.py, add 8090 to PORTS by hand while this portal runs on 8090, and verify it prints OPEN.",
  },
  {
    id: 5,
    title: "Step 5: Run Lab 02 & Lab 03 (Ping Monitor + SSL Expiry)",
    time: "15 mins",
    why: "Learn subprocess + ssl.create_default_context() used in real uptime & cert monitors.",
    commands: "python 02_ping_monitor.py\npython 03_dns_ssl_checker.py",
    verifyText: "python 03_dns_ssl_checker.py",
    expected: "Prints UP/DOWN status for hosts and exact SSL certificate expiry days for nextsem.online & github.com.",
    task: "Add one more domain (e.g. 'python.org') inside 03_dns_ssl_checker.py yourself and re-run.",
  },
  {
    id: 6,
    title: "Step 6: Run Lab 04 (Raw TCP Echo Server & Client)",
    time: "15 mins",
    why: "Observe bind(), listen(), accept() in Terminal 1 and connect(), sendall(), recv() in Terminal 2.",
    commands: "python 04_tcp_echo_server.py",
    verifyText: "python 04_tcp_echo_server.py",
    expected: "Terminal 1 listens on 127.0.0.1:9090; Terminal 2 (04_tcp_echo_client.py) receives uppercase ECHO reply.",
    task: "Open 2 terminals: run 04_tcp_echo_server.py in Terminal 1, and 04_tcp_echo_client.py in Terminal 2.",
  },
  {
    id: 7,
    title: "Step 7: Write Your Own 10-Line Script & Commit",
    time: "15 mins",
    why: "Proves you can write a small networking script from memory and save it with Git.",
    commands: "git add .\ngit commit -m \"day 1 network socket practice\"\ngit log --oneline",
    verifyText: "git commit",
    expected: "Your new Python file is committed cleanly in Git history.",
    task: "In my-net-practice/, write a 10-line script using socket.gethostbyname() from memory and commit it.",
  },
];

const ROADMAP = [
  {
    week: "Weeks 1–2: Linux CLI & Git Fundamentals (By Hand)",
    focus: "Navigate Linux Mint / Ubuntu & commit daily without AI writing commands.",
    tasks: [
      { id: "w1-1", text: "Practice ls, cd, pwd, mkdir, cp, mv, rm, chmod, grep, tail -f in Linux Mint" },
      { id: "w1-2", text: "Check running processes & services using ps, htop, systemctl status, journalctl" },
      { id: "w1-3", text: "Create GitHub repo network-python-lab and clone locally" },
      { id: "w1-4", text: "Run git status, git add, git commit, git push by hand every day" },
      { id: "w1-5", text: "Write a simple Bash script to check disk space & uptime" },
    ],
  },
  {
    week: "Weeks 3–4: Networking Troubleshooting (Linux & Windows)",
    focus: "Refresh CDAC TCP/IP concepts using real diagnostic CLI tools.",
    tasks: [
      { id: "w3-1", text: "Inspect interfaces & routing tables with ip a / ip route (and ipconfig / route print)" },
      { id: "w3-2", text: "Trace packet paths and latency with ping, traceroute / tracert, and mtr" },
      { id: "w3-3", text: "Audit listening ports & PIDs with ss -tulnp (Linux) and netstat -ano (Windows)" },
      { id: "w3-4", text: "Query DNS A, AAAA, CNAME, MX, TXT records using dig / nslookup" },
      { id: "w3-5", text: "Inspect HTTP headers & TLS handshakes with curl -v and Wireshark/tcpdump" },
    ],
  },
  {
    week: "Weeks 5–6: Hand-Written Python & Socket Programming",
    focus: "Type all 4 scripts in network-lab/ yourself and debug errors manually.",
    tasks: [
      { id: "w5-1", text: "Master Python basics: loops, functions, dicts, try/except, file I/O" },
      { id: "w5-2", text: "Lab 01: Complete and run 01_port_scanner.py using socket.connect_ex()" },
      { id: "w5-3", text: "Lab 02: Complete and run 02_ping_monitor.py with timestamped logging" },
      { id: "w5-4", text: "Lab 03: Complete and run 03_dns_ssl_checker.py for DNS + TLS expiry" },
      { id: "w5-5", text: "Lab 04: Run 04_tcp_echo_server.py + 04_tcp_echo_client.py across 2 terminals" },
    ],
  },
  {
    week: "Weeks 7–8: Cloud VPC Basics & Job Applications",
    focus: "Deploy a Linux VM, configure firewall/Nginx, and apply to Support/NetDevOps roles.",
    tasks: [
      { id: "w7-1", text: "Understand Cloud VPC, Public vs Private Subnets, Route Tables, IGW, Security Groups" },
      { id: "w7-2", text: "Connect to a cloud Linux VM via SSH key (ssh -i key.pem user@ip)" },
      { id: "w7-3", text: "Configure Nginx reverse proxy + UFW firewall rules (allow 22, 80, 443)" },
      { id: "w7-4", text: "Polish 1-page resume: CDAC + B.Tech + IGNOU MCA + GitHub network-python-lab" },
      { id: "w7-5", text: "Apply to Cloud Support, Linux/Network Support, NOC & Technical Support roles" },
    ],
  },
];

const CLI_DRILLS = [
  {
    title: "Check Open Listening Ports (Linux)",
    command: "ss -tulnp",
    explain: "Shows TCP (-t), UDP (-u), listening (-l), numeric ports (-n), and owning process (-p).",
  },
  {
    title: "Inspect DNS A & MX Records",
    command: "dig nextsem.online A +short",
    explain: "Queries the DNS resolver for IPv4 A records.",
  },
  {
    title: "Trace HTTP Status, Headers & TLS",
    command: "curl -Iv https://nextsem.online",
    explain: "Prints TLS certificate details, HTTP response headers, and status code.",
  },
  {
    title: "Daily Git Commit & Push",
    command: "git status && git add . && git commit -m \"day practice\" && git push",
    explain: "Checks modified files, stages them, records a commit, and pushes to GitHub.",
  },
];

const PYTHON_LABS = [
  {
    title: "Lab 01 — TCP Port Scanner (network-lab/01_port_scanner.py)",
    goal: "Check whether ports 22, 80, 443, 3389, 8080 are open on a target host.",
    code: "python network-lab/01_port_scanner.py",
  },
  {
    title: "Lab 02 — Ping & Latency Monitor (network-lab/02_ping_monitor.py)",
    goal: "Check reachability of 8.8.8.8, 1.1.1.1, github.com cross-platform.",
    code: "python network-lab/02_ping_monitor.py",
  },
  {
    title: "Lab 03 — DNS & SSL Expiry Checker (network-lab/03_dns_ssl_checker.py)",
    goal: "Resolve IPv4 address and inspect remaining TLS certificate days.",
    code: "python network-lab/03_dns_ssl_checker.py",
  },
  {
    title: "Lab 04 — Raw TCP Echo Server & Client (network-lab/04_tcp_echo_*.py)",
    goal: "Run server in Terminal 1 and client in Terminal 2.",
    code: "python network-lab/04_tcp_echo_server.py",
  },
];

const INTERVIEW_QA = [
  {
    q: "What happens step-by-step when you open https://nextsem.online in a browser?",
    a: "1) DNS lookup resolves domain to IP (UDP/53). 2) TCP 3-way handshake (SYN, SYN-ACK, ACK) on port 443. 3) TLS handshake verifies certificate & negotiates session keys. 4) Browser sends HTTP GET request and renders HTML/CSS/JS.",
  },
  {
    q: "How do you troubleshoot when a website is unreachable from a Linux server?",
    a: "Check local IP/link (ip a) -> default gateway (ip route + ping gateway) -> DNS resolution (dig/nslookup) -> TCP port reachability (nc -zv / curl -v) -> local firewall (ufw/iptables) and listening socket (ss -tulnp).",
  },
  {
    q: "Difference between TCP and UDP? Give real examples.",
    a: "TCP is connection-oriented, reliable, ordered (HTTP/HTTPS, SSH, FTP). UDP is connectionless, lower-overhead, faster (DNS queries, DHCP, VoIP/WebRTC media, NTP).",
  },
  {
    q: "What is the difference between a Public Subnet and Private Subnet in Cloud VPC?",
    a: "A Public Subnet has a route to an Internet Gateway (IGW). A Private Subnet routes outbound traffic through a NAT Gateway and has no direct inbound internet route.",
  },
  {
    q: "In Python socket programming, what is the difference between connect() and connect_ex()?",
    a: "connect() raises an OSError if the port is closed, whereas connect_ex() returns 0 on success or an integer error code.",
  },
];

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"activeStep":1,"doneSteps":[],"roadmap":{}}');
  } catch {
    return { activeStep: 1, doneSteps: [], roadmap: {} };
  }
}

let state = loadState();

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  updateProgressUI();
}

function updateProgressUI() {
  const pct = Math.round((state.doneSteps.length / GUIDED_STEPS.length) * 100);
  document.getElementById("progressBar").style.width = `${pct}%`;
  document.getElementById("progressPill").textContent = `${pct}% Complete`;
  document.getElementById("progressText").textContent = `Step ${state.activeStep} of ${GUIDED_STEPS.length} • ${state.doneSteps.length}/${GUIDED_STEPS.length} completed`;
}

function renderSteps() {
  const root = document.getElementById("tab-steps");
  const step = GUIDED_STEPS.find((s) => s.id === state.activeStep) || GUIDED_STEPS[0];
  const isDone = state.doneSteps.includes(step.id);

  root.innerHTML = `
    <div class="step-pills">
      ${GUIDED_STEPS.map((s) => {
        const cls = [
          "step-pill",
          s.id === step.id ? "active" : "",
          state.doneSteps.includes(s.id) ? "done" : "",
        ].join(" ");
        return `<button type="button" class="${cls}" data-step="${s.id}">Step ${s.id}${state.doneSteps.includes(s.id) ? " ✓" : ""}</button>`;
      }).join("")}
    </div>

    <article class="card">
      <div class="hero-kicker">${step.time} • Hands-On Practice</div>
      <h2>${step.title}</h2>
      <p class="muted">${step.why}</p>

      <div class="callout"><strong>Your Task:</strong> ${step.task}</div>

      <h3 style="margin:14px 0 4px;font-size:0.95rem;">Commands to Type Yourself:</h3>
      <pre>${step.commands}</pre>

      <p class="muted"><strong>Expected Output:</strong> ${step.expected}</p>

      <label class="muted" for="stepVerifyInput" style="display:block;margin-top:10px;font-size:0.82rem;">
        Type <code>${step.verifyText}</code> to confirm you practiced it:
      </label>
      <input id="stepVerifyInput" class="practice-box" type="text" placeholder="Type: ${step.verifyText}" />
      <div id="stepVerifyMsg" class="practice-status muted">${isDone ? "Step already completed!" : "Waiting for verification..."}</div>

      <div class="step-actions">
        <button id="prevStepBtn" class="btn" type="button" ${step.id === 1 ? "disabled" : ""}>← Previous</button>
        <button id="completeStepBtn" class="btn btn-primary" type="button">
          ${step.id < GUIDED_STEPS.length ? "Mark Step Done & Next →" : "Finish Step 7 ✓"}
        </button>
      </div>
    </article>
  `;

  root.querySelectorAll("[data-step]").forEach((b) => {
    b.addEventListener("click", () => {
      state.activeStep = Number(b.dataset.step);
      saveState();
      renderSteps();
    });
  });

  const verifyInput = document.getElementById("stepVerifyInput");
  const verifyMsg = document.getElementById("stepVerifyMsg");
  verifyInput.addEventListener("input", () => {
    if (verifyInput.value.trim().includes(step.verifyText)) {
      verifyMsg.textContent = "Verified! Click 'Mark Step Done & Next'.";
      verifyMsg.className = "practice-status ok";
    } else {
      verifyMsg.textContent = "Keep typing to match...";
      verifyMsg.className = "practice-status warn";
    }
  });

  document.getElementById("prevStepBtn").addEventListener("click", () => {
    if (state.activeStep > 1) {
      state.activeStep -= 1;
      saveState();
      renderSteps();
    }
  });

  document.getElementById("completeStepBtn").addEventListener("click", () => {
    if (!state.doneSteps.includes(step.id)) {
      state.doneSteps.push(step.id);
    }
    if (step.id < GUIDED_STEPS.length) {
      state.activeStep = step.id + 1;
    }
    saveState();
    renderSteps();
  });
}

function renderRoadmap() {
  const root = document.getElementById("tab-roadmap");
  root.innerHTML = ROADMAP.map(
    (w) => `
    <article class="card week-card">
      <h2>${w.week}</h2>
      <div class="muted">${w.focus}</div>
      <ul class="checklist">
        ${w.tasks
          .map(
            (t) => `
          <li>
            <label class="check-item">
              <input type="checkbox" data-task-id="${t.id}" ${state.roadmap[t.id] ? "checked" : ""} />
              <span>${t.text}</span>
            </label>
          </li>`
          )
          .join("")}
      </ul>
    </article>`
  ).join("");

  root.querySelectorAll("input[data-task-id]").forEach((cb) => {
    cb.addEventListener("change", (e) => {
      state.roadmap[e.target.dataset.taskId] = e.target.checked;
      saveState();
    });
  });
}

function renderCli() {
  const root = document.getElementById("tab-cli");
  root.innerHTML = CLI_DRILLS.map(
    (d, idx) => `
    <article class="card lab-card">
      <h2>${d.title}</h2>
      <div class="muted">${d.explain}</div>
      <pre>${d.command}</pre>
      <input class="practice-box" type="text" data-expected="${d.command.replace(/"/g, "&quot;")}" data-idx="${idx}" placeholder="Type the command above yourself to verify..." />
      <div id="cli-status-${idx}" class="practice-status muted">Type exact command above</div>
    </article>`
  ).join("");

  root.querySelectorAll(".practice-box").forEach((inp) => {
    inp.addEventListener("input", (e) => {
      const expected = e.target.dataset.expected;
      const idx = e.target.dataset.idx;
      const statusEl = document.getElementById(`cli-status-${idx}`);
      if (e.target.value.trim() === expected) {
        statusEl.textContent = "Matched! Now run it in your terminal.";
        statusEl.className = "practice-status ok";
      } else {
        statusEl.textContent = "Keep typing to match exact command...";
        statusEl.className = "practice-status warn";
      }
    });
  });
}

function renderLabs() {
  const root = document.getElementById("tab-labs");
  root.innerHTML = PYTHON_LABS.map(
    (l) => `
    <article class="card lab-card">
      <h2>${l.title}</h2>
      <p class="muted">${l.goal}</p>
      <pre>${l.code}</pre>
    </article>`
  ).join("");
}

function renderInterview() {
  const root = document.getElementById("tab-interview");
  root.innerHTML = INTERVIEW_QA.map(
    (item) => `
    <article class="card qa-card">
      <h2>${item.q}</h2>
      <p class="muted">${item.a}</p>
    </article>`
  ).join("");
}

document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

const themeBtn = document.getElementById("themeToggle");
function applyTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  localStorage.setItem(THEME_KEY, t);
  themeBtn.textContent = t === "dark" ? "Light Mode" : "Dark Mode";
}
applyTheme(localStorage.getItem(THEME_KEY) || "dark");
themeBtn.addEventListener("click", () => {
  const cur = document.documentElement.getAttribute("data-theme");
  applyTheme(cur === "dark" ? "light" : "dark");
});

document.getElementById("resetProgress").addEventListener("click", () => {
  state = { activeStep: 1, doneSteps: [], roadmap: {} };
  saveState();
  renderSteps();
  renderRoadmap();
});

// Firebase Auth Gate for manojkmr2403@gmail.com only
const authGate = document.getElementById("authGate");
const appShell = document.getElementById("appShell");
const authStatus = document.getElementById("authStatus");
const authError = document.getElementById("authError");
const googleSignInBtn = document.getElementById("googleSignInBtn");
const userEmailLabel = document.getElementById("userEmailLabel");

googleSignInBtn.addEventListener("click", async () => {
  authError.hidden = true;
  try {
    await signInWithPopup(auth, provider);
  } catch (err) {
    authError.textContent = err?.message || "Google sign-in failed.";
    authError.hidden = false;
  }
});

document.getElementById("signOutBtn").addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    appShell.hidden = true;
    authGate.hidden = false;
    authStatus.textContent = "Sign in with your authorized Google account to continue.";
    googleSignInBtn.hidden = false;
    return;
  }

  const email = (user.email || "").toLowerCase();
  if (email !== ALLOWED_EMAIL) {
    await signOut(auth);
    appShell.hidden = true;
    authGate.hidden = false;
    authError.textContent = `Access Denied for ${user.email}. Only ${ALLOWED_EMAIL} is allowed.`;
    authError.hidden = false;
    authStatus.textContent = "Please switch to the authorized Google account.";
    googleSignInBtn.hidden = false;
    return;
  }

  userEmailLabel.textContent = user.email;
  authGate.hidden = true;
  appShell.hidden = false;
  renderSteps();
  renderRoadmap();
  renderCli();
  renderLabs();
  renderInterview();
  updateProgressUI();
});
