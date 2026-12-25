/** npm run measure   Client JS, HTML size and server time per route, against a production build (`npm run build` first). */
import { spawn } from "node:child_process";
import { gzipSync } from "node:zlib";
const port = 3111, base = `http://localhost:${port}`;
const routes = ["/", "/profile", "/scholarships", "/scholarships/kaust-fellowship-ms", "/eligibility", "/professors", "/cv", "/mail", "/documents", "/referees", "/statement", "/interview", "/costs", "/offers", "/visa", "/tracker", "/compare", "/review", "/settings"];
const server = spawn("npx", ["next", "start", "-p", String(port)], { stdio: "ignore", detached: true });
try {
  for (let i = 0; i < 60; i++) { try { await fetch(base); break; } catch { await new Promise((r) => setTimeout(r, 250)); } }
  const kb = (n) => `${(n / 1024).toFixed(0)} kB`;
  for (const p of routes) {
    if ((await fetch(base + p)).status !== 200) continue;
    const times = []; let html = "";
    for (let i = 0; i < 15; i++) { const t = performance.now(); html = await (await fetch(base + p)).text(); times.push(performance.now() - t); }
    let js = 0;
    // Polyfills marked noModule are never downloaded by a current browser.
    const skip = new Set([...html.matchAll(/<script[^>]*noModule[^>]*>/gi)].flatMap((m) => m[0].match(/\/_next\/static\/[^"\\?]+\.js/g) ?? []));
    for (const u of new Set([...html.matchAll(/\/_next\/static\/[^"\\?]+\.js/g)].map((m) => m[0]).filter((x) => !skip.has(x)))) js += gzipSync(Buffer.from(await (await fetch(base + u)).arrayBuffer())).length;
    console.log(`${p.padEnd(36)} js ${kb(js).padStart(7)}  html ${kb(gzipSync(html).length).padStart(6)}  server ${times.sort((a, b) => a - b)[7].toFixed(1)} ms`);
  }
} finally { process.kill(-server.pid); }
