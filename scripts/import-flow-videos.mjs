#!/usr/bin/env node
/**
 * Import Flow Videos — watches flow-inbox/, encodes to public/media/,
 * extracts frame-1 posters, and updates page-hero-defaults.ts mappings.
 *
 * Usage:
 *   node scripts/import-flow-videos.mjs           # process all .mp4 in flow-inbox/
 *   node scripts/import-flow-videos.mjs --watch   # watch mode (polling)
 */

import { watch, readdir, stat, readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { resolve, basename, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, '..');
const FLOW_INBOX = resolve(PROJECT_ROOT, 'flow-inbox');
const MEDIA_DIR = resolve(PROJECT_ROOT, 'public/media');
const HERO_DEFAULTS_PATH = resolve(PROJECT_ROOT, 'src/lib/page-hero-defaults.ts');

// FFmpeg encoding parameters (matching spec)
const FFMPEG_ARGS = [
  '-y',                          // overwrite
  '-i', '{input}',               // input file
  '-c:v', 'libx264',             // H.264
  '-profile:v', 'main',          // main profile
  '-level', '4.0',               // level 4.0
  '-pix_fmt', 'yuv420p',         // yuv420p
  '-crf', '24',                  // quality
  '-vf', 'scale=1280:-2:flags=lanczos', // 16:9 scale, lanczos
  '-g', '15',                    // keyframe interval
  '-movflags', '+faststart',     // web optimization
  '{output}'                     // output file
];

// Route to video-name mapping (base name without -loop.mp4)
// These are the 17 routes that need custom videos
const ROUTE_VIDEO_MAP = {
  '/scholarships': 'scholarships',
  '/erasmus': 'erasmus',
  '/cost-calculator': 'cost-calculator',
  '/checklist': 'checklist',
  '/cities': 'cities',
  '/regions': 'regions',
  '/subjects': 'subjects',
  '/map': 'map',
  '/guides': 'guides',
  '/guides/$slug': 'guides',
  '/consultation': 'consultation',
  '/visitors': 'visitors',
  '/login': 'login',
  '/student': 'student',
  '/admin': 'admin',
  '/privacy-policy': 'privacy-policy',
  '/terms': 'terms',
  '/blog': 'blog-hero',      // blog hero uses blog-hero video
  '/blog/$slug': 'blog-hero',
  '/finder': 'finder',       // finder could use its own, but mapped to universities currently
  '/eligibility': 'eligibility',
  '/deadlines': 'deadlines', // already has video but could regenerate
};

async function ensureDir(dir) {
  try {
    await access(dir);
  } catch {
    await mkdir(dir, { recursive: true });
  }
}

async function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', args, { stdio: 'pipe' });
    let stderr = '';
    proc.stderr.on('data', (d) => (stderr += d.toString()));
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}: ${stderr}`));
    });
    proc.on('error', reject);
  });
}

async function encodeVideo(inputPath, outputPath) {
  const args = FFMPEG_ARGS.map((a) =>
    a === '{input}' ? inputPath : a === '{output}' ? outputPath : a
  );
  console.log(`  🎬 Encoding: ${basename(inputPath)} → ${basename(outputPath)}`);
  await runFfmpeg(args);
}

async function extractPoster(inputPath, outputPath) {
  // Extract frame at 1 second (or first frame) as JPEG
  const args = [
    '-y',
    '-i', inputPath,
    '-ss', '00:00:01',          // seek to 1s for a stable frame
    '-vframes', '1',
    '-q:v', '2',                // high quality JPEG
    outputPath
  ];
  console.log(`  🖼️  Poster: ${basename(outputPath)}`);
  await runFfmpeg(args);
}

async function updateHeroDefaults(videoName, routePaths) {
  let content = await readFile(HERO_DEFAULTS_PATH, 'utf-8');

  const videoUrl = `/media/${videoName}-loop.mp4`;
  const posterUrl = `/media/${videoName}-poster.jpg`;

  for (const routePath of routePaths) {
    // Find the route entry and replace videoUrl/posterUrl
    const routeKey = routePath === '/' ? '"/"' : `"${routePath}"`;

    // Replace videoUrl for this route
    const videoRegex = new RegExp(
      `(${routeKey}:\\s*\\{[\\s\\S]*?videoUrl:\\s*")[^"]+(")`,
      'm'
    );
    if (videoRegex.test(content)) {
      content = content.replace(videoRegex, `$1${videoUrl}$2`);
      console.log(`  📝 Updated ${routePath} videoUrl → ${videoUrl}`);
    }

    // Replace posterUrl for this route
    const posterRegex = new RegExp(
      `(${routeKey}:\\s*\\{[\\s\\S]*?posterUrl:\\s*")[^"]+(")`,
      'm'
    );
    if (posterRegex.test(content)) {
      content = content.replace(posterRegex, `$1${posterUrl}$2`);
      console.log(`  📝 Updated ${routePath} posterUrl → ${posterUrl}`);
    }
  }

  await writeFile(HERO_DEFAULTS_PATH, content, 'utf-8');
  console.log(`  ✅ Updated page-hero-defaults.ts`);
}

async function processVideo(fileName) {
  const name = basename(fileName, '.mp4');
  const inputPath = resolve(FLOW_INBOX, fileName);
  const outputVideo = resolve(MEDIA_DIR, `${name}-loop.mp4`);
  const outputPoster = resolve(MEDIA_DIR, `${name}-poster.jpg`);

  console.log(`\n📥 Processing: ${fileName}`);

  try {
    await encodeVideo(inputPath, outputVideo);
    await extractPoster(outputVideo, outputPoster);

    // Find all routes that map to this video name
    const routes = Object.entries(ROUTE_VIDEO_MAP)
      .filter(([, v]) => v === name)
      .map(([r]) => r);

    if (routes.length > 0) {
      await updateHeroDefaults(name, routes);
    } else {
      console.log(`  ⚠️  No route mapping for ${name} — update ROUTE_VIDEO_MAP in this script`);
    }

    console.log(`  ✅ Done: ${name}`);
  } catch (err) {
    console.error(`  ❌ Failed: ${err.message}`);
  }
}

async function processAll() {
  await ensureDir(FLOW_INBOX);
  await ensureDir(MEDIA_DIR);

  const files = await readdir(FLOW_INBOX);
  const mp4Files = files.filter((f) => extname(f).toLowerCase() === '.mp4');

  if (mp4Files.length === 0) {
    console.log('📭 No .mp4 files in flow-inbox/');
    return;
  }

  console.log(`🎬 Found ${mp4Files.length} video(s) to process`);

  for (const file of mp4Files) {
    await processVideo(file);
  }

  console.log('\n✅ All videos processed');
}

async function watchMode() {
  console.log('👀 Watching flow-inbox/ for new .mp4 files... (Ctrl+C to stop)');

  // Initial process
  await processAll();

  // Poll for changes (simple watch since chokidar not in deps)
  const seen = new Set();
  const initialFiles = await readdir(FLOW_INBOX);
  for (const f of initialFiles) if (extname(f).toLowerCase() === '.mp4') seen.add(f);

  setInterval(async () => {
    try {
      const files = await readdir(FLOW_INBOX);
      const mp4Files = files.filter((f) => extname(f).toLowerCase() === '.mp4');

      for (const file of mp4Files) {
        if (!seen.has(file)) {
          seen.add(file);
          console.log(`\n🔔 New file detected: ${file}`);
          await processVideo(file);
        }
      }
    } catch (err) {
      console.error('Watch error:', err.message);
    }
  }, 2000);
}

async function main() {
  const args = process.argv.slice(2);
  const watch = args.includes('--watch') || args.includes('-w');

  if (watch) {
    await watchMode();
  } else {
    await processAll();
  }
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});