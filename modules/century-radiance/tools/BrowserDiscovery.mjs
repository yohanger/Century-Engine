import { access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { delimiter, join, isAbsolute, resolve } from 'node:path';

export async function discoverBrowser(env = process.env, platform = process.platform) {
  const candidates = [];
  const explicit = env.RADIANCE_QA_BROWSER;
  const executables = platform === 'win32' ? ['msedge.exe', 'chrome.exe', 'chromium.exe'] : ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable', 'microsoft-edge', 'microsoft-edge-stable'];
  if (explicit) {
    candidates.push(explicit);
    if (!isAbsolute(explicit)) for (const dir of (env.PATH ?? '').split(delimiter).filter(Boolean)) candidates.push(join(dir, explicit));
  } else {
    if (platform === 'win32') {
      for (const base of [env['ProgramFiles(x86)'], env.ProgramFiles, env.LOCALAPPDATA].filter(Boolean)) {
        candidates.push(join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe'), join(base, 'Google', 'Chrome', 'Application', 'chrome.exe'));
      }
    }
    for (const dir of (env.PATH ?? '').split(delimiter).filter(Boolean)) for (const name of executables) candidates.push(join(dir, name));
  }
  for (const candidate of candidates) {
    try { await access(candidate, platform === 'win32' ? constants.F_OK : constants.X_OK); return resolve(candidate); } catch { /* Try the next candidate. */ }
  }
  throw new Error(explicit ? `RADIANCE_QA_BROWSER is not executable: ${explicit}` : 'No Chromium-family browser found; set RADIANCE_QA_BROWSER');
}
