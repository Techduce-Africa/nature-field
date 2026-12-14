import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

// Reads the git-ignored local accounts created by `npm run dev:accounts` (Developer Mode only).
function readDevAccounts() {
  const file = path.resolve(__dirname, '.env.dev-accounts');
  if (!fs.existsSync(file)) return null;
  const env = Object.fromEntries(fs.readFileSync(file, 'utf8').split(/\r?\n/)
    .map(line => line.match(/^(NF_DEV_[A-Z_]+)=(.*)$/)).filter(m => m !== null).map(m => [m[1], m[2]]));
  const pick = (key: string) => env[`NF_DEV_${key}_EMAIL`] && env[`NF_DEV_${key}_PASSWORD`]
    ? { email: env[`NF_DEV_${key}_EMAIL`], password: env[`NF_DEV_${key}_PASSWORD`] } : undefined;
  const distributorScenarios = [
    { key: 'DISTRIBUTOR_EMPTY', label: 'Newly activated - no order history', description: 'Active account with a wholesale tier. Start a first bulk order and test the empty-to-active journey.' },
    { key: 'DISTRIBUTOR_NO_TIER', label: 'Active - no wholesale tier', description: 'Sign-in and account features work, but wholesale ordering must remain unavailable until staff assign a tier.' },
    { key: 'DISTRIBUTOR_SUSPENDED', label: 'Suspended - access must be denied', description: 'Real credentials exist, but the server must deny distributor access. No dashboard or wholesale data should be accessible.' },
    { key: 'DISTRIBUTOR_REFERRED', label: 'Referred salon - orders, support and payout', description: 'Referred by the original distributor, with real order history, a support conversation and sample ledger records. No real money is moved.' },
  ].flatMap(({ key, ...details }) => {
    const account = pick(key);
    return account ? [{ ...account, ...details }] : [];
  });
  return { admin: pick('ADMIN'), customer: pick('CUSTOMER'), distributor: pick('DISTRIBUTOR'), distributorScenarios };
}

export default defineConfig(({ command, mode, isPreview }) => {
  const demo = command === 'serve' && (mode === 'development' || mode === 'test');
  const connected = !demo;
  const inspector = command === 'serve' && !isPreview && mode === 'connected';
  return {
    define: {
      __NF_CONNECTED__: JSON.stringify(connected),
      __NF_DEMO__: JSON.stringify(demo),
      __NF_INSPECTOR__: JSON.stringify(inspector),
      __NF_DEV_ACCOUNTS__: JSON.stringify(inspector ? readDevAccounts() : null),
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'exclude-internal-source-documents',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const dir = path.resolve(import.meta.dirname, 'dist/assets/aistudio');
          if (!fs.existsSync(dir)) return;
          for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            if (entry.isFile() && /\.(md|csv|pdf)$/i.test(entry.name)) {
              fs.unlinkSync(path.join(dir, entry.name));
            }
          }
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      proxy: connected
        ? { '/api/foundation': { target: 'http://127.0.0.1:3101', changeOrigin: true } }
        : undefined,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
