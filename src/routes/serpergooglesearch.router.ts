/*import {
   sendserviceupdate  as sendservicewhatsappweb
} from "../controllers/serpergooglesearch.controller.js";*/
import {
   serperSearchService   
} from "../controllers/serpergooglesearch.controller.js";
//import { serperSearchService   } from "../services/serpergooglesearch.service.js";
import { RequestHandler, Router } from "express";

const router = Router();

router.get("/searchproduct/internet", serperSearchService);
//const { model } = await req.json();
export default router;