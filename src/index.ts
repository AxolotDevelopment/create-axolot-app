#!/usr/bin/env node
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { cpSync, writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, basename } from 'node:path';

// ANSI terminal colors for styling
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  magenta: '\x1b[35m'
};

async function run() {
  console.log(`\n${colors.bright}${colors.cyan} Axolot CMS — Project Generator${colors.reset}`);
  console.log(`${colors.dim}Create a new Astro project connected to your AI-native CMS in seconds.\n${colors.reset}`);

  const rl = createInterface({ input, output });

  try {
    // 1. Prompt for project directory name
    const rawTargetDir = await rl.question(`${colors.bright}? Project directory name: ${colors.reset}${colors.dim}(default: ./axolot-astro-site)${colors.reset} `);
    const targetDir = (rawTargetDir.trim() || 'axolot-astro-site');
    const targetPath = join(process.cwd(), targetDir);

    if (existsSync(targetPath)) {
      console.log(`\n${colors.red}Error: Target directory "${targetDir}" already exists.${colors.reset}`);
      console.log(`Please choose another name or delete the folder and try again.\n`);
      rl.close();
      return;
    }

    // 2. Prompt for Site ID (UUID)
    let siteId = '';
    while (!siteId) {
      const inputId = await rl.question(`${colors.bright}? Enter your Axolot Site ID (UUID):${colors.reset} `);
      const trimmed = inputId.trim();
      // Basic UUID validation
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (uuidRegex.test(trimmed)) {
        siteId = trimmed;
      } else {
        console.log(`${colors.yellow}⚠️  Please enter a valid UUID (e.g., c18812c0-398a-43fd-b626-ece414716ed4).${colors.reset}`);
      }
    }

    // 3. Prompt for API Key
    let apiToken = '';
    while (!apiToken) {
      const inputToken = await rl.question(`${colors.bright}? Enter your Axolot API Token (API Key):${colors.reset} `);
      const trimmed = inputToken.trim();
      if (trimmed.length > 5) {
        apiToken = trimmed;
      } else {
        console.log(`${colors.yellow}⚠️  Please enter a valid API Token.${colors.reset}`);
      }
    }

    rl.close();

    console.log(`\n${colors.cyan}🚀 Scaffolding project in: ${targetPath}...${colors.reset}`);

    // 4. Resolve template directory path relative to the compiled file
    const currentFile = fileURLToPath(import.meta.url);
    const currentDir = dirname(currentFile);
    const templateDir = join(currentDir, '..', 'template');

    if (!existsSync(templateDir)) {
      throw new Error(`Template directory not found at: ${templateDir}. Please run build first.`);
    }

    // Create target directory
    mkdirSync(targetPath, { recursive: true });

    // Copy template files recursively
    cpSync(templateDir, targetPath, { recursive: true });

    // 5. Rewrite target package.json
    const packageJsonPath = join(targetPath, 'package.json');
    if (existsSync(packageJsonPath)) {
      const pkgContent = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      pkgContent.name = basename(targetPath).toLowerCase().replace(/[^a-z0-9-]/g, '-');
      pkgContent.version = '0.1.0';
      
      // Update @axolot-ai/sdk from workspace dependency to NPM package version
      if (pkgContent.dependencies && pkgContent.dependencies['@axolot-ai/sdk']) {
        pkgContent.dependencies['@axolot-ai/sdk'] = '^0.0.2';
      }
      
      writeFileSync(packageJsonPath, JSON.stringify(pkgContent, null, 2), 'utf-8');
    }

    // 6. Write custom .env file
    const envPath = join(targetPath, '.env');
    const envContent = `#  Axolot CMS Project Configurations
AXOLOT_SITE_ID="${siteId}"
AXOLOT_API_TOKEN="${apiToken}"
AXOLOT_API_URL="https://api.axolotcms.com"
AXOLOT_TUNNEL_HOST="tn.axolotcms.com"
`;
    writeFileSync(envPath, envContent, 'utf-8');

    // 7. Success output
    console.log(`\n${colors.green}✨ Project successfully initialized!${colors.reset}\n`);
    console.log(`${colors.bright}Next steps:${colors.reset}`);
    console.log(`  cd ${targetDir}`);
    console.log(`  npm install  ${colors.dim}(or pnpm install)${colors.reset}`);
    console.log(`  npm run dev  ${colors.dim}(to start local server & WebSocket tunnel)${colors.reset}\n`);
    console.log(`${colors.magenta} Connect Cursor or Claude Desktop to this workspace using @axolot-ai/mcp-server to design with AI!${colors.reset}\n`);

  } catch (err: any) {
    console.error(`\n${colors.red}Error: ${err.message}${colors.reset}\n`);
    process.exit(1);
  }
}

run();
