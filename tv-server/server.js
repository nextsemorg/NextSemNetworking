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
const PROGRESS_FILE = path.join(__dirname, 'watch-progress.json');
const VIDEO_EXTS = new Set(['.mp4', '.mkv', '.avi', '.mov', '.webm', '.wmv']);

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
    const colonIdx = title.indexOf(':');
    const topic = colonIdx > 0 ? title.slice(0, colonIdx).trim() : (season.id === 'icnd1' ? 'CCENT' : 'CCNA');
    const cleanTitle = colonIdx > 0 ? title.slice(colonIdx + 1).trim() : title;
    items.push({
      uid: `${season.id}_${id}`,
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

function buildCatalog() {
  const seasonsData = {};
  const allEpisodes = [];
  const myVideos = scanMyVideos(MY_VIDEOS_DIR);
  allEpisodes.push(...myVideos);

  for (const s of SEASONS) {
    const eps = parseDataJs(s);
    seasonsData[s.id] = eps;
    allEpisodes.push(...eps);
  }

  const categories = [
    {
      id: 'myvideos',
      title: 'My PC Videos (D:\\Videos)',
      episodes: myVideos
    },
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

  return {
    courseTitle: 'Cisco CCNA Certification (640-822 & 640-816)',
    brand: 'NextSem Networking TV',
    totalEpisodes: allEpisodes.length,
    categories,
    episodes: allEpisodes
  };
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
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : Math.min(start + 4 * 1024 * 1024, fileSize - 1);
    const chunksize = (end - start) + 1;
    const file = fs.createReadStream(filePath, { start, end });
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

  if (pathname === '/api/catalog') {
    return sendJson(res, 200, buildCatalog());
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

  if (pathname === '/api/play-on-tv' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 1e6) req.destroy(); });
    req.on('end', () => {
      try {
        const { streamPath, title, startMs } = JSON.parse(body || '{}');
        if (!streamPath) return sendJson(res, 400, { ok: false, error: 'Missing streamPath' });
        const lanIp = (getLocalIPs().find(i => i.address.startsWith('192.168.29.')) || getLocalIPs()[0])?.address || '127.0.0.1';
        const fullUrl = `http://${lanIp}:${PORT}${streamPath}`;
        const tvTarget = `${TV_IP}:5555`;
        const pos = Math.max(0, Number(startMs) || 0);
        execFile('adb', ['connect', tvTarget], () => {
          const args = [
            '-s', tvTarget, 'shell', 'am', 'start',
            '-n', 'org.videolan.vlc/.gui.video.VideoPlayerActivity',
            '-a', 'android.intent.action.VIEW',
            '-d', fullUrl,
            '-t', 'video/*',
            '--el', 'position', String(pos)
          ];
          if (title) args.push('--es', 'title', String(title));
          execFile('adb', args, (err, stdout, stderr) => {
            if (err) return sendJson(res, 500, { ok: false, error: stderr || err.message });
            return sendJson(res, 200, { ok: true, url: fullUrl, positionMs: pos });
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
