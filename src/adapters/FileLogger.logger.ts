import { Logger } from '../port/Logger.ts';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOG_FILE = path.resolve(__dirname, '..', '..', 'logs', 'app.log');

export class FileLogger implements Logger {
  private readonly logStream: fs.WriteStream;

  constructor() {
    const logDir = path.dirname(LOG_FILE);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    this.logStream = fs.createWriteStream(LOG_FILE, { flags: 'a', encoding: 'utf-8' });
  }

  private write(level: string, message: string): void {
    const timestamp = new Date().toISOString();
    const logEntry = `[${level}] ${timestamp} - ${message}\n`;
    this.logStream.write(logEntry);
  }

  log(message: string): void {
    this.write('LOG', message);
  }

  error(message: string): void {
    this.write('ERROR', message);
  }

  warn(message: string): void {
    this.write('WARN', message);
  }

  info(message: string): void {
    this.write('INFO', message);
  }

  close(): void {
    this.logStream.end();
  }
}