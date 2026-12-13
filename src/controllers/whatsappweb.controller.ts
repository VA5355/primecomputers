import { Request, Response } from "express";
import { AppDataSource } from "../database/data-source.js";
import { Newsletter } from "../entities/newsletter.entity.js";
import { Logger } from "../utils/logger.js";
import { OrderRepository } from "../repositories/order.repository.js";
import { ProductService } from "../services/product.service.js";
import { UserRepository } from "../repositories/user.repository.js";
import { whatsappService } from "../services/whatsappweb.service.js";

const logger = new Logger('ServiceTicketController');
const productService = new ProductService();
const orderRepository = new OrderRepository();
const newsletterRepository = AppDataSource.getRepository(Newsletter);

export const sendserviceupdate = async (req: Request, res: Response) => {
  try {
    const { phoneNumber, message, components } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({ error: "Phone Number is required" });
    }
    let messageTemplate = ` Hello ${components.body_1.value},
                            Your order ${components.body_2.value} is now in ${components.body_3.value} for further updates report at ${components.body_4.value}.
                            
                            See you soon!`
    // Format your message text (fallback if you pass components or a direct message string)
    const textToSend = messageTemplate || `Service Update: Please visit ${JSON.stringify(components.body_4.value)}`;

    logger.debug('Sending WhatsApp service update', { phoneNumber });

    // Send using the already-initialized singleton service
    const sentMessage = await whatsappService.sendMessage(phoneNumber, textToSend);

    return res.status(200).json({
      success: true,
      messageId: sentMessage.id._serialized,
      timestamp: sentMessage.timestamp,
    });

  } catch (error: any) {
    logger.error('Error sending WhatsApp service update', error as Error);

    // Handle specific operational errors cleanly
    if (error.message?.includes('not ready')) {
      return res.status(503).json({ 
        error: "WhatsApp service is initializing or awaiting QR scan. Try again shortly." 
      });
    }

    if (error.message?.includes('not registered')) {
      return res.status(404).json({ error: error.message });
    }

    return res.status(500).json({ 
      error: "Failed to send WhatsApp message",
      details: error.message 
    });
  }
};
