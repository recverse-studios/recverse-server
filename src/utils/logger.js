/**
 * RecVerse Server Logger
 * Centralized logging with categories, levels, and console output
 */

const LOG_LEVELS = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const CURRENT_LEVEL = LOG_LEVELS[process.env.LOG_LEVEL?.toLowerCase()] ?? LOG_LEVELS.info;

const COLORS = {
  debug: '\x1b[36m', // cyan
  info: '\x1b[32m',  // green
  warn: '\x1b[33m',  // yellow
  error: '\x1b[31m', // red
  reset: '\x1b[0m',
};

function formatMessage(level, category, message, meta = {}) {
  const timestamp = new Date().toISOString();
  const pid = process.pid;
  const levelStr = level.toUpperCase().padEnd(5);
  const catStr = category ? `[${category}]` : '';
  const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
  return `${timestamp} ${levelStr} [PID:${pid}] ${catStr} ${message}${metaStr}`;
}

function writeLog(level, category, message, meta = {}) {
  if (LOG_LEVELS[level] < CURRENT_LEVEL) return;

  const formatted = formatMessage(level, category, message, meta);
  
  // Console output
  if (process.env.LOG_CONSOLE !== 'false') {
    const color = COLORS[level] || '';
    console.log(`${color}${formatted}${COLORS.reset}`);
  }

  // File output could be added here if needed
}

const logger = {
  debug: (category, message, meta) => writeLog('debug', category, message, meta),
  info: (category, message, meta) => writeLog('info', category, message, meta),
  warn: (category, message, meta) => writeLog('warn', category, message, meta),
  error: (category, message, meta) => writeLog('error', category, message, meta),
  
  db: (message, meta) => writeLog('info', 'DB', message, meta),
  auth: (message, meta) => writeLog('info', 'AUTH', message, meta),
  ns: (message, meta) => writeLog('info', 'NS', message, meta),
  http: (message) => writeLog('info', 'HTTP', message),
  startup: (message) => writeLog('info', 'STARTUP', message),
  shutdown: (message) => writeLog('info', 'SHUTDOWN', message),
};

export default logger;