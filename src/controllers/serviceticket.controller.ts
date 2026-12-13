import { Request, Response } from "express";

import { AppDataSource } from "../database/data-source.js";
import { Newsletter } from "../entities/newsletter.entity.js";
import { Logger } from "../utils/logger.js";
import { emailService } from "../services/email.service.js";
import axios from 'axios';
import crypto from "crypto";
import { OrderRepository } from "../repositories/order.repository.js";
import { ProductService } from "../services/product.service.js";
import { UserRepository } from "../repositories/user.repository.js";
const logger = new Logger('ServiceTicketController');
// Dependency Injection: Single service instance
const productService = new ProductService();
const orderRepository = new OrderRepository();
const newsletterRepository = AppDataSource.getRepository(Newsletter);

  
export const sendserviceupdate = async (req: Request, res: Response) => {

    let  userRepository: UserRepository;
    let  msg91AuthKey :string =  process.env.MSG91AUTHKEY ?? '';
    try {
        const { phonenumber, name } = req.body;

        if (!phonenumber) {
            return res.status(400).json({ error: "Phone Number is required" });
        }

        userRepository = new UserRepository();
          // Business Logic: Check if email exists
         logger.debug('Checking if Phone Number  exists', { phonenumber });
      //  const existingUser = await  userRepository.findByPhone(phonenumber);
       // if (existingUser) {
      //      this.logger.warn('Registration failed - email already exists', { email: sanitizedEmail });
       //     throw new Error("Email is already registered");
      //  }
        // Check if user exists already with service ticket in open status 
    ///    const existingSubscription = await newsletterRepository.findOne({
       ///    where: { email }
      // });

                var myHeaders = new Headers();
            myHeaders.append("Content-Type", "application/json");
            myHeaders.append("authkey", msg91AuthKey);

            var raw = JSON.stringify({
                "integrated_number": "15558295662",
                "content_type": "template",
                "payload": {
                    "messaging_product": "whatsapp",
                    "type": "template",
                    "template": {
                        "name": "servicestatus",
                        "language": {
                            "code": "en",
                            "policy": "deterministic"
                        },
                        "namespace": "b28cec5b_5172_45f7_8622_a5b897f568a9",
                        "to_and_components": [
                            {
                                "to": [
                                    "<list_of_phone_numbers>"
                                ],
                                "components": {
                                    "body_1": {
                                        "type": "text",
                                        "value": "value1"
                                    },
                                    "body_2": {
                                        "type": "text",
                                        "value": "value1"
                                    },
                                    "body_3": {
                                        "type": "text",
                                        "value": "value1"
                                    },
                                    "body_4": {
                                        "type": "text",
                                        "value": "value1"
                                    }
                                }
                            }
                        ]
                    }
                }
            });
       let msg91response :any = undefined;
            var requestOptions = {
            method: 'POST',
            headers: myHeaders,
            body: raw,
            redirect: 'follow'
            };
                   await axios.post('https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/', requestOptions) 
          //  fetch("https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/", requestOptions)
            .then(response => response.data)
            .then(result => {  console.log(result);  msg91response = result; 

                      res.status(201).json( JSON.stringify(msg91response));
             } )
            .catch(error => { console.log('error', error) ; msg91response = error; 

                        res.status(500).json( JSON.stringify(msg91response));

            } );


       
    } catch (error) {
        logger.error('Error subscribing to newsletter', error as Error);
        res.status(500).json({ error: "Failed to send msg91 message " });
    }
};