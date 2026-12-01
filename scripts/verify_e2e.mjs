import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright-core';

const ROOT = process.cwd();
const PORT = 4179;
const BASE_URL = `http://127.0.0.1:${PORT}`;

function resolveChromeExecutable() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error('Could not locate Chrome/Edge executable for Playwright E2E verification.');
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Retry until ready
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for preview server at ${url}`);
}

function startPreviewServer() {
  const viteBin = path.resolve(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
  return spawn(process.execPath, [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
    cwd: ROOT,
    stdio: 'pipe',
  });
}

async function main() {
  const distIndex = path.resolve(ROOT, 'dist', 'index.html');
  if (!fs.existsSync(distIndex)) {
    throw new Error('dist/index.html missing. Run `npm run build` before `npm run test:e2e`.');
  }

  const server = startPreviewServer();
  let browser;
  const results = [];

  try {
    await waitForServer(BASE_URL);
    const executablePath = resolveChromeExecutable();

    browser = await chromium.launch({
      executablePath,
      headless: true,
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
      ],
    });

    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2.5,
    });
    const page = await context.newPage();

    const errors = [];
    const webglWarnings = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      const text = msg.text();
      if (msg.type() === 'error') {
        errors.push(`console.error: ${text}`);
      }
      if (/webgl.*error|gl_invalid|framebuffer.*incomplete/i.test(text)) {
        webglWarnings.push(text);
      }
    });

    // TC-E2E-02 & TC-E2E-03: Engine init, DPR cap, and rapid cursor sweep
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);

    const initDiag = await page.evaluate(() => window.__FLUID_DEBUG__?.getDiagnostics());
    if (!initDiag) {
      throw new Error('TC-E2E-02 failed: window.__FLUID_DEBUG__ missing.');
    }
    const canvasDims = await page.evaluate(() => {
      const c = document.querySelector('[data-testid="hero-fluid-canvas"]');
      return c ? { w: c.width, h: c.height, cw: c.clientWidth, ch: c.clientHeight } : null;
    });
    if (!canvasDims) {
      throw new Error('TC-E2E-02 failed: hero canvas element missing.');
    }
    const effectiveDpr = canvasDims.w / Math.max(1, canvasDims.cw);
    if (effectiveDpr > 2.05) {
      throw new Error(`TC-E2E-02 failed: canvas DPR exceeded 2 (${effectiveDpr.toFixed(2)})`);
    }
    results.push(`PASS TC-E2E-02: backend=${initDiag.backend}, dpr=${effectiveDpr.toFixed(2)}, grid=${initDiag.simWidth}x${initDiag.simHeight}`);

    // Rapid cursor sweep across hero
    const beforeSplats = initDiag.splatCount;
    await page.mouse.move(220, 420);
    await page.mouse.move(980, 310, { steps: 6 });
    await page.mouse.move(1180, 560, { steps: 6 });
    await page.waitForTimeout(250);
    const afterSweep = await page.evaluate(() => window.__FLUID_DEBUG__?.getDiagnostics());
    if (!afterSweep || afterSweep.splatCount <= beforeSplats) {
      throw new Error(`TC-E2E-03 failed: splatCount did not advance (${beforeSplats} -> ${afterSweep?.splatCount})`);
    }
    results.push(`PASS TC-E2E-03: splatCount ${beforeSplats} -> ${afterSweep.splatCount}, cursorSpeed=${afterSweep.cursorSpeed}`);

    // TC-E2E-04: Responsive viewports (16:9, 21:9, 9:16) with zero horizontal overflow
    for (const [label, w, h] of [
      ['16:9', 1920, 1080],
      ['21:9', 2520, 1080],
      ['9:16', 390, 844],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(200);
      const overflow = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
      }));
      if (overflow.scrollW > overflow.innerW) {
        throw new Error(`TC-E2E-04 failed at ${label} (${w}x${h}): scrollWidth=${overflow.scrollW} > innerWidth=${overflow.innerW}`);
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(150);
    results.push('PASS TC-E2E-04: Zero horizontal overflow at 1920x1080, 2520x1080, and 390x844');

    // TC-E2E-05: IntersectionObserver pause when scrolled past hero, resume on scroll back
    await page.evaluate(() => window.scrollTo(0, 1600));
    try {
      await page.waitForFunction(
        () => window.__FLUID_DEBUG__?.getDiagnostics().isPaused === true,
        null,
        { timeout: 6000 }
      );
    } catch {
      const info = await page.evaluate(() => ({
        scrollY: window.scrollY,
        heroRect: document.getElementById('hero')?.getBoundingClientRect().toJSON(),
        diag: window.__FLUID_DEBUG__?.getDiagnostics(),
      }));
      throw new Error(`TC-E2E-05 failed: FluidRevealEngine did not pause when scrolled past hero. Info=${JSON.stringify(info)}`);
    }

    await page.evaluate(() => window.scrollTo(0, 0));
    try {
      await page.waitForFunction(
        () => window.__FLUID_DEBUG__?.getDiagnostics().isPaused === false,
        null,
        { timeout: 6000 }
      );
    } catch {
      const info = await page.evaluate(() => ({
        scrollY: window.scrollY,
        heroRect: document.getElementById('hero')?.getBoundingClientRect().toJSON(),
        diag: window.__FLUID_DEBUG__?.getDiagnostics(),
      }));
      throw new Error(`TC-E2E-05 failed: FluidRevealEngine did not resume when scrolled back to hero. Info=${JSON.stringify(info)}`);
    }
    results.push('PASS TC-E2E-05: IntersectionObserver auto-pause and resume verified');

    // TC-E2E-07: Filter pills, ProjectModal, and Resume PDF HTTP 200
    const filterGroup = page.getByRole('group', { name: /Filter projects by discipline/i });
    await filterGroup.getByRole('button', { name: /Autonomy & Simulation/i }).click();
    const filteredCards = await page.getByTestId('project-card').count();
    if (filteredCards !== 2) {
      throw new Error(`TC-E2E-07 failed: expected 2 Autonomy cards, got ${filteredCards}`);
    }
    await filterGroup.getByRole('button', { name: /^All\b/i }).click();
    await page.getByText(/RescueHawk Autonomous S&R/i).first().click();
    await page.getByRole('dialog').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'hidden' });

    const pdfResp = await page.request.get(`${BASE_URL}/assets/Dannie_Jacob_Resume.pdf`);
    if (pdfResp.status() !== 200 || !String(pdfResp.headers()['content-type']).includes('pdf')) {
      throw new Error(`TC-E2E-07 failed: Resume PDF check status=${pdfResp.status()} type=${pdfResp.headers()['content-type']}`);
    }
    results.push('PASS TC-E2E-07: Filter pills, ProjectModal, and Dannie_Jacob_Resume.pdf (200 application/pdf) verified');

    // TC-E2E-06: ?debug=true mounts lil-gui AND lil-gui is code-split in dist/assets
    await page.goto(`${BASE_URL}/?debug=true`, { waitUntil: 'networkidle' });
    await page.locator('.lil-gui').waitFor({ state: 'visible', timeout: 12000 });
    const distAssetsDir = path.resolve(ROOT, 'dist', 'assets');
    const jsFiles = fs.readdirSync(distAssetsDir).filter((f) => f.endsWith('.js'));
    const lilGuiChunks = jsFiles.filter((f) => f.includes('lil-gui'));
    const indexChunks = jsFiles.filter((f) => f.startsWith('index-'));
    if (lilGuiChunks.length === 0) {
      throw new Error('TC-E2E-06 failed: lil-gui was not split into its own chunk.');
    }
    for (const idxFile of indexChunks) {
      const content = fs.readFileSync(path.join(distAssetsDir, idxFile), 'utf-8');
      if (content.includes('FLUID LAB // NAVIER-STOKES SOLVER') && content.includes('lil-gui')) {
        // index chunk naturally contains the dynamic import string 'lil-gui', ensure GUI implementation class isn't inlined
        if (content.includes('Controller') && content.includes('OptionController')) {
          throw new Error(`TC-E2E-06 failed: lil-gui internals detected inside entry chunk ${idxFile}`);
        }
      }
    }
    results.push(`PASS TC-E2E-06: ?debug=true mounted .lil-gui and code-split chunk (${lilGuiChunks.join(', ')})`);

    // Reload stability + TC-E2E-01 error check
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(300);

    if (errors.length > 0 || webglWarnings.length > 0) {
      throw new Error(`TC-E2E-01 failed:\n${[...errors, ...webglWarnings].join('\n')}`);
    }
    results.push('PASS TC-E2E-01: Zero console errors, pageerrors, or WebGL warnings across interactions and reload');

    for (const line of results) {
      console.log(line);
    }
  } finally {
    if (browser) {
      await browser.close();
    }
    server.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
