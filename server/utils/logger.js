const formatMessage = (level, message, details) => ({
  level,
  message,
  ...(details ? { details } : {}),
  timestamp: new Date().toISOString(),
});

export const logger = {
  info(message, details) {
    console.info(JSON.stringify(formatMessage('info', message, details)));
  },
  warn(message, details) {
    console.warn(JSON.stringify(formatMessage('warn', message, details)));
  },
  error(message, details) {
    console.error(JSON.stringify(formatMessage('error', message, details)));
  },
};
