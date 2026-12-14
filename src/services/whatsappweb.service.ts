import pkg, { Client, ClientOptions, Message } from 'whatsapp-web.js';
import qrcode from 'qrcode-terminal';
import { Logger } from '../utils/logger.js';

const { Client: WhatsAppClient, LocalAuth } = pkg;
const logger = new Logger('WhatsAppService');

class WhatsAppService {
  private client: Client;
  private isReady: boolean = false;
  private latestQr: string | null = null;
  private initError: string | null = null;
  private isInitializing: boolean = false;

  constructor() {
    const clientOptions: ClientOptions = {
      authStrategy: new LocalAuth({ clientId: 'service-ticket-bot' }),
      puppeteer: {
        headless: true,
        // Use system Chromium if installed via apt/Dockerfile, otherwise Puppeteer's bundled browser
        executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--single-process',
          '--disable-gpu',
        ],
      },
    };

    this.client = new WhatsAppClient(clientOptions);
    this.registerEvents();
  }

  private registerEvents(): void {
    this.client.on('qr', (qr: string) => {
      this.latestQr = qr;
      this.isReady = false;
      this.initError = null;
      logger.info('New QR code generated!');
      qrcode.generate(qr, { small: true });
    });

    this.client.on('authenticated', () => {
      this.latestQr = null;
      this.initError = null;
      logger.info('WhatsApp client authenticated successfully.');
    });

    this.client.on('auth_failure', (msg: string) => {
      this.isReady = false;
      this.initError = `Auth failure: ${msg}`;
      logger.error(this.initError);
    });

    this.client.on('ready', () => {
      this.isReady = true;
      this.latestQr = null;
      this.initError = null;
      logger.info('WhatsApp client is READY!');
    });

    this.client.on('disconnected', (reason: string) => {
      this.isReady = false;
      this.initError = `Disconnected: ${reason}`;
      logger.warn(this.initError);
    });
  }

  // Call this ONCE when your Express app starts
  public async initialize(): Promise<void> {
    if (this.isInitializing || this.isReady) return;
    this.isInitializing = true;
    this.initError = null;

    try {
      logger.info('Starting WhatsApp client...');
      await this.client.initialize();
    } catch (error: any) {
      this.initError = error?.message || 'Unknown Puppeteer initialization error';
      logger.error('Failed to initialize WhatsApp client', error as Error);
    } finally {
      this.isInitializing = false;
    }
  }

  public getStatus() {
    return {
      isReady: this.isReady,
      qrCode: this.latestQr,
      error: this.initError, // Exposes exact Render/Chromium crash reason
    };
  }

  // Call this inside your controller for every request
  public async sendMessage(phoneNumber: string, text: string): Promise<Message> {
    if (!this.isReady) {
      throw new Error('WhatsApp client is not ready yet. Please scan the QR code on the server.');
    }

    // Format number: remove '+', spaces, or dashes, and append '@c.us'
    // Note: Ensure country code is included (e.g., '919876543210' for India)
    const sanitizedNumber = phoneNumber.replace(/\D/g, '');
    const chatId = `${sanitizedNumber}@c.us`;

    // Verify number is registered on WhatsApp before sending
    const isRegistered = await this.client.isRegisteredUser(chatId);
    if (!isRegistered) {
      throw new Error(`The phone number ${phoneNumber} is not registered on WhatsApp.`);
    }

    return await this.client.sendMessage(chatId, text);
  }

  public async destroy(): Promise<void> {
    await this.client.destroy();
  }
}

// Export a single shared instance (Singleton)
export const whatsappService = new WhatsAppService();
