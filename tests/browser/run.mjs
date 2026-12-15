import { mkdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const rootDirectory = fileURLToPath(new URL("../../", import.meta.url));
const screenshotDirectory = fileURLToPath(new URL("../../artifacts/screenshots/", import.meta.url));
const port = Number(process.env.PORT || 4173);
const host = "127.0.0.1";
const baseUrl = "http://" + host + ":" + port;
const python = process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("Invalid PORT value: " + process.env.PORT);
}

const server = spawn(
  python,
  ["-m", "http.server", String(port), "--bind", host],
  { cwd: rootDirectory, stdio: "ignore" },
);

let launchError = null;
server.on("error", (error) => {
  launchError = error;
});

let browser;

async function waitForServer() {
  const startedAt = Date.now();

  while (Date.now() - startedAt < 20_000) {
    if (launchError) {
      throw new Error("Could not start the local server: " + launchError.message);
    }
    if (server.exitCode !== null) {
      throw new Error("Local server exited with code " + server.exitCode + ". Check the PYTHON executable.");
    }

    try {
      const response = await fetch(baseUrl + "/tests/browser/verification.html");
      if (response.ok) return;
    } catch {
      // The server may still be starting.
    }

    await delay(250);
  }

  throw new Error("Local server did not become ready at " + baseUrl);
}

try {
  await waitForServer();
  await mkdir(screenshotDirectory, { recursive: true });
  browser = await chromium.launch({ headless: true });

  // Capture genuine application views from the same build that is under test.
  const appPage = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await appPage.goto(baseUrl + "/outputs/soru-sinav-atolyesi/index.html", { waitUntil: "networkidle" });
  await appPage.locator(".brand strong").waitFor();
  await appPage.screenshot({
    path: screenshotDirectory + "testmaker-desktop.png",
    fullPage: true,
    animations: "disabled",
  });

  await appPage.setViewportSize({ width: 390, height: 844 });
  await delay(300);
  await appPage.screenshot({
    path: screenshotDirectory + "testmaker-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
  await appPage.close();

  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto(baseUrl + "/tests/browser/verification.html", { waitUntil: "load" });
  await page.locator("#run").click();
  await page.waitForFunction(
    () => {
      const result = document.querySelector("#result")?.textContent || "";
      return result.includes("ALL CHECKS PASSED") || result.includes("ERROR:");
    },
    null,
    { timeout: 180_000 },
  );

  const result = (await page.locator("#result").textContent())?.trim() || "";
  console.log(result);

  if (result.includes("ERROR:")) {
    throw new Error("Browser regression suite reported a failure.");
  }
  if (!result.includes("ALL CHECKS PASSED")) {
    throw new Error("Browser regression suite did not report completion.");
  }
  if (pageErrors.length) {
    throw new Error("Uncaught browser errors: " + pageErrors.join("; "));
  }

  console.log("Chromium browser regression suite passed.");
  console.log("Application screenshots saved to artifacts/screenshots/.");
} finally {
  if (browser) await browser.close();
  if (server.pid) server.kill("SIGTERM");
}
