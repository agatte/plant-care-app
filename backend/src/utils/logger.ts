type LogLevel = 'debug' | 'info' | 'warn' | 'error';
type LogMeta = Record<string, unknown>;

const LOG_LEVELS: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };
const currentLevel = LOG_LEVELS[(process.env.LOG_LEVEL || 'info') as LogLevel] ?? LOG_LEVELS.info;
const isProd = process.env.NODE_ENV === 'production';

const COLORS: Record<string, string> = {
  debug: '\x1b[36m',
  info: '\x1b[32m',
  warn: '\x1b[33m',
  error: '\x1b[31m',
  reset: '\x1b[0m',
};

function formatMessage(level: LogLevel, message: string, meta?: LogMeta): string {
  if (isProd) {
    const entry: Record<string, unknown> = { timestamp: new Date().toISOString(), level, message };
    if (meta && Object.keys(meta).length > 0) {
      Object.assign(entry, meta);
    }
    return JSON.stringify(entry);
  }

  const time = new Date().toLocaleTimeString();
  const color = COLORS[level] || COLORS.reset;
  const prefix = `${color}[${time}] ${level.toUpperCase()}${COLORS.reset}`;
  if (meta && Object.keys(meta).length > 0) {
    return `${prefix} ${message} ${JSON.stringify(meta)}`;
  }
  return `${prefix} ${message}`;
}

function log(level: LogLevel, message: string, meta?: LogMeta): void {
  if (LOG_LEVELS[level] < currentLevel) return;
  const formatted = formatMessage(level, message, meta);
  const stream = level === 'error' ? console.error : console.log;
  stream(formatted);
}

export const logger = {
  debug: (message: string, meta?: LogMeta) => log('debug', message, meta),
  info: (message: string, meta?: LogMeta) => log('info', message, meta),
  warn: (message: string, meta?: LogMeta) => log('warn', message, meta),
  error: (message: string, meta?: LogMeta) => log('error', message, meta),
};
