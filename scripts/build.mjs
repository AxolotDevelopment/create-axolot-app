import { execSync } from 'node:child_process';
import { cpSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const packageRoot = join(__dirname, '..');
const templateDir = join(packageRoot, 'template');
const sourceTemplateDir = join(packageRoot, '..', '..', 'apps', 'site-template');

console.log(' [CLI Build] Compiling TypeScript source...');
try {
  // Compile TS source files to dist/
  execSync('npx tsc', { cwd: packageRoot, stdio: 'inherit' });
} catch (err) {
  console.error('❌ [CLI Build] TypeScript compilation failed.');
  process.exit(1);
}

console.log(' [CLI Build] Syncing site-template...');

// 1. Clean previous template folder if exists
if (existsSync(templateDir)) {
  console.log('  Cleaning old template directory...');
  rmSync(templateDir, { recursive: true, force: true });
}

// Create new template folder
mkdirSync(templateDir, { recursive: true });

// 2. Copy site-template files
if (existsSync(sourceTemplateDir)) {
  console.log(`  Copying files from ${sourceTemplateDir} → ${templateDir}...`);
  
  // Using cpSync with a filter function to exclude node_modules, dist, etc.
  cpSync(sourceTemplateDir, templateDir, {
    recursive: true,
    filter: (src) => {
      const relative = src.replace(sourceTemplateDir, '');
      const pathParts = relative.split(/[/\\]/);
      
      // Exclude dependencies, builds, caches, and environment configurations
      if (
        pathParts.includes('node_modules') ||
        pathParts.includes('dist') ||
        pathParts.includes('.turbo') ||
        pathParts.includes('.env') ||
        pathParts.includes('.astro') ||
        pathParts.includes('pnpm-lock.yaml') ||
        pathParts.includes('package-lock.json') ||
        pathParts.includes('.git')
      ) {
        return false;
      }
      return true;
    }
  });
  
  console.log('✅ [CLI Build] Built successfully and template synced. 🚀');
} else {
  console.error(`❌ [CLI Build] Error: Source template directory not found at: ${sourceTemplateDir}`);
  process.exit(1);
}
