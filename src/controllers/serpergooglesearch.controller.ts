import { Request, Response } from "express";

import { AppDataSource } from "../database/data-source.js";
import { Newsletter } from "../entities/newsletter.entity.js";
import { Logger } from "../utils/logger.js";
import pkg, { ClientOptions, Message } from 'whatsapp-web.js';
import qrcode from 'qrcode-terminal';
import path from "path";
import fs from "fs";
import { emailService } from "../services/email.service.js";
import axios from 'axios';
import crypto from "crypto";
import { OrderRepository } from "../repositories/order.repository.js";
import { ProductService } from "../services/product.service.js";
import { UserRepository } from "../repositories/user.repository.js";
import { hasGroupStatusWrapper } from "@whiskeysockets/baileys";
import { ServiceTicketFollowupDtoInsert } from "../types/index.js";
const logger = new Logger('ServiceTicketController');
// Dependency Injection: Single service instance
const productService = new ProductService();
const orderRepository = new OrderRepository();
const newsletterRepository = AppDataSource.getRepository(Newsletter);

///Solution 1: Define an Interface (Recommended)

//Giving TypeScript an explicit shape for the Wikipedia API response fixes the type error and adds autocomplete.
interface WikiPage {
  original?: {
    source: string;
  };
  extract?: string;
}

interface WikiResponse {
  query?: {
    pages?: Record<string, WikiPage>;
  };
}

 const constructDynamicKey = () => {
    // String comma separated  c,1,4,1,8,3,4,a,9,2,6,e,9,5,9,0,7,a,d,d,d,3,2,9,a,2,c,5,0,2,5,a,d,b,8,0,5,a,7,9
    // String comma separated  'c','1','4','1','8','3','4','a','9','2','6','e','9','5','9','0','7','a','d','d','d','3','2','9','a','2','c','5','0','2','5','a','d','b','8','0','5','a','7','9'
    let stackedCHARS = ['c','1','4','1','8','3','4','a','9','2','6','e','9','5','9','0','7','a','d','d']; //['l','d','7','G','6','b','1','5','0','7','1','f','P','1']; 
     let    stackedCHARS2 = ['d','3','2','9','a','2','c','5','0','2','5','a','d','b','8','0','5','a','7','9']; 
                      // 5   9   7   0   2   4   A   C   Y   2   v   i   6   l   d   7   G   6   b   1   5   0   7   1   f   P   1
                    //  let combiStr = stackedCHARS.join()+stackedCHARS2.join();  // --->  "c,1,4,1,8,3,4,a,9,2
                     let combiStr = stackedCHARS.join("") + stackedCHARS2.join("");  // 
     return combiStr;
  }
 const SERPER_API_KEY = process.env.SERPER_API_KEY || constructDynamicKey();
let data = JSON.stringify({
  "q": "apple inc",
    "gl": "in",
    "type": "images",
    "engine": "google",
    "num": 10
});
let config = {
  method: 'post',
  maxBodyLength: Infinity,
  url: 'https://google.serper.dev/images',
  headers: { 
    'X-API-KEY':SERPER_API_KEY ,        // Recommended: store in .env;
    'Content-Type': 'application/json'
  },
  data : data
};
let cacheResponseData :any ={};
let cacheRquestData :any ={};
async function makeRequest(currentConfig :any )  {
  try {
    
    if(currentConfig.data !== config.data)
    { 
       if( cacheRquestData !==undefined && cacheRquestData  !==null &&  cacheRquestData  !== currentConfig.data ) { 
          console.log(" makeRequest : axios request being constructed  " );
           console.log(" new search query "+currentConfig.data );
             const response = await axios.request(currentConfig);
              cacheRquestData = currentConfig.data;
              config.data = currentConfig.data;
             cacheResponseData = response.data;
              console.log(JSON.stringify(response.data));
       } 
       else {
          // if (currentConfig.data !== undefined )
           console.log(" cacheRquestData conatains the search query "+currentConfig.data );
           console.log(" cacheResponseData  sending  "+cacheResponseData.data );
           if(cacheResponseData.data ===undefined){
             const jsonPath = path.join(__dirname, 'cacheResponse.json');
             const jsonPathW = path.join(__dirname, 'cacheResponseImages.json');    
                if (fs.existsSync(jsonPath)) {
                  cacheResponseData = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
                }
                else if (jsonPathW){
                    cacheResponseData = JSON.parse(fs.readFileSync(jsonPathW, 'utf-8'));
                }
           }
       }
    }
  //  const response = await axios.request(config);
    cacheRquestData = currentConfig.data;
 
   // cacheResponseData = response.data;
   
  }
  catch (error) {
    console.log(' makeRequest '+ JSON.stringify(error));

  }
     return cacheResponseData;
} 
   //async function serperSearchService(searchText: any, typeOfSearch:any ,res: Response) {
 export  async function serperSearchService(req: Request, res: Response , ) {
        // searchText can be any text
        // typeOfSearch i.e. IMAGES , VIDEO 
        //searchText: any, typeOfSearch:any ,res: Response

    try { 
         //const { inputquery  } = req.params;
         const { model } = await  req.body; // req.json();

    if (!model || model.trim() === '') {
      return  res.status(400).send("Laptop model is required.");  // NextResponse.json({ error: 'Laptop model is required' }, { status: 400 });
    }
        const query = `${model}`;
       let newConfig = Object.assign({}, config);

        newConfig.data=  JSON.stringify({   "q": query ,  "gl": "in",    "type": "images",    "engine": "google",    "num": 10 });
         console.log("serperSearchService RECEIVED  the search query "+query);  
         console.log("serperSearchService REQUEST CONFIG for IAMGES for  the search query " + query  +"  \n  "+JSON.stringify(newConfig));  

    // Option A: Using Serper.dev (Fast Google Search + Image API)
    // Get a free API key at https://serper.dev
   // Recommended: store in .env;

    if (SERPER_API_KEY) {
      const [searchRes, imageRes] = await Promise.all([
          // 'https://serper.dev
        fetch('https://google.serper.dev/search', {
          method: 'POST',
          headers: {
            'X-API-KEY': SERPER_API_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ q: query, "gl": "in" ,  num: 2 }),
        }),
        makeRequest(config),
        /*fetch('https://serper.dev', {
          method: 'POST',
          headers: {
            'X-API-KEY': SERPER_API_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ q: query, num: 2 }),
        }),*/
       /* fetch('https://serper.dev', {
          method: 'POST',
          headers: {
            'X-API-KEY': SERPER_API_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ q: `${model} laptop transparent OR white background`, num: 1 }),
        }),*/
      ]);

      const searchData = await searchRes.json();
      const imageData = await imageRes.json();

      const description =
        searchData.knowledgeGraph?.description ||
        searchData.organic?.[0]?.snippet ||
        `Specifications and overview for ${model}.`;

      const imageUrl =
        imageData.images?.[0]?.imageUrl ||
        'https://unsplash.com';

      // CHECK API data avaialbe or else wikis data requested 
       if(searchData !==undefined && ( searchData.knowledgeGraph !== undefined || searchData.organic?.[0]?.snippet  !==undefined) 
           &&   (imageData !==undefined  && ( imageData.images  !== undefined  &&  imageData.images.length > 0))) {

             console.log(" DATA exisits fot  the search query "+query);
       }
       else {
           console.log(" Either description or images partly exisits fot  the search query "+query);
       }
       return  res.status(201).json({   model,
        image: imageUrl,
        description,});
    
      
      /*NextResponse.json({
        model,
        image: imageUrl,
        description,
      });*/
    }
    else { 
       console.log(" SERPER_API_KEY could not be IDENTIFIED  ---- Heading for Wikipedia API  the search query "+query);
    }
    // https://en.wikipedia.org/w/api.php?action=query&prop=extracts   https://wikipedia.org
    // Option B: Free Fallback (No API Key required - uses Wikipedia API)
    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages&exintro=1&explaintext=1&piprop=original&generator=search&gsrsearch=${encodeURIComponent(
      model
    )}&gsrlimit=1`;

    const wikiRes = await fetch(wikiUrl);
    const wikiData = await wikiRes.json();
    // const wikiData = (await wikiRes.json()) as WikiResponse;
    const pages = wikiData.query?.pages;
    //const firstPage = pages ? Object.values(pages)[0] : null;
    //Solution 1: Define an Interface (Recommended)
   //  const firstPage: WikiPage | undefined = pages                 ? Object.values(pages)[0]                : undefined;
    
    /**
     
    {
    "batchcomplete": "",
    "continue": {
        "gsroffset": 10,
        "continue": "gsroffset||"
    },
    "query": {
        "pages": {
            "18978754": {
                "pageid": 18978754,
                "ns": 0,
                "title": "Apple",
                "index": 1,
                "extract": "An apple is the round, edible fruit of an apple tree (Malus spp.). Fruit trees of the orchard or domestic apple (Malus domestica), the most widely grown in the genus, are cultivated worldwide. The tree originated in Central Asia, where its wild ancestor, Malus sieversii, is still found. Apples have been grown for thousands of years in Eurasia before they were introduced to the Americas by European colonists. Apples have cultural significance in many mythologies (including Norse and Greek) and religions (such as Christianity in Europe).\nApples grown from seeds tend to be very different from those of their parents, and the resultant fruit frequently lacks desired characteristics. For commercial purposes, including botanical evaluation, apple cultivars are propagated by clonal grafting onto rootstocks. Apple trees grown without rootstocks tend to be larger and much slower to fruit after planting. Rootstocks are used to control the speed of growth and the size of the resulting tree, allowing for easier harvesting.\nThere are more than 7,500 cultivars of apples. Different cultivars are bred for various tastes and uses, including cooking, eating raw, and cider or apple juice production. Trees and fruit are prone to fungal, bacterial, and pest problems, which can be controlled by a number of organic and non-organic means. In 2010, the fruit's genome was sequenced as part of research on disease control and selective breeding in apple production.",
                "original": {
                    "source": "https://upload.wikimedia.org/wikipedia/commons/a/a6/Pink_lady_and_cross_section.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
                    "width": 2800,
                    "height": 950
                }
            },
 
     
     */

    // Solution 2: Quick Type Assertion
   const firstPage = (pages ? Object.values(pages)[0] : null) as any;
        // CHECK API data avaialbe or else wikis data requested 
     let firstPageImageSource  =  firstPage?.original?.source
     let firstPageExtract =  firstPage?.extract?.slice(0, 180);
       if(firstPageImageSource !==undefined && ( firstPageExtract  !== undefined || firstPageExtract  !==undefined) )
         //  &&   (imageData !==undefined  && ( imageData.images  !== undefined  &&  imageData.images.length > 0))) 
         {

             console.log(" wikiData DATA exisits fot  the search query "+query);
        }
         else {
            console.log(" wikiData  Either description or images partly exisits fot  the search query "+query);
        }


    return   res.json({
      model,
      image:
        firstPage?.original?.source ||
        'https://unsplash.com',
      description:
        firstPage?.extract?.slice(0, 180) + '...' ||
        `Business-class portable laptop configuration for ${model}.`,
    }); /* NextResponse.json({
      model,
      image:
        firstPage?.original?.source ||
        'https://unsplash.com',
      description:
        firstPage?.extract?.slice(0, 180) + '...' ||
        `Business-class portable laptop configuration for ${model}.`,
    });*/




    }
    catch(er:any){
         console.error("Error searcing  https://google.serper.dev/search  https://google.serper.dev/images  https://en.wikipedia.org/w/api.php?action=query&prop=extracts  :  ", er );
         return res.status(500).send("Failed to search.");
    }


   } 

async function fetchWithAxiosFallback(url: string, payload: object, axiosConfig: any) {
  try {

      const requestInit: RequestInit = {
              method: 'POST',
              headers: {
                'X-API-KEY': SERPER_API_KEY,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(payload),
            };
        const req = new Request(url, requestInit);
        console.log('fetchWithAxiosFallback constructed Request Outgoing POST:' );    
        console.log('Outgoing POST:', {
          method: req.method,
          url: req.url,
          headers: {
            'Content-Type': req.headers.get('Content-Type'),
            'X-API-KEY': req.headers.get('X-API-KEY') ? '***REDACTED***' : null,
          },
          body: requestInit.body, // exact JSON string being transmitted
        });      
    const res = await fetch(req);
    // const res = await fetch(url, {
    //   method: 'POST',
    //   headers: {
    //     'X-API-KEY': SERPER_API_KEY,
    //     'Content-Type': 'application/json',
    //   },
    //   body: JSON.stringify(payload),
    // });

    if (!res.ok) throw new Error(`Fetch HTTP ${res.status}`);
    return await res.json(); // Returns parsed JSON object
  } catch (fetchErr) {
    console.warn(`Fetch failed for ${url}, falling back to makeRequest (Axios)...`);
    cacheRquestData = config.data;
    const axiosRes = await makeRequest(axiosConfig);
    return axiosRes.data; // Also returns parsed JSON object
  }
}

/**  We hit the url as https://primebackend-sz0b.onrender.com/api/searchproduct/internet?inputquery=%27DELL%20LATITUDE%27
      const { inputquery  } = req.params;
      const model = inputquery;

      always get the response as     Laptop model is required.

      The fault is that your handler reads req.params.inputquery, whereas your URL sends inputquery as a query string parameter (?inputquery=%27DELL%20LATITUDE%27),
       which Express puts on req.query, not req.params.

    Why inputquery Is Missing
       1. req.params only contains named URL path segments (for example, /internet/:inputquery).
       2. req.query contains everything after ? in the URL, so for /api/searchproduct/internet?inputquery=%27DELL%20LATITUDE%27, req.query.inputquery 
          is "'DELL LATITUDE'" and req.params.inputquery is undefined.

    Also notice your URL has encoded single quotes (%27DELL%20LATITUDE%27), so you will likely want to strip surrounding quotes after reading it.
 */

/**
  * Searches product/media results via Serper using a GET query parameter.
 *
 * @param req - Express request containing `query.inputquery` (or fallback `params.inputquery`) and optional search-type query flags.
 * @param res - Express response used to send status codes (`400`, `500`) or the serialized Serper JSON payload.
 * @returns Promise<void | Response<any, Record<string, any>>> Resolves after sending the HTTP response (400 text error on missing query, or JSON search results).
 */
 export  async function serperSearchServiceGet(req: Request, res: Response , ) {
        // searchText can be any text
        // typeOfSearch i.e. IMAGES , VIDEO 
        //searchText: any, typeOfSearch:any ,res: Response

    try { 
         const rawQuery = req.query.inputquery ?? req.params.inputquery;
       const inputquery =
         typeof rawQuery === 'string'
        ? rawQuery.trim().replace(/^['"]+|['"]+$/g, '')
        : '';
        //   const { model } = await  req.body; // req.json();
          const model = inputquery;
    if (!inputquery || inputquery.trim() === '') {
      return  res.status(400).send("Laptop model is required.");  // NextResponse.json({ error: 'Laptop model is required' }, { status: 400 });
    }
        const query = `${inputquery}`;
       let newConfig = Object.assign({}, config);

        newConfig.data=  JSON.stringify({   "q": query ,  "gl": "in",    "type": "images",    "engine": "google",    "num": 10 });
         console.log("serperSearchServiceGet RECEIVED  the search query "+query);  
         console.log("serperSearchServiceGet REQUEST CONFIG for IAMGES for  the search query " + query  +"  \n  "+JSON.stringify(newConfig));  

    // Option A: Using Serper.dev (Fast Google Search + Image API)
    // Get a free API key at https://serper.dev
   // Recommended: store in .env;
      const searchConfig = {
          method: 'post',
          maxBodyLength: Infinity,
          url: 'https://google.serper.dev/search',
          headers: {
            'X-API-KEY': SERPER_API_KEY,
            'Content-Type': 'application/json',
          },
          data: JSON.stringify({ q: query, gl: 'in', num: 2 }),  ///   {   "q": query ,  "gl": "in",    "type": "images",    "engine": "google",    "num": 10 }
        };

        const imageConfig = {
          method: 'post',
          maxBodyLength: Infinity,
          url: 'https://google.serper.dev/images',
          headers: {
            'X-API-KEY': SERPER_API_KEY,
            'Content-Type': 'application/json',
          },
          data: JSON.stringify({  "q": query ,  "gl": "in",    "type": "images",    "engine": "google",    "num": 5 }),  // { q: query, gl: 'in', num: 5 }  {  "q": query ,  "gl": "in",    "type": "images",    "engine": "google",    "num": 5 }
        };

      const wikiConfig = {
        method: 'get',
        url: `https://wikipedia.org{encodeURIComponent(query)}`,
        headers: {
          // Required so Wikimedia does not block Render.com IP addresses
          'User-Agent': 'PrimeBackendLaptopFinder/1.0 (https://onrender.com; support@yourdomain.com)',
          'Accept': 'application/json',
        },
      };
    if (SERPER_API_KEY) { 
      
      
      /*fetch('https://serper.dev', {
          method: 'POST',
          headers: {
            'X-API-KEY': SERPER_API_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ q: query, num: 2 }),
        }),*/
       /* fetch('https://serper.dev', {
          method: 'POST',
          headers: {
            'X-API-KEY': SERPER_API_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ q: `${model} laptop transparent OR white background`, num: 1 }),
        }),*/
    /*  const [searchRes, imageRes] = await Promise.all([
          // 'https://serper.dev
        fetch('https://google.serper.dev/search', {
          method: 'POST',
          headers: {
            'X-API-KEY': SERPER_API_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ q: query, "gl": "in" ,  num: 2 }),
        }),
        makeRequest(config),
     
      ]); */ 
      // Usage: Both return the exact same parsed JSON structure
      // const [searchData, imageData] = await Promise.all([
      //  // fetchWithAxiosFallback('https://google.serper.dev/search', { q: query, gl: 'in', num: 2 }, searchConfig),
      //   fetchWithAxiosFallback('https://google.serper.dev/search', {   "q": query ,  "gl": "in",    "type": "images",    "engine": "google",    "num": 10 }, searchConfig),
      //   fetchWithAxiosFallback('https://google.serper.dev/images', { q: query, gl: 'in',  "type": "images",    "engine": "google",   num: 5 }, imageConfig),
      // ]);
      const imageRes = await  makeRequest(imageConfig);

     const rawImages = Array.isArray(imageRes?.images) ? imageRes.images : []; 
     // const searchData = await searchRes.json();
     // const imageData = await imageRes.json();
        if (rawImages.length === 0) {
          return res.status(404).json({
            query,
            items: [],
            message: `No images found for ${query}`,
          });
        }
     // Transform each entry into { id, image, title, description }
      const formattedItems = rawImages.map((entry: any, index: number) => ({
        id: `${Date.now()}-${entry.position ?? index + 1}`,
        image: entry.imageUrl || entry.thumbnailUrl || '',
        title: entry.title || `${query} - Option ${index + 1}`,
        description:
          entry.description ||
          `Source: ${entry.source || entry.domain || 'Web'} — Verified product view for ${query}.`,
      }));
      // CHECK API data avaialbe or else wikis data requested 
      //  if(searchData !==undefined && ( searchData.knowledgeGraph !== undefined || searchData.organic?.[0]?.snippet  !==undefined) 
      //      &&   (imageData !==undefined  && ( imageData.images  !== undefined  &&  imageData.images.length > 0))) {

      //        console.log(" DATA exisits fot  the search query "+query);
      //  }
      //  else {
      //      console.log(" Either description or images partly exisits fot  the search query "+query);
      //  }

      //         // 2. Safely extract description and image using optional chaining (?.)
      // const description =
      //   searchData?.knowledgeGraph?.description ||
      //   searchData?.organic?.[0]?.snippet ||
      //   `Specifications and overview for ${model}.`;
        const description =`Specifications and overview for ${model}.`;

      // const imageUrl =
      //   imageData?.images?.[0]?.imageUrl ||
      //   searchData?.knowledgeGraph?.imageUrl ||
      //   'https://placehold.co';

      // 3. Safe availability check
      // if (
      //   (searchData?.knowledgeGraph || searchData?.organic?.[0]?.snippet) &&
      //   imageData?.images?.length > 0
      // ) {
      //   console.log('DATA exists for the search query ' + query);
      // } else {
      //   console.log('Either description or images partly exists for the search query ' + query);
      // }
      return res.status(200).json({
        query,
        count: formattedItems.length,
        items: formattedItems,
      });
      //  return  res.status(201).json({   model,
      //   image: imageUrl,
      //   description,});
    
      
      /*NextResponse.json({
        model,
        image: imageUrl,
        description,
      });*/
    }
    else { 
       console.log(" SERPER_API_KEY could not be IDENTIFIED  ---- Heading for Wikipedia API  the search query "+query);
    }
    // https://en.wikipedia.org/w/api.php?action=query&prop=extracts   https://wikipedia.org
    // Option B: Free Fallback (No API Key required - uses Wikipedia API)
    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages&exintro=1&explaintext=1&piprop=original&generator=search&gsrsearch=${encodeURIComponent(
      model
    )}&gsrlimit=1`;

    const wikiRes = await fetch(wikiUrl);
    const wikiData = await wikiRes.json();
    // const wikiData = (await wikiRes.json()) as WikiResponse;
    const pages = wikiData.query?.pages;
    //const firstPage = pages ? Object.values(pages)[0] : null;
    //Solution 1: Define an Interface (Recommended)
   //  const firstPage: WikiPage | undefined = pages                 ? Object.values(pages)[0]                : undefined;
    
    /**
     
    {
    "batchcomplete": "",
    "continue": {
        "gsroffset": 10,
        "continue": "gsroffset||"
    },
    "query": {
        "pages": {
            "18978754": {
                "pageid": 18978754,
                "ns": 0,
                "title": "Apple",
                "index": 1,
                "extract": "An apple is the round, edible fruit of an apple tree (Malus spp.). Fruit trees of the orchard or domestic apple (Malus domestica), the most widely grown in the genus, are cultivated worldwide. The tree originated in Central Asia, where its wild ancestor, Malus sieversii, is still found. Apples have been grown for thousands of years in Eurasia before they were introduced to the Americas by European colonists. Apples have cultural significance in many mythologies (including Norse and Greek) and religions (such as Christianity in Europe).\nApples grown from seeds tend to be very different from those of their parents, and the resultant fruit frequently lacks desired characteristics. For commercial purposes, including botanical evaluation, apple cultivars are propagated by clonal grafting onto rootstocks. Apple trees grown without rootstocks tend to be larger and much slower to fruit after planting. Rootstocks are used to control the speed of growth and the size of the resulting tree, allowing for easier harvesting.\nThere are more than 7,500 cultivars of apples. Different cultivars are bred for various tastes and uses, including cooking, eating raw, and cider or apple juice production. Trees and fruit are prone to fungal, bacterial, and pest problems, which can be controlled by a number of organic and non-organic means. In 2010, the fruit's genome was sequenced as part of research on disease control and selective breeding in apple production.",
                "original": {
                    "source": "https://upload.wikimedia.org/wikipedia/commons/a/a6/Pink_lady_and_cross_section.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=original",
                    "width": 2800,
                    "height": 950
                }
            },
 
     
     */

    // Solution 2: Quick Type Assertion
   const firstPage = (pages ? Object.values(pages)[0] : null) as any;
        // CHECK API data avaialbe or else wikis data requested 
     let firstPageImageSource  =  firstPage?.original?.source
     let firstPageExtract =  firstPage?.extract?.slice(0, 180);
       if(firstPageImageSource !==undefined && ( firstPageExtract  !== undefined || firstPageExtract  !==undefined) )
         //  &&   (imageData !==undefined  && ( imageData.images  !== undefined  &&  imageData.images.length > 0))) 
         {

             console.log(" wikiData DATA exisits fot  the search query "+query);
        }
         else {
            console.log(" wikiData  Either description or images partly exisits fot  the search query "+query);
        }


    return   res.json({
      model,
      image:
        firstPage?.original?.source ||
        'https://unsplash.com',
      description:
        firstPage?.extract?.slice(0, 180) + '...' ||
        `Business-class portable laptop configuration for ${model}.`,
    }); /* NextResponse.json({
      model,
      image:
        firstPage?.original?.source ||
        'https://unsplash.com',
      description:
        firstPage?.extract?.slice(0, 180) + '...' ||
        `Business-class portable laptop configuration for ${model}.`,
    });*/




    }
    catch(er:any){
         console.error("Error searcing  https://google.serper.dev/search  https://google.serper.dev/images  https://en.wikipedia.org/w/api.php?action=query&prop=extracts  :  ", er );
         return res.status(500).send("Failed to search.");
    }


   } 
