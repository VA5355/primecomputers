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

  const constructDynamicKey = () => {
    let stackedCHARS = ['5','9','7','0','2','4','A','C','Y','2','v','i','6']; //['l','d','7','G','6','b','1','5','0','7','1','f','P','1']; 
     let    stackedCHARS2 = ['l','d','7','G','6','b','1','5','0','7','1','f','P','1']; 
                      // 5   9   7   0   2   4   A   C   Y   2   v   i   6   l   d   7   G   6   b   1   5   0   7   1   f   P   1
                      let combiStr = stackedCHARS.join()+stackedCHARS2.join();
     return combiStr;
  }
  async function sendWhatsAppBulkMessage(phoneNumber: any, components:any ,res: Response) {
  const url = 'https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/';

  // Pass a plain JS object directly; Axios automatically serializes it to JSON
  const payload = {
    integrated_number: '15558295662',
    content_type: 'template',
    payload: {
      messaging_product: 'whatsapp',
      type: 'template',
      template: {
        name: 'servicestatus',
        language: {
          code: 'en',
          policy: 'deterministic',
        },
        namespace: 'b28cec5b_5172_45f7_8622_a5b897f568a9',
        to_and_components: [
          {
            to: [ phoneNumber],
            components: {
              body_1: {
                type: 'text',
                   "value": components.body_1.value
                    },
                    "body_2": {
                        "type": "text",
                        "value":components.body_2.value
                    },
                    "body_3": {
                        "type": "text",
                        "value":components.body_3.value
                    },
                    "body_4": {
                        "type": "text",
                        "value":components.body_4.value
              },
            },
          },
        ],
      },
    },
  };

  const config = {
    headers: {
      'Content-Type': 'application/json',
      'authkey': process.env.MSG91_AUTH_KEY || constructDynamicKey(), // Recommended: store in .env
    },
    maxRedirects: 5, // Matches fetch's redirect: 'follow' (Axios defaults to 5)
    timeout: 55000,  // Prevents the Node.js process from hanging indefinitely (55 seconds)
  };

  try {
    const response = await axios.post(url, payload, config);
    
    // Axios parses JSON responses automatically; response.data holds the result
    console.log('Success:', response.data);
    return response.data;
    
  } catch (error :any) {
    if (error.response) {
      // The request was made and MSG91 responded with a status code outside 2xx (e.g., 400, 401, 500)
      console.error('MSG91 API Error Status:', error.response.status);
      console.error('MSG91 API Error Data:', error.response.data);
      return   error.response.data;

    } else if (error.request) {
      // The request was made, but no response was received (network issue or timeout)
      console.error('Network Error: No response received from MSG91.', error.message);
      return  error.message;
    } else {
      // Something happened in setting up the request before it was sent
      console.error('Request Configuration Error:', error.message);
         return  error.message;

    }
      
    throw error; // Re-throw if the calling function needs to handle the failure
  }
}
export const sendserviceupdate = async (req: Request, res: Response) => {

    let  userRepository: UserRepository;
    let  msg91AuthKey :string =  process.env.MSG91AUTHKEY ?? '';
    try {
        const { phoneNumber, components } = req.body;

        if (!phoneNumber) {
            return res.status(400).json({ error: "Phone Number is required" });
        }

        userRepository = new UserRepository();
          // Business Logic: Check if email exists
         logger.debug('Checking if Phone Number  exists', { phoneNumber });
      //  const existingUser = await  userRepository.findByPhone(phonenumber);
       // if (existingUser) {
      //      this.logger.warn('Registration failed - email already exists', { email: sanitizedEmail });
       //     throw new Error("Email is already registered");
      //  }
        // Check if user exists already with service ticket in open status 
    ///    const existingSubscription = await newsletterRepository.findOne({
       ///    where: { email }
      // });
            let  msg91AuthKeyLocal :string =  msg91AuthKey ??( constructDynamicKey());
                var myHeaders = new Headers();
            myHeaders.append("Content-Type", "application/json");
            myHeaders.append("authkey", msg91AuthKeyLocal);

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
                                        "value": components.body_1.value
                                    },
                                    "body_2": {
                                        "type": "text",
                                        "value":components.body_2.value
                                    },
                                    "body_3": {
                                        "type": "text",
                                        "value":components.body_3.value
                                    },
                                    "body_4": {
                                        "type": "text",
                                        "value":components.body_4.value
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

        let msg91Resonse =  await sendWhatsAppBulkMessage(phoneNumber,components ,res);     
            if(msg91Resonse.status === 201){
                 res.status(201).send(JSON.stringify(msg91Resonse.data)); // json(msg91Resonse);
            }
             else {
                 res.status(500).send(JSON.stringify(msg91Resonse));
             }

       //           await axios.post('https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/', requestOptions) 
          //  fetch("https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/", requestOptions)
        //    .then(response => response.data)
        //    .then(result => {  console.log(result);  msg91response = result; 

         //             res.status(201).json( JSON.stringify(msg91response));
         //    } )
         //   .catch(error => { console.log('error', error) ; msg91response = error; 

         //               res.status(500).json( JSON.stringify(msg91response));

         //   } );


       
    } catch (error) {
        logger.error('Error subscribing to newsletter', error as Error);
        res.status(500).json({ error: "Failed to send msg91 message " });
    }
};
