import { Request, Response } from "express";
import QRCode from "qrcode";
import { whatsappService } from "../services/whatsappweb.service.js";

export const getWhatsAppQrPage = async (req: Request, res: Response) => {
  try {
    const { isReady, qrCode } = whatsappService.getStatus();

    // 1. Already authenticated
    if (isReady) {
      return res.status(200).send(`
        <html>
          <body style="font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; background: #f0fdf4;">
            <div style="text-align: center; padding: 2rem; background: white; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
              <h2 style="color: #16a34a; margin-bottom: 8px;">✅ WhatsApp Connected</h2>
              <p style="color: #4b5563;">Your sender phone is linked and ready to send messages.</p>
            </div>
          </body>
        </html>
      `);
    }

    // 2. Client is still booting Puppeteer
    if (!qrCode) {
      return res.status(200).send(`
        <html>
          <head><meta http-equiv="refresh" content="3"></head>
          <body style="font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; background: #f8fafc;">
            <div style="text-align: center; padding: 2rem; background: white; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
              <h2 style="color: #334155;">⏳ Initializing WhatsApp...</h2>
              <p style="color: #64748b;">Generating QR code. This page refreshes automatically every 3 seconds.</p>
            </div>
          </body>
        </html>
      `);
    }

    // 3. Convert QR string to PNG Data URL and render HTML
    const qrImageDataUrl = await QRCode.toDataURL(qrCode, {
      width: 300,
      margin: 2,
    });

    return res.status(200).send(`
      <html>
        <head><meta http-equiv="refresh" content="10"></head>
        <body style="font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; background: #f8fafc;">
          <div style="text-align: center; padding: 2rem; background: white; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
            <h2 style="color: #0f172a; margin-bottom: 8px;">Scan WhatsApp QR Code</h2>
            <p style="color: #64748b; margin-bottom: 20px;">Open WhatsApp on your sender phone → <b>Linked Devices</b> → <b>Link a Device</b></p>
            <img src="${qrImageDataUrl}" alt="WhatsApp QR Code" style="border: 1px solid #e2e8f0; border-radius: 8px;" />
            <p style="color: #94a3b8; font-size: 12px; margin-top: 16px;">Auto-refreshing every 10 seconds...</p>
          </div>
        </body>
      </html>
    `);
  } catch (error) {
    console.error("Error generating QR HTML page:", error);
    return res.status(500).send("Failed to generate QR code page.");
  }
};
