import { Router } from "express";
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
import path from "path";
import fs from "fs";
import { whatsappService } from "../services/whatsappweb.service.js";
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


const router = Router();

// Product CRUD /product/create   '/send-service-update',
router.post("/service/send-service-update", /* formidable(formidableOptions),*/ sendserviceupdate);
router.post("/service/send-service-update-whatsappweb",/* formidable(formidableOptions),*/ sendservicewhatsappweb);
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
