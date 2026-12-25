#!/usr/bin/env node
// Live review browser: ONE visible window, two tabs (tablet, desktop), driven
// by step files dropped in a work directory. See SKILL.md.
//
//   node live-review.mjs <repo> --dir=<workdir> [--base=http://127.0.0.1:8080]
//        [--state=<storageState.json>] [--tablet=1194x834]
//
// The process stays alive (run it in the background). A step is a file
// `<name>.step.mjs` in <workdir> whose default export is
// `async ({ tablet, desktop, both, base }) => result`; its result or error is
// written to `<name>.out.json`. `run-step.mjs` writes one and waits for it.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const repo = resolve(process.argv[2] ?? '.');
const opt = (name, fallback) => {
    const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
    return hit ? hit.slice(name.length + 3) : fallback;
};
const size = (text) => {
    const [width, height] = text.split('x').map(Number);
    return { width, height };
};
const dir = resolve(opt('dir', './live-review'));
const base = opt('base', 'http://127.0.0.1:8080');
const state = opt('state', '');
const tabletSize = size(opt('tablet', '1194x834'));
mkdirSync(dir, { recursive: true });

const { chromium } = createRequire(join(repo, 'package.json'))('playwright');
const browser = await chromium.launch({
    headless: false,
    args: ['--start-maximized'],
});
const context = await browser.newContext({
    // No fixed viewport: the desktop tab fills the real, maximised window.
    viewport: null,
    ...(state && existsSync(state) ? { storageState: state } : {}),
});

/** Name the tab, so the user always knows which size is in front. */
const nameTab = (page, name) =>
    page.addInitScript((prefix) => {
        const apply = () => {
            if (!document.title.startsWith(prefix)) document.title = `${prefix} ${document.title}`;
        };
        new MutationObserver(apply).observe(document, { childList: true, subtree: true, characterData: true });
        document.addEventListener('DOMContentLoaded', apply);
    }, `[${name}]`);

// Tablet tab first, so it is the left tab. Touch is emulated on that tab only:
// a coarse pointer with no hover, which is what the app's media queries read.
const tablet = await context.newPage();
await nameTab(tablet, 'TABLET');
const cdp = await context.newCDPSession(tablet);
// Through CDP, not setViewportSize: that one would also resize the window.
await cdp.send('Emulation.setDeviceMetricsOverride', {
    ...tabletSize,
    screenWidth: tabletSize.width,
    screenHeight: tabletSize.height,
    deviceScaleFactor: 0,
    mobile: false,
    screenOrientation:
        tabletSize.width > tabletSize.height
            ? { type: 'landscapePrimary', angle: 90 }
            : { type: 'portraitPrimary', angle: 0 },
});
await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await cdp.send('Emulation.setEmulatedMedia', {
    features: [
        { name: 'pointer', value: 'coarse' },
        { name: 'hover', value: 'none' },
        { name: 'any-pointer', value: 'coarse' },
        { name: 'any-hover', value: 'none' },
    ],
});
const desktop = await context.newPage();
await nameTab(desktop, 'DESKTOP');

/** Run the same action on the tablet tab, then on the desktop tab. */
const both = async (action) => {
    // In front first: Chrome freezes animations and timers in a hidden tab.
    await tablet.bringToFront();
    const onTablet = await action(tablet, 'tablet');
    await desktop.bringToFront();
    return { tablet: onTablet, desktop: await action(desktop, 'desktop') };
};

const done = new Set();
async function runPending() {
    const steps = readdirSync(dir)
        .filter((f) => f.endsWith('.step.mjs') && !done.has(f))
        .sort();
    for (const file of steps) {
        done.add(file);
        const out = join(dir, file.replace(/\.step\.mjs$/, '.out.json'));
        try {
            const mod = await import(`${pathToFileURL(join(dir, file)).href}?t=${Date.now()}`);
            const result = await mod.default({ tablet, desktop, both, base, context });
            writeFileSync(out, JSON.stringify({ ok: true, result: result ?? null }, null, 2));
        } catch (error) {
            writeFileSync(out, JSON.stringify({ ok: false, error: String(error?.stack ?? error) }, null, 2));
        }
    }
}

browser.on('disconnected', () => process.exit(0));
console.log(`READY dir=${dir} base=${base} tablet=${tabletSize.width}x${tabletSize.height} desktop=full window`);
for (;;) {
    await runPending();
    await new Promise((r) => setTimeout(r, 300));
}
