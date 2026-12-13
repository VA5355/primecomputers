import pkg, { Client, ClientOptions, Message } from 'whatsapp-web.js';
import qrcode from 'qrcode-terminal';
import { Logger } from '../utils/logger.js';

const { Client: WhatsAppClient, LocalAuth } = pkg;
const logger = new Logger('WhatsAppService');

class WhatsAppService {
  private client: Client;
  private isReady: boolean = false;
  private latestQr: string | null = null;

  constructor() {
    const clientOptions: ClientOptions = {
      authStrategy: new LocalAuth({ clientId: 'service-ticket-bot' }),
    //   puppeteer: {
    //     headless: true,
    //     args: ['--no-sandbox', '--disable-setuid-sandbox'],
    //   },
        puppeteer: {
          headless: true,
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--no-zygote',
            '--single-process'
          ],
        }
    };

    this.client = new WhatsAppClient(clientOptions);
    this.registerEvents();
  }

  private registerEvents(): void {
    this.client.on('qr', (qr: string) => {
      this.latestQr = qr;
      this.isReady = false;
      logger.info('New QR code generated. Scan it to authenticate:');
      qrcode.generate(qr, { small: true });
    });

    this.client.on('authenticated', () => {
      this.latestQr = null;
      logger.info('WhatsApp client authenticated successfully.');
    });

    this.client.on('auth_failure', (msg: string) => {
      this.isReady = false;
      logger.error(`WhatsApp authentication failed: ${msg}`);
    });

    this.client.on('ready', () => {
      this.isReady = true;
      this.latestQr = null;
      logger.info('WhatsApp client is READY to send messages!');
    });

    this.client.on('disconnected', (reason: string) => {
      this.isReady = false;
      logger.warn(`WhatsApp client disconnected: ${reason}`);
    });
  }

  // Call this ONCE when your Express app starts
  public async initialize(): Promise<void> {
    try {
      logger.info('Starting WhatsApp client...');
      await this.client.initialize();
    } catch (error) {
      logger.error('Failed to initialize WhatsApp client', error as Error);
    }
  }

  public getStatus() {
    return {
      isReady: this.isReady,
      qrCode: this.latestQr, // Can be sent to an admin frontend if needed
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
