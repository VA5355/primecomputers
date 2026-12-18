import { RequestHandler, Router } from "express";
import {
    checkoutOrderConfirmation,
  
} from "../controllers/email.controller.js";

import {
   sendserviceupdate  
} from "../controllers/serviceticket.controller.js";
import {
   sendserviceupdate  as sendservicewhatsappweb
} from "../controllers/whatsappweb.controller.js";
//import { requireSignin, isAdmin } from "../middlewares/auth.middleware.js";

import { requireSignin, isAuth, isAdmin } from "../middlewares/auth.middleware.js";
import formidable from "express-formidable";
import formidableMiddleware from 'express-formidable';
import path from "path";
import fs from "fs";
import { whatsappService ,  UploadedMultipartFile  } from "../services/whatsappweb.service.js";
import { getWhatsAppQrPage } from "../controllers/whatsappqr.controller.js";

// 1. Define target directory in the public folder
const uploadDir = path.join(process.cwd(), "public", "uploads", "servicetickets");

// 2. Ensure directory exists dynamically at server startup
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}
// 3. Formidable Configuration Options
const formidableOptions = {
    uploadDir: uploadDir,
    keepExtensions: true,
    maxFileSize: 5 * 1024 * 1024, // 5MB limit
        // IMPORTANT: Enable multiple files with the same field name.
    multiples: true,
};

function normalizeUploadedFiles(rawFiles: unknown): UploadedMultipartFile[] {
  if (!rawFiles) return [];
  const collected: UploadedMultipartFile[] = [];

  const pushEntry = (entry: unknown) => {
    if (!entry) return;
    if (Array.isArray(entry)) {
      entry.forEach(pushEntry);
    } else if (typeof entry === 'object') {
      collected.push(entry as UploadedMultipartFile);
    }
  };

  if (Array.isArray(rawFiles)) {
    rawFiles.forEach(pushEntry);
  } else if (typeof rawFiles === 'object') {
    Object.values(rawFiles as Record<string, unknown>).forEach(pushEntry);
  }

  return collected;
}

const sendWithAttachmentHandler: RequestHandler = async (req, res) => {
  try {
    const extReq = req as typeof req & {
      fields?: Record<string, unknown>;
      files?: Record<string, unknown>;
    };

    const phoneNumber = String(extReq.fields?.phoneNumber ?? '').trim();
    const message = String(
      extReq.fields?.message ?? extReq.fields?.caption ?? '',
    ).trim();

    if (!phoneNumber) {
      res.status(400).json({
        success: false,
        error: 'phoneNumber is required in multipart form fields.',
      });
      return;
    }

    const files = normalizeUploadedFiles(extReq.files);

    if (files.length === 0) {
      if (!message) {
        res.status(400).json({
          success: false,
          error: 'Provide at least one file attachment or a message.',
        });
        return;
      }
      const textResult = await whatsappService.sendMessage(phoneNumber, message);
      res.json({ success: true, data: [textResult] });
      return;
    }

    const sentResults = [];
    for (let i = 0; i < files.length; i++) {
      const result = await whatsappService.sendMessageWithAttachment(
        phoneNumber,
        files[i],
        {
          caption: i === 0 && message ? message : undefined,
          mediaUploadTimeoutMs: 180_000,
        },
      );
      sentResults.push(result);
    }

    res.json({
      success: true,
      count: sentResults.length,
      data: sentResults,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error?.message || 'Failed to send WhatsApp attachment.',
    });
  }
};
const router = Router();

// Product CRUD /product/create   '/send-service-update',
router.post("/service/send-service-update", /* formidable(formidableOptions),*/ sendserviceupdate);
router.post("/service/send-service-update-whatsappweb",/* formidable(formidableOptions),*/ sendservicewhatsappweb);
/*
router.post(
  '/send-with-attachment',
  formidableMiddleware(formidableOptions),
  async (req: Request, res: Response) => {
    try {
      const extReq = req as Request & {
        fields?: Record<string, unknown>;
        files?: Record<string, unknown>;
      };

      const phoneNumber = String(extReq.fields?.phoneNumber ?? '').trim();
      const message = String(
        extReq.fields?.message ?? extReq.fields?.caption ?? '',
      ).trim();

      if (!phoneNumber) {
        return res.status(400).json({
          success: false,
          error: 'phoneNumber is required in multipart form fields.',
        });
      }

      const files = normalizeUploadedFiles(extReq.files);

      if (files.length === 0) {
        if (!message) {
          return res.status(400).json({
            success: false,
            error: 'Provide at least one file attachment or a message.',
          });
        }
        const textResult = await whatsappService.sendMessage(phoneNumber, message);
        return res.json({ success: true, data: [textResult] });
      }

      const sentResults = [];
      for (let i = 0; i < files.length; i++) {
        const result = await whatsappService.sendMessageWithAttachment(
          phoneNumber,
          files[i],
          {
            caption: i === 0 && message ? message : undefined,
            mediaUploadTimeoutMs: 180_000,
          },
        );
        sentResults.push(result);
      }

      return res.json({
        success: true,
        count: sentResults.length,
        data: sentResults,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message || 'Failed to send WhatsApp attachment.',
      });
    }
  },
);
*/
router.post(
  '/service//send-servcice-whatsappweb-with-attachment',
  formidableMiddleware(formidableOptions) as unknown as RequestHandler,
  sendWithAttachmentHandler,
);

router.get('/whatsapp/status', (req, res) => {
  const status = whatsappService.getStatus();
  res.json(status); // Returns { isReady: boolean, qrCode: string | null }
});
router.post('/whatsapp/logout', async (req, res) => {
  await whatsappService.logout();
  res.status(200).json({ success: true, message: 'Logged out successfully' });
});
router.get("/whatsapp/qr", getWhatsAppQrPage);

// Public routes
//router.post("/email/send-email/:orderId/:clientTxnId", checkoutOrderConfirmation);
//router.get("/newsletter/unsubscribe/:token", unsubscribeNewsletter);

// Admin routes
//router.get("/newsletter/subscribers", requireSignin, isAdmin, getNewsletterSubscribers);

export default router;
