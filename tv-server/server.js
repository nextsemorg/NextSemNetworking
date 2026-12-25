const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile } = require('child_process');

const PORT = Number(process.env.PORT || 4567);
const COURSE_ROOT = process.env.COURSE_DIR || 'D:\\02_Study_Courses_Notes\\CBT Nuggets Cisco CCNA Certification Package';
const MY_VIDEOS_DIR = process.env.VIDEOS_DIR || 'D:\\Videos';
const TV_IP = process.env.TV_IP || '192.168.29.197';
const PUBLIC_DIR = path.join(__dirname, 'public');
const THUMB_DIR = path.join(__dirname, '.thumbs');
if (!fs.existsSync(THUMB_DIR)) fs.mkdirSync(THUMB_DIR, { recursive: true });
const PROGRESS_FILE = path.join(__dirname, 'watch-progress.json');
const FFMPEG_BIN = fs.existsSync('C:\\Users\\Manoj\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffmpeg.exe')
  ? 'C:\\Users\\Manoj\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffmpeg.exe'
  : 'ffmpeg';
let activeThumbJobs = 0;
const thumbQueue = [];
let currentTvPlayback = {
  state: 'stopped',
  uid: null,
  title: 'Nothing playing on TV',
  seasonTitle: '',
  streamPath: '',
  startedAt: 0,
  basePositionMs: 0,
  resumedAt: 0
};
function getTvSnapshot() {
  const livePositionMs =
    currentTvPlayback.state === 'playing' && currentTvPlayback.resumedAt
      ? currentTvPlayback.basePositionMs + (Date.now() - currentTvPlayback.resumedAt)
      : currentTvPlayback.basePositionMs;
  return { ...currentTvPlayback, livePositionMs: Math.max(0, livePositionMs) };
}
const VIDEO_EXTS = new Set(['.mp4', '.mkv', '.avi', '.mov', '.webm', '.wmv', '.m4v']);
const SKIP_DIRS = new Set([
  'windows', 'program files', 'program files (x86)', 'programdata', 'appdata',
  'node_modules', '.git', '.next', '$recycle.bin', 'system volume information',
  'freedownloadmanager', 'recovery', 'temp', 'tmp', 'cache', '.vscode', '.gemini',
  'perflogs', 'msocache', 'intel', 'amd', 'nvidia', '06_github_repos', 'github-media'
]);
const pcVideoPathMap = new Map();
let cachedCatalog = null;
let cachedCatalogAt = 0;

const SEASONS = [
  {
    id: 'icnd1',
    title: 'Season 1: ICND1 / CCENT (640-822)',
    shortTitle: 'ICND1 (640-822)',
    dataJs: path.join(COURSE_ROOT, '640-822 ICND1', 'files', 'data.js'),
    videoDir: path.join(COURSE_ROOT, '640-822 ICND1', 'files', 'videos', 'n700_822'),
    assetsDir: path.join(COURSE_ROOT, '640-822 ICND1', 'files', 'assets'),
    accent: '#04AA6D'
  },
  {
    id: 'icnd2',
    title: 'Season 2: ICND2 / CCNA (640-816)',
    shortTitle: 'ICND2 (640-816)',
    dataJs: path.join(COURSE_ROOT, '640-816 ICND2', 'files', 'data.js'),
    videoDir: path.join(COURSE_ROOT, '640-816 ICND2', 'files', 'videos', 'n700_816'),
    assetsDir: path.join(COURSE_ROOT, '640-816 ICND2', 'files', 'assets'),
    accent: '#3b82f6'
  }
];

function parseDataJs(season) {
  if (!fs.existsSync(season.dataJs)) return [];
  const raw = fs.readFileSync(season.dataJs, 'utf8');
  const regex = /new\s+Video\(\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'((?:\\'|[^'])*)'\s*\)/g;
  const items = [];
  let m;
  let epNum = 1;
  while ((m = regex.exec(raw)) !== null) {
    const id = m[1];
    const duration = m[2];
    const title = m[3].replace(/\\'/g, "'");
    const filename = `${id}.wmv`;
    const filePath = path.join(season.videoDir, filename);
    if (!fs.existsSync(filePath)) continue;
    const stat = fs.statSync(filePath);
    const uid = `${season.id}_${id}`;
    pcVideoPathMap.set(uid, filePath);
    const colonIdx = title.indexOf(':');
    const topic = colonIdx > 0 ? title.slice(0, colonIdx).trim() : (season.id === 'icnd1' ? 'CCENT' : 'CCNA');
    const cleanTitle = colonIdx > 0 ? title.slice(colonIdx + 1).trim() : title;
    items.push({
      uid,
      id,
      seasonId: season.id,
      seasonTitle: season.shortTitle,
      episodeNumber: epNum++,
      duration,
      topic,
      title: cleanTitle,
      fullTitle: title,
      filename,
      sizeMB: Number((stat.size / (1024 * 1024)).toFixed(1)),
      streamPath: `/stream/${season.id}/${encodeURIComponent(filename)}`,
      instructor: 'Jeremy Cioara',
      exam: season.id === 'icnd1' ? '640-822 ICND1' : '640-816 ICND2'
    });
  }
  return items;
}

function scanMyVideos(dir, relBase = '', depth = 0) {
  if (!fs.existsSync(dir) || depth > 3) return [];
  const list = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      list.push(...scanMyVideos(full, rel, depth + 1));
    } else if (VIDEO_EXTS.has(path.extname(entry.name).toLowerCase())) {
      const stat = fs.statSync(full);
      const id = rel.replace(/[^\w.-]/g, '_');
      list.push({
        uid: `myvideos_${id}`,
        id,
        seasonId: 'myvideos',
        seasonTitle: 'D:\\Videos',
        episodeNumber: list.length + 1,
        duration: '',
        topic: relBase || 'My Videos',
        title: entry.name.replace(/\.[^.]+$/, ''),
        fullTitle: entry.name,
        filename: rel,
        sizeMB: Number((stat.size / (1024 * 1024)).toFixed(1)),
        streamPath: `/stream/myvideos/${rel.split('/').map(encodeURIComponent).join('/')}`,
        instructor: 'Local PC',
        exam: 'D:\\Videos'
      });
    }
  }
  return list;
}

function scanAllPcVideos() {
  const found = [];
  const seenPaths = new Set();
  const home = os.homedir();
  const roots = [
    { dir: MY_VIDEOS_DIR, minBytes: 0, isMyVideos: true },
    { dir: path.join(home, 'Videos'), minBytes: 0, isMyVideos: false },
    { dir: path.join(home, 'Downloads'), minBytes: 1024 * 1024, isMyVideos: false },
    { dir: path.join(home, 'Desktop'), minBytes: 1024 * 1024, isMyVideos: false },
    { dir: path.join(home, 'Documents'), minBytes: 1024 * 1024, isMyVideos: false },
  ];
  for (const drive of ['D:\\', 'E:\\', 'F:\\', 'G:\\']) {
    if (fs.existsSync(drive)) roots.push({ dir: drive, minBytes: 1024 * 1024, isMyVideos: false });
  }

  const normCourse = path.normalize(COURSE_ROOT).toLowerCase();
  const normMyVideos = path.normalize(MY_VIDEOS_DIR).toLowerCase();

  function walk(dir, depth, minBytes, isMyVideos) {
    if (depth > 4 || !fs.existsSync(dir)) return;
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      const lowerName = entry.name.toLowerCase();
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(lowerName) || lowerName.startsWith('.')) continue;
        const normFull = path.normalize(full).toLowerCase();
        if (normFull === normCourse) continue;
        if (!isMyVideos && normFull === normMyVideos) continue;
        walk(full, depth + 1, minBytes, isMyVideos);
      } else if (VIDEO_EXTS.has(path.extname(lowerName))) {
        const normFull = path.normalize(full).toLowerCase();
        if (seenPaths.has(normFull)) continue;
        seenPaths.add(normFull);
        let stat;
        try { stat = fs.statSync(full); } catch { continue; }
        if (stat.size < minBytes) continue;
        const folderName = path.basename(path.dirname(full)) || path.parse(full).root.replace('\\', '');
        const grandParent = path.basename(path.dirname(path.dirname(full)));
        const seriesName =
          grandParent && !/^(03_Courses_And_Books|02_Study_Courses_Notes|05_Backups_And_Archives|Users|Manoj|Downloads|Videos|D:|E:|F:|G:)$/i.test(grandParent)
            ? grandParent
            : folderName;
        const hash = Buffer.from(normFull).toString('base64url').slice(0, 18);
        const uid = `${isMyVideos ? 'myvideos' : 'pcvideo'}_${hash}`;
        pcVideoPathMap.set(uid, full);
        const cleanTitle = entry.name
          .replace(/\.[^.]+$/, '')
          .replace(/_/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        found.push({
          uid,
          id: hash,
          seasonId: isMyVideos ? 'myvideos' : 'pcvideo',
          seasonTitle: folderName,
          seriesName,
          episodeNumber: found.length + 1,
          duration: `${Number((stat.size / (1024 * 1024)).toFixed(0))} MB`,
          topic: folderName,
          folderPath: path.dirname(full),
          title: cleanTitle,
          fullTitle: entry.name,
          filename: entry.name,
          sizeMB: Number((stat.size / (1024 * 1024)).toFixed(1)),
          streamPath: `/stream/pcvideo/${uid}`,
          instructor: path.dirname(full),
          exam: isMyVideos ? 'D:\\Videos' : 'PC Library'
        });
      }
    }
  }

  for (const r of roots) walk(r.dir, 0, r.minBytes, r.isMyVideos);
  return found;
}

function buildCatalog(forceRefresh = false) {
  if (!forceRefresh && cachedCatalog && Date.now() - cachedCatalogAt < 60000) {
    return cachedCatalog;
  }
  const seasonsData = {};
  const allEpisodes = [];
  const pcVideos = scanAllPcVideos();
  allEpisodes.push(...pcVideos);

  for (const s of SEASONS) {
    const eps = parseDataJs(s);
    seasonsData[s.id] = eps;
    allEpisodes.push(...eps);
  }

  // Natural-sort PC videos & group into clean, simple Netflix Collections -> Season -> Episode
  const natCmp = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  const CLEAN_COLLECTIONS = [
    { id: 'learn_vba', title: '📝 Learn MS Word & VBA', test: (p) => /ms word|vba|macro/i.test(p) },
    { id: 'learn_python', title: '🐍 Learn Python', test: (p) => /python/i.test(p) },
    { id: 'learn_react_next', title: '⚛️ Learn React & NextJS', test: (p) => /react|nextjs|next\.js/i.test(p) },
    { id: 'learn_ai_cyber', title: '🔐 Learn AI & Cybersecurity', test: (p) => /cybersecurity|theoretical foundations|intrusion|threat/i.test(p) },
    { id: 'movies', title: '🎬 Movies', test: (p) => /interstellar|movies|media \(movies|\b1080p\b|\b720p\b/i.test(p) },
  ];
  const seriesMap = new Map();
  for (const vid of pcVideos) {
    const fullCtx = `${vid.folderPath || ''} ${vid.seriesName || ''} ${vid.title || ''}`;
    const matched = CLEAN_COLLECTIONS.find((c) => c.test(fullCtx));
    const key = matched ? matched.title : '📁 Other Videos & Clips';
    if (!seriesMap.has(key)) seriesMap.set(key, []);
    seriesMap.get(key).push(vid);
  }
  const order = [...CLEAN_COLLECTIONS.map((c) => c.title), '📁 Other Videos & Clips'];
  const pcFolderCategories = Array.from(seriesMap.entries())
    .sort(([a], [b]) => order.indexOf(a) - order.indexOf(b))
    .map(([series, eps], idx) => {
      eps.sort((a, b) => {
        const sCmp = natCmp(a.seasonTitle || '', b.seasonTitle || '');
        return sCmp !== 0 ? sCmp : natCmp(a.title, b.title);
      });
      const seasonNums = new Map();
      eps.forEach((ep, i) => {
        const sKey = ep.seasonTitle || series;
        if (!seasonNums.has(sKey)) seasonNums.set(sKey, seasonNums.size + 1);
        ep.seasonNum = seasonNums.get(sKey);
        ep.episodeNumber = i + 1;
        ep.exam = seasonNums.size > 1 ? `S${String(ep.seasonNum).padStart(2, '0')} • ${ep.seasonTitle}` : ep.seasonTitle;
      });
      return {
        id: `pc_series_${idx}`,
        title: `${series}${seasonNums.size > 1 ? ` (${seasonNums.size} Seasons)` : ''}`,
        episodes: eps
      };
    });

  const categories = [
    ...pcFolderCategories,
    {
      id: 'icnd1',
      title: 'Season 1 • Cisco CCENT / ICND1 (640-822)',
      episodes: seasonsData.icnd1 || []
    },
    {
      id: 'icnd2',
      title: 'Season 2 • Cisco CCNA / ICND2 (640-816)',
      episodes: seasonsData.icnd2 || []
    },
    {
      id: 'tcpip_subnetting',
      title: 'TCP/IP, Binary & Subnetting Mastery',
      episodes: allEpisodes.filter(e => /TCP\/IP|Subnetting|Foundations/i.test(e.topic))
    },
    {
      id: 'switching',
      title: 'LAN Switching, VLANs, VTP & Spanning-Tree',
      episodes: allEpisodes.filter(e => /LANs|Switch|Switching/i.test(e.topic))
    },
    {
      id: 'routing_wan',
      title: 'Routing, OSPF, EIGRP & WAN Technologies',
      episodes: allEpisodes.filter(e => /Routing|WAN/i.test(e.topic))
    },
    {
      id: 'security_nat_ipv6',
      title: 'Security, ACLs, NAT, Wireless & IPv6',
      episodes: allEpisodes.filter(e => /Security|Access-Lists|NAT|Wireless|IPv6|Management/i.test(e.topic))
    }
  ].filter(c => c.episodes.length > 0);

  cachedCatalog = {
    courseTitle: 'Cisco CCNA Certification (640-822 & 640-816)',
    brand: 'NextSem Networking TV',
    totalEpisodes: allEpisodes.length,
    categories,
    episodes: allEpisodes
  };
  cachedCatalogAt = Date.now();
  return cachedCatalog;
}

function readProgress() {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf8'));
    }
  } catch (_) {}
  return {};
}

function writeProgress(data) {
  try {
    fs.writeFileSync(PROGRESS_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (_) {}
}

function getLocalIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push({ name, address: net.address });
      }
    }
  }
  return ips;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wmv': 'video/x-ms-wmv',
  '.mp4': 'video/mp4',
  '.mkv': 'video/x-matroska',
  '.avi': 'video/x-msvideo',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm'
};

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(body);
}

function streamVideo(req, res, filePath) {
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    return res.end('Video not found');
  }
  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    let start = parseInt(parts[0], 10);
    let end = parts[1] ? parseInt(parts[1], 10) : Math.min((Number.isNaN(start) ? 0 : start) + 4 * 1024 * 1024, fileSize - 1);
    if (Number.isNaN(start) || start < 0) start = 0;
    if (Number.isNaN(end) || end >= fileSize) end = fileSize - 1;
    if (start >= fileSize || start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${fileSize}` });
      return res.end();
    }
    const chunksize = (end - start) + 1;
    const file = fs.createReadStream(filePath, { start, end });
    file.on('error', () => { if (!res.headersSent) res.writeHead(500); res.end(); });
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunksize,
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*'
    });
    file.pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Accept-Ranges': 'bytes',
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*'
    });
    fs.createReadStream(filePath).pipe(res);
  }
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  if (pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, brand: 'NextSem Networking TV', courseRootExists: fs.existsSync(COURSE_ROOT) });
  }

  if (pathname === '/app.apk') {
    const apkFile = path.join(__dirname, '..', 'NextSemNetworkingTV.apk');
    if (!fs.existsSync(apkFile)) { res.writeHead(404); return res.end('APK not found'); }
    const stat = fs.statSync(apkFile);
    res.writeHead(200, {
      'Content-Type': 'application/vnd.android.package-archive',
      'Content-Length': stat.size,
      'Content-Disposition': 'attachment; filename="NextSemTV.apk"'
    });
    return fs.createReadStream(apkFile).pipe(res);
  }

  if (pathname === '/api/catalog') {
    const force = urlObj.searchParams.get('refresh') === '1';
    return sendJson(res, 200, buildCatalog(force));
  }

  if (pathname === '/api/progress' && req.method === 'GET') {
    return sendJson(res, 200, readProgress());
  }

  if (pathname === '/api/progress' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 1e6) req.destroy(); });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        if (payload.uid) {
          const prog = readProgress();
          prog[payload.uid] = {
            uid: payload.uid,
            positionMs: Number(payload.positionMs) || 0,
            durationMs: Number(payload.durationMs) || 0,
            completed: Boolean(payload.completed),
            updatedAt: Date.now()
          };
          writeProgress(prog);
        }
        return sendJson(res, 200, { ok: true });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    });
    return;
  }

  if (pathname.startsWith('/api/thumb/')) {
    const uid = pathname.replace('/api/thumb/', '').replace(/[^\w.-]/g, '');
    if (!uid) { res.writeHead(404); return res.end(); }
    const thumbFile = path.join(THUMB_DIR, `${uid}.jpg`);
    if (fs.existsSync(thumbFile)) {
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400' });
      return fs.createReadStream(thumbFile).pipe(res);
    }
    let videoPath = pcVideoPathMap.get(uid);
    if (!videoPath) {
      buildCatalog(false);
      videoPath = pcVideoPathMap.get(uid);
    }
    if (!videoPath || !fs.existsSync(videoPath)) {
      res.writeHead(404);
      return res.end();
    }
    const runThumb = () => {
      activeThumbJobs++;
      execFile(
        FFMPEG_BIN,
        ['-y', '-ss', '00:00:05', '-i', videoPath, '-frames:v', '1', '-vf', 'scale=480:-1', '-q:v', '6', thumbFile],
        { timeout: 15000 },
        (err) => {
          const done = () => {
            activeThumbJobs--;
            if (thumbQueue.length) thumbQueue.shift()();
            if (fs.existsSync(thumbFile)) {
              res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400' });
              return fs.createReadStream(thumbFile).pipe(res);
            }
            res.writeHead(404);
            return res.end();
          };
          if (err && !fs.existsSync(thumbFile)) {
            execFile(
              FFMPEG_BIN,
              ['-y', '-ss', '00:00:01', '-i', videoPath, '-frames:v', '1', '-vf', 'scale=480:-1', '-q:v', '6', thumbFile],
              { timeout: 12000 },
              done
            );
          } else {
            done();
          }
        }
      );
    };
    if (activeThumbJobs < 2) runThumb();
    else if (thumbQueue.length < 24) thumbQueue.push(runThumb);
    else { res.writeHead(503); res.end(); }
    return;
  }

  if (pathname === '/api/tv-status' && req.method === 'GET') {
    let uiVersion = 0;
    try { uiVersion = Math.floor(fs.statSync(path.join(PUBLIC_DIR, 'index.html')).mtimeMs); } catch {}
    return sendJson(res, 200, { ok: true, tvIp: TV_IP, uiVersion, playback: getTvSnapshot() });
  }

  if (pathname === '/api/tv-control' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 1e5) req.destroy(); });
    req.on('end', () => {
      try {
        const { action, positionMs } = JSON.parse(body || '{}');
        const tvTarget = `${TV_IP}:5555`;
        let shellCmd = 'input keyevent 85'; // KEYCODE_MEDIA_PLAY_PAUSE
        if (action === 'stop') {
          shellCmd = 'input keyevent 86; am force-stop org.videolan.vlc';
        } else if (action === 'seek_back') {
          shellCmd = 'input keyevent 89';
        } else if (action === 'seek_fwd') {
          shellCmd = 'input keyevent 90';
        } else if (action === 'vol_up') {
          shellCmd = 'input keyevent 24';
        } else if (action === 'vol_down') {
          shellCmd = 'input keyevent 25';
        } else if (action === 'mute') {
          shellCmd = 'input keyevent 164';
        }
        // Avoid double-toggling if TV is already in the requested state
        if (action === 'pause' && currentTvPlayback.state === 'paused') {
          return sendJson(res, 200, { ok: true, playback: getTvSnapshot() });
        }
        if (action === 'play' && currentTvPlayback.state === 'playing') {
          return sendJson(res, 200, { ok: true, playback: getTvSnapshot() });
        }
        execFile('adb', ['connect', tvTarget], () => {
          execFile('adb', ['-s', tvTarget, 'shell', shellCmd], (err, _out, stderr) => {
            if (err) return sendJson(res, 500, { ok: false, error: stderr || err.message, playback: getTvSnapshot() });
            const curLive = typeof positionMs === 'number' && positionMs >= 0 ? positionMs : getTvSnapshot().livePositionMs;
            if (action === 'stop') {
              if (currentTvPlayback.uid && curLive > 0) {
                const prog = readProgress();
                prog[currentTvPlayback.uid] = { ...(prog[currentTvPlayback.uid] || {}), uid: currentTvPlayback.uid, positionMs: curLive, updatedAt: Date.now() };
                writeProgress(prog);
              }
              currentTvPlayback = { state: 'stopped', uid: null, title: 'Nothing playing on TV', seasonTitle: '', streamPath: '', startedAt: 0, basePositionMs: 0, resumedAt: 0 };
            } else if (action === 'seek_back') {
              currentTvPlayback.basePositionMs = Math.max(0, curLive - 10000);
              if (currentTvPlayback.state === 'playing') currentTvPlayback.resumedAt = Date.now();
            } else if (action === 'seek_fwd') {
              currentTvPlayback.basePositionMs = curLive + 10000;
              if (currentTvPlayback.state === 'playing') currentTvPlayback.resumedAt = Date.now();
            } else if (action === 'toggle' || action === 'pause' || action === 'play') {
              if (currentTvPlayback.state === 'playing') {
                currentTvPlayback.basePositionMs = curLive;
                currentTvPlayback.resumedAt = 0;
                currentTvPlayback.state = 'paused';
                if (currentTvPlayback.uid && curLive > 0) {
                  const prog = readProgress();
                  prog[currentTvPlayback.uid] = { ...(prog[currentTvPlayback.uid] || {}), uid: currentTvPlayback.uid, positionMs: curLive, updatedAt: Date.now() };
                  writeProgress(prog);
                }
              } else {
                currentTvPlayback.basePositionMs = curLive;
                currentTvPlayback.resumedAt = Date.now();
                currentTvPlayback.state = 'playing';
              }
            }
            return sendJson(res, 200, { ok: true, playback: getTvSnapshot() });
          });
        });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    });
    return;
  }

  if (pathname === '/api/play-on-tv' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 1e6) req.destroy(); });
    req.on('end', () => {
      try {
        const { streamPath, title, startMs, uid, seasonTitle } = JSON.parse(body || '{}');
        if (!streamPath) return sendJson(res, 400, { ok: false, error: 'Missing streamPath' });
        const lanIp = (getLocalIPs().find(i => i.address.startsWith('192.168.29.')) || getLocalIPs()[0])?.address || '127.0.0.1';
        const fullUrl = `http://${lanIp}:${PORT}${streamPath}`;
        const tvTarget = `${TV_IP}:5555`;
        const pos = Math.max(0, Number(startMs) || 0);
        execFile('adb', ['connect', tvTarget], () => {
          const shQuote = (s) => `'${String(s).replace(/'/g, "'\\''")}'`;
          const cmd =
            `am start -n org.videolan.vlc/.gui.video.VideoPlayerActivity` +
            ` -a android.intent.action.VIEW` +
            ` -d ${shQuote(fullUrl)}` +
            ` -t 'video/*'` +
            ` --el position ${pos}` +
            (title ? ` --es title ${shQuote(title)}` : '');
          execFile('adb', ['-s', tvTarget, 'shell', cmd], (err, stdout, stderr) => {
            if (err) return sendJson(res, 500, { ok: false, error: stderr || err.message });
            currentTvPlayback = {
              state: 'playing',
              uid: uid || null,
              title: title || 'Playing on TV',
              seasonTitle: seasonTitle || '',
              streamPath,
              startedAt: Date.now(),
              basePositionMs: pos,
              resumedAt: Date.now()
            };
            return sendJson(res, 200, { ok: true, url: fullUrl, positionMs: pos, playback: getTvSnapshot() });
          });
        });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    });
    return;
  }

  if (pathname.startsWith('/stream/')) {
    const parts = pathname.replace('/stream/', '').split('/');
    const seasonId = parts[0];
    if (seasonId === 'pcvideo') {
      const uid = parts[1];
      let target = pcVideoPathMap.get(uid);
      if (!target) {
        buildCatalog(true);
        target = pcVideoPathMap.get(uid);
      }
      if (!target || !fs.existsSync(target)) {
        res.writeHead(404);
        return res.end('Video not found');
      }
      return streamVideo(req, res, target);
    }
    if (seasonId === 'myvideos') {
      const rel = parts.slice(1).join('/');
      const safeVideo = path.normalize(path.join(MY_VIDEOS_DIR, rel));
      if (!safeVideo.startsWith(path.normalize(MY_VIDEOS_DIR))) {
        res.writeHead(403);
        return res.end('Forbidden');
      }
      return streamVideo(req, res, safeVideo);
    }
    const filename = path.basename(parts.slice(1).join('/'));
    const season = SEASONS.find(s => s.id === seasonId);
    if (!season) {
      res.writeHead(404);
      return res.end('Season not found');
    }
    const videoFile = path.join(season.videoDir, filename);
    if (fs.existsSync(videoFile)) return streamVideo(req, res, videoFile);
    const assetFile = path.join(season.assetsDir, filename);
    return streamVideo(req, res, assetFile);
  }

  // Static files from public/
  const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const safePath = path.normalize(path.join(PUBLIC_DIR, relPath));
  if (!safePath.startsWith(PUBLIC_DIR) || !fs.existsSync(safePath) || fs.statSync(safePath).isDirectory()) {
    const fallback = path.join(PUBLIC_DIR, 'index.html');
    if (fs.existsSync(fallback)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return fs.createReadStream(fallback).pipe(res);
    }
    res.writeHead(404);
    return res.end('Not Found');
  }

  const ext = path.extname(safePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(safePath).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('\n====================================================');
  console.log('  NextSem Networking TV — Local Streaming Server');
  console.log('====================================================');
  console.log(`  Course Path : ${COURSE_ROOT}`);
  console.log(`  Local URL   : http://localhost:${PORT}`);
  const ips = getLocalIPs();
  if (ips.length) {
    console.log('  Android TV URL (enter this in your TV App):');
    for (const ip of ips) {
      console.log(`    -> http://${ip.address}:${PORT}  (${ip.name})`);
    }
  }
  console.log('====================================================\n');
});
