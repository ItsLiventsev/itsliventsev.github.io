#!/usr/bin/env node
'use strict';
/* Покадровая сборка launch-ролика: Playwright снимает кадры storyboard.html,
   ffmpeg кодирует H.264 MP4 в assets/media/launch-18s.mp4.
   Запуск: node scripts/build-launch-video.js */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawn, spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.LAUNCH_PORT || 8142);
const STORYBOARD = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/design-evidence/launch/storyboard.json'), 'utf8'));
const OUT_DIR = path.join(ROOT, 'assets/media');
const framesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'itsliventsev-launch-frames-'));

function waitServer(url, tries = 60) {
  return new Promise((resolve, reject) => {
    const tick = (left) => http.get(url, (res) => { res.resume(); resolve(); }).on('error', () => {
      if (!left) reject(new Error('serve.js не поднялся на ' + url));
      else setTimeout(() => tick(left - 1), 150);
    });
    tick(tries);
  });
}
function ffmpegBin() {
  const candidates = [
    process.env.FFMPEG,
    'ffmpeg',
    'C:\\Users\\liven\\AppData\\Local\\Microsoft\\WinGet\\Packages\\yt-dlp.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-N-125875-g5d4d3bdc61-win64-gpl\\bin\\ffmpeg.exe'
  ].filter(Boolean);
  for (const bin of candidates) {
    const probe = spawnSync(bin, ['-version'], { stdio: 'ignore' });
    if (probe.status === 0) return bin;
  }
  throw new Error('ffmpeg не найден: установите ffmpeg или задайте FFMPEG');
}

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const server = spawn(process.execPath, ['scripts/serve.js', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  let browser;
  try {
    await waitServer('http://127.0.0.1:' + PORT + '/');
    const { chromium } = require('playwright');
    browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
    const page = await browser.newPage({ viewport: { width: STORYBOARD.width, height: STORYBOARD.height }, deviceScaleFactor: 1 });
    const template = fs.readFileSync(path.join(ROOT, 'docs/design-evidence/launch/storyboard.tpl'), 'utf8');
    const html = template.replace('<head>', `<head><base href="http://127.0.0.1:${PORT}/"><script>window.STORYBOARD_DATA = ${JSON.stringify(STORYBOARD)};</script>`);
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => window.storyboardReady);
    await page.waitForTimeout(200);
    const totalFrames = Math.round(STORYBOARD.duration * STORYBOARD.fps);
    for (let i = 0; i < totalFrames; i++) {
      const t = i / STORYBOARD.fps;
      await page.evaluate((time) => window.renderFrame(time), t);
      await page.screenshot({ path: path.join(framesDir, 'frame-' + String(i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 90 });
    }
    await page.evaluate(() => window.renderFrame(16.2));
    await page.screenshot({ path: path.join(OUT_DIR, 'launch-poster.jpg'), type: 'jpeg', quality: 92 });
    await page.evaluate(() => window.renderFrame(0));
    await page.screenshot({ path: path.join(OUT_DIR, 'launch-title.jpg'), type: 'jpeg', quality: 92 });
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
  const ffmpeg = ffmpegBin();
  const out = path.join(OUT_DIR, 'launch-18s.mp4');
  const enc = spawnSync(ffmpeg, [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-framerate', String(STORYBOARD.fps),
    '-i', path.join(framesDir, 'frame-%04d.jpg'),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', out
  ], { encoding: 'utf8' });
  fs.rmSync(framesDir, { recursive: true, force: true });
  if (enc.status !== 0) throw new Error('ffmpeg: ' + (enc.stderr || enc.stdout || ('exit ' + enc.status)));
  const stat = fs.statSync(out);
  console.log(`Launch OK: ${Math.round(STORYBOARD.duration * STORYBOARD.fps)} кадров, ${STORYBOARD.width}×${STORYBOARD.height}, ${STORYBOARD.fps} fps, ${(stat.size / 1024).toFixed(0)} КБ`);
  console.log('Видео: assets/media/launch-18s.mp4');
  console.log('Постер: assets/media/launch-poster.jpg');
  console.log('Титул: assets/media/launch-title.jpg');
  console.log('Субтитры: assets/media/launch-18s.vtt');
})().catch((error) => { console.error(error.stack || error); process.exitCode = 1; });
