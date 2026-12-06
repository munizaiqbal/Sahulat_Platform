import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(backendDir, '..');
const frontendDir = path.join(rootDir, 'frontend');

const children = [];
let memoryMongoServer = null;

function hasConfiguredEnvUri() {
  if (process.env.MONGODB_URI && process.env.MONGODB_URI.trim()) {
    return true;
  }
  const envPath = path.join(backendDir, '.env');
  if (!fs.existsSync(envPath)) return false;
  const content = fs.readFileSync(envPath, 'utf8');
  return /^MONGODB_URI\s*=\s*["']?mongodb/m.test(content);
}

function startProcess(label, command, args, cwd, extraEnv = {}) {
  const proc = spawn(command, args, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
  proc.on('exit', (code) => {
    if (code !== 0 && code !== null) {
      console.error(`[${label}] exited with code ${code}`);
    }
  });
  children.push(proc);
  return proc;
}

async function bootstrap() {
  const extraBackendEnv = {};

  if (!hasConfiguredEnvUri()) {
    console.log(
      '[Sahulat Preview] MONGODB_URI not set; starting local MongoMemoryServer and seeding demo data...'
    );
    const requireFromBackend = createRequire(path.join(backendDir, 'package.json'));
    const { MongoMemoryServer } = requireFromBackend('mongodb-memory-server');
    memoryMongoServer = await MongoMemoryServer.create();
    const memUri = memoryMongoServer.getUri();

    extraBackendEnv.MONGODB_URI = memUri;
    if (!process.env.JWT_SECRET) {
      extraBackendEnv.JWT_SECRET = 'sahulat-local-preview-jwt-secret-2026';
    }
    if (!process.env.ADMIN_INVITE_CODE) {
      extraBackendEnv.ADMIN_INVITE_CODE = 'SAHULAT-ADMIN-2026';
    }

    execFileSync(process.execPath, ['scripts/seed.js'], {
      cwd: backendDir,
      stdio: 'inherit',
      env: { ...process.env, ...extraBackendEnv },
    });
  }

  const backendPort = process.env.PORT_BACKEND || '5000';
  startProcess('backend', 'node', ['index.js'], backendDir, {
    PORT: backendPort,
    ALLOW_AISTUDIO_PREVIEWS: 'true',
    ...extraBackendEnv,
  });

  startProcess(
    'frontend',
    'npx',
    ['vite', '--port=3000', '--host=0.0.0.0'],
    frontendDir,
    {
      VITE_DEV_PROXY_TARGET: `http://127.0.0.1:${backendPort}`,
    }
  );
}

async function shutdown() {
  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  }
  if (memoryMongoServer) {
    try {
      await memoryMongoServer.stop();
    } catch {
      // ignore shutdown error
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

bootstrap().catch((err) => {
  console.error('[Sahulat Preview] Failed to start:', err);
  process.exit(1);
});
