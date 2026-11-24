/**
 * CakeAI Port Guard - Safe Port Cleaner
 * Frees ONLY the target port (default 3000) without touching any other service
 * (such as 9router on port 20128, databases, etc.)
 * Works across Windows, macOS, and Linux.
 */
const { execSync } = require('child_process');

const targetPort = process.argv[2] || '3000';

function getPidsListeningOnPort(port) {
  const isWin = process.platform === 'win32';
  const pids = new Set();

  try {
    if (isWin) {
      // Query active TCP connections on Windows
      const output = execSync('netstat -ano -p tcp', { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
      const lines = output.split('\n');

      for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        // Format: TCP  [Local Address]  [Foreign Address]  [State]  [PID]
        if (parts.length >= 5 && parts[0] === 'TCP') {
          const localAddr = parts[1];
          const state = parts[3];
          const pid = parts[4];

          // Match exact port (e.g., 0.0.0.0:3000, 127.0.0.1:3000, [::]:3000)
          if (localAddr.endsWith(`:${port}`) && state === 'LISTENING') {
            const parsedPid = parseInt(pid, 10);
            if (!isNaN(parsedPid) && parsedPid > 0 && parsedPid !== process.pid) {
              pids.add(parsedPid);
            }
          }
        }
      }
    } else {
      // macOS / Linux
      const output = execSync(`lsof -ti tcp:${port}`, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
      for (const line of output.split('\n')) {
        const parsedPid = parseInt(line.trim(), 10);
        if (!isNaN(parsedPid) && parsedPid > 0 && parsedPid !== process.pid) {
          pids.add(parsedPid);
        }
      }
    }
  } catch (err) {
    // Port might be free or tool returned non-zero (normal when empty)
  }

  return Array.from(pids);
}

function freePort(port) {
  const pids = getPidsListeningOnPort(port);

  if (pids.length === 0) {
    return;
  }

  console.log(`[CakeAI Port Guard] Port ${port} is occupied by PID(s): ${pids.join(', ')}. Gracefully releasing...`);

  for (const pid of pids) {
    try {
      if (process.platform === 'win32') {
        execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
      } else {
        execSync(`kill -9 ${pid}`, { stdio: 'ignore' });
      }
      console.log(`[CakeAI Port Guard] ✓ Successfully freed PID ${pid} on port ${port}.`);
    } catch (err) {
      // Process might have terminated already
    }
  }
}

try {
  freePort(targetPort);
} catch (e) {
  // Never fail the build or dev startup
}
