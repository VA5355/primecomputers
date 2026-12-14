import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  WASocket,
  fetchLatestBaileysVersion,
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import qrcode from 'qrcode-terminal';
import pino from 'pino';
import fs from 'fs';
import { Logger } from '../utils/logger.js';

const logger = new Logger('WhatsAppService');

class WhatsAppService {
  private sock: WASocket | null = null;
  private isReady: boolean = false;
  private latestQr: string | null = null;
  private initError: string | null = null;
  private isInitializing: boolean = false;

  public async initialize(): Promise<void> {
    if (this.isInitializing || this.isReady) return;
    this.isInitializing = true;
    this.initError = null;

    try {
      logger.info('Starting browserless WhatsApp WebSocket client...');

      // Stores session keys locally (same concept as LocalAuth)
      const { state, saveCreds } = await useMultiFileAuthState('./.baileys_auth');
      const { version } = await fetchLatestBaileysVersion();

      this.sock = makeWASocket({
        version,
        auth: state,
        printQRInTerminal: false,
        logger: pino({ level: 'silent' }) as any, // Suppress verbose Baileys internal logs
        browser: ['PrimeBackend', 'Windows', '10.0'],
      });

      // Save updated credentials whenever WhatsApp refreshes keys
      this.sock.ev.on('creds.update', saveCreds);

      // Connection & QR lifecycle events
      this.sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          this.latestQr = qr;
          this.isReady = false;
          this.initError = null;
          logger.info('New QR code generated via WebSocket!');
          qrcode.generate(qr, { small: true });
        }

        if (connection === 'open') {
          this.isReady = true;
          this.latestQr = null;
          this.initError = null;
          this.isInitializing = false;
          logger.info('WhatsApp WebSocket client is READY!');
        }

        if (connection === 'close') {
          this.isReady = false;
          this.isInitializing = false;

          const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
          const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

          this.initError = `Connection closed (code: ${statusCode})`;
          logger.warn(`${this.initError}. Reconnecting: ${shouldReconnect}`);

          if (shouldReconnect) {
            setTimeout(() => this.initialize(), 3000);
          } else {
            this.latestQr = null;
            logger.error('WhatsApp logged out. Delete .baileys_auth to scan a new QR.');
          }
        }
      });
    } catch (error: any) {
      this.isInitializing = false;
      this.initError = error?.message || 'Failed to start WhatsApp WebSocket';
      logger.error('WhatsApp initialization error', error as Error);
    }
  }

  public getStatus() {
    return {
      isReady: this.isReady,
      qrCode: this.latestQr,
      error: this.initError,
    };
  }
  // Add inside WhatsAppService class:
  public async logout(): Promise<void> {
    try {
      if (this.sock) {
        await this.sock.logout();
        this.sock.end(undefined);
        this.sock = null;
      }
    } catch (err) {
      logger.warn('Socket logout cleanup warning:', err as Error);
    } finally {
      this.isReady = false;
      this.latestQr = null;
      this.isInitializing = false;

      // Delete saved auth folder so a new QR code is generated
      if (fs.existsSync('./.baileys_auth')) {
        fs.rmSync('./.baileys_auth', { recursive: true, force: true });
      }

      // Re-initialize to prepare fresh QR code for next login
      setTimeout(() => this.initialize(), 1000);
    }
  }

  public async sendMessage(phoneNumber: string, text: string) {
    if (!this.isReady || !this.sock) {
      throw new Error('WhatsApp client is not ready yet. Please scan the QR code.');
    }

    // Format number: digits only + '@s.whatsapp.net' (Baileys JID format)
    const sanitizedNumber = phoneNumber.replace(/\D/g, '');
    const jid = `${sanitizedNumber}@s.whatsapp.net`;

    // Verify number exists on WhatsApp
    const results = await this.sock.onWhatsApp(jid);
    const exists = results && results.length > 0 && results[0]?.exists;
    if (!exists) {
      throw new Error(`The phone number ${phoneNumber} is not registered on WhatsApp.`);
    }

    const sentMsg = await this.sock.sendMessage(jid, { text });
    return {
      id: { _serialized: sentMsg?.key?.id || '' },
      timestamp: Math.floor(Date.now() / 1000),
    };
  }

  public async destroy(): Promise<void> {
    if (this.sock) {
      this.sock.end(undefined);
      this.sock = null;
    }
  }
}

export const whatsappService = new WhatsAppService();
