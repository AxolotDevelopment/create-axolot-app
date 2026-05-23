#!/usr/bin/env node
/**
 * AxolotCMS — Deploy Script
 * Builds the Astro site and deploys it to the client's cPanel via SSH/rsync.
 *
 * Usage:
 *   node scripts/deploy.mjs
 *   node scripts/deploy.mjs --dry-run
 *
 * Required env vars (copy from .env.example):
 *   AXOLOT_SITE_ID, AXOLOT_API_URL, AXOLOT_API_TOKEN
 *   CPANEL_HOST, CPANEL_USER, CPANEL_PATH (default: public_html)
 *   SSH_KEY_PATH (optional, defaults to ~/.ssh/id_rsa)
 */

import { execSync, spawnSync } from 'child_process'
import { existsSync } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

const isDryRun = process.argv.includes('--dry-run')

// ── Config ──────────────────────────────────────────────────────────────────

const config = {
  siteId:    required('AXOLOT_SITE_ID'),
  apiUrl:    required('AXOLOT_API_URL'),
  apiToken:  required('AXOLOT_API_TOKEN'),
  host:      required('CPANEL_HOST'),
  user:      required('CPANEL_USER'),
  remotePath: process.env['CPANEL_PATH'] ?? 'public_html',
  sshKey:    process.env['SSH_KEY_PATH'] ?? `${process.env['HOME'] ?? process.env['USERPROFILE']}/.ssh/id_rsa`,
  distDir:   path.join(ROOT, 'dist'),
}

function required(key) {
  const val = process.env[key]
  if (!val) { console.error(`❌  Missing env var: ${key}`); process.exit(1) }
  return val
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function run(cmd, opts = {}) {
  console.log(`\n▶  ${cmd}`)
  if (isDryRun) { console.log('   [dry-run skipped]'); return }
  execSync(cmd, { stdio: 'inherit', cwd: ROOT, ...opts })
}

function log(msg) { console.log(`\n${msg}`) }
function ok(msg)  { console.log(`✅  ${msg}`) }
function info(msg){ console.log(`ℹ️   ${msg}`) }

// ── Steps ────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`
╔════════════════════════════════════════╗
║   AxolotCMS Deploy — ${isDryRun ? 'DRY RUN' : 'PRODUCTION'}        ║
╠════════════════════════════════════════╣
║  Site:   ${config.siteId.slice(0, 8)}...
║  Target: ${config.user}@${config.host}:${config.remotePath}
╚════════════════════════════════════════╝
`)

  // 1. Fetch latest slot values from API and bake into .env
  log('1/4 — Fetching content from CMS API…')
  await fetchAndBakeSlots()
  ok('Content baked into build')

  // 2. Build Astro
  log('2/4 — Building Astro…')
  run('pnpm build')
  if (!isDryRun && !existsSync(config.distDir)) {
    console.error('❌  Build failed — dist/ directory not found'); process.exit(1)
  }
  ok('Build complete')

  // 3. rsync dist/ → cPanel public_html/
  log('3/4 — Syncing files to cPanel…')
  const sshOpts = [
    '-e', `ssh -i ${config.sshKey} -o StrictHostKeyChecking=no`,
    '--archive',
    '--compress',
    '--delete',                           // remove files not in dist
    '--exclude', '.htaccess',             // preserve existing .htaccess
    '--exclude', 'media/',                // never overwrite uploaded media
    '--exclude', 'cgi-bin/',
    '--progress',
    `${config.distDir}/`,
    `${config.user}@${config.host}:${config.remotePath}/`,
  ]

  info(`rsync ${sshOpts.join(' ')}`)
  if (!isDryRun) {
    const result = spawnSync('rsync', sshOpts, { stdio: 'inherit' })
    if (result.status !== 0) { console.error('❌  rsync failed'); process.exit(1) }
  }
  ok('Files synced to cPanel')

  // 4. Notify API that deploy happened
  log('4/4 — Notifying CMS API…')
  if (!isDryRun) {
    try {
      await fetch(`${config.apiUrl}/api/v1/sites/${config.siteId}/deployed`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.apiToken}`,
        },
        body: JSON.stringify({ deployedAt: new Date().toISOString() }),
      })
    } catch {
      info('API notify failed (non-critical)')
    }
  }

  console.log(`
╔════════════════════════════════════════╗
║   ✅  Deploy complete!                 ║
║   https://${config.host.replace(/^www\./, '')}
╚════════════════════════════════════════╝
`)
}

/**
 * Fetch slot values from the CMS API and write them as TOKEN_* env vars
 * so Astro can bake the latest content at build time.
 */
async function fetchAndBakeSlots() {
  if (isDryRun) { info('Skipping API fetch in dry-run'); return }

  try {
    const res = await fetch(
      `${config.apiUrl}/api/v1/sites/${config.siteId}`,
      { headers: { 'Authorization': `Bearer ${config.apiToken}` } }
    )
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const site = await res.json()

    // Inject design tokens into process.env so Astro build picks them up
    const tokens = site.designTokens ?? {}
    for (const [key, value] of Object.entries(tokens)) {
      const envKey = `TOKEN_${key.replace(/([A-Z])/g, '_$1').toUpperCase()}`
      process.env[envKey] = String(value)
    }
    process.env['SITE_URL'] = site.domain ? `https://${site.domain}` : ''
    process.env['SITE_NAME'] = site.name ?? ''

    info(`Loaded ${Object.keys(tokens).length} design tokens`)
  } catch (err) {
    console.warn(`⚠️  Could not fetch from API: ${err.message}. Using .env defaults.`)
  }
}

main().catch((err) => { console.error(err); process.exit(1) })
