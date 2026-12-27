import { cp, mkdir, rm, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const exists = path => stat(path).then(() => true, () => false);
/**
 * The web build lands in dist/client inside Lovable but in .output/public on other computers.
 * Android (Capacitor webDir) always reads dist/client, so a newer .output/public build is copied there.
 */
export async function syncWebBuild(root = process.cwd()) {
  const client = resolve(root, 'dist/client');
  const alternative = resolve(root, '.output/public');
  if (!(await exists(join(alternative, 'index.html')))) return client;
  const current = join(client, 'index.html');
  if ((await exists(current)) && (await stat(current)).mtimeMs >= (await stat(join(alternative, 'index.html'))).mtimeMs) return client;
  await rm(client, { recursive: true, force: true });
  await mkdir(resolve(root, 'dist'), { recursive: true });
  await cp(alternative, client, { recursive: true });
  return client;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const client = await syncWebBuild();
  if (!(await exists(join(client, 'index.html')))) {
    console.error('No built web app found: expected dist/client/index.html or .output/public/index.html. Run the Android build first (build:android).');
    process.exit(1);
  }
  const { applyAndroidCssCompat } = await import('./android-css-compat.mjs');
  await applyAndroidCssCompat(client);
  console.log('Android web files are ready.');
}
