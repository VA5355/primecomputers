// src/types/index.ts

// Using interfaces instead of types for several reasons:
// 1. Interfaces are extendable and can be merged (declaration merging)
// 2. Better for object-oriented patterns and class implementations
// 3. More performant for TypeScript compiler with large codebases
// 4. Better error messages and IDE support
// 5. Industry standard for defining object shapes in TypeScript
// 6. Can be implemented by classes (e.g., class User implements IUser)
// 7. Better compatibility with TypeORM entities which use class-based approach
// 8. Interfaces support inheritance with 'extends' keyword for cleaner syntax
// 9. Better support for generic constraints and conditional types
// 10. Interfaces can define function signatures and indexable types more intuitively
// 11. Better refactoring support in IDEs (rename, extract interface, etc.)
// 12. Interfaces are open-ended, allowing augmentation from different modules
// 13. Better compatibility with third-party libraries and frameworks
// 14. Clearer intent when defining contracts for objects vs union/intersection types


export interface IUser {
    id: string;
    name: string;
    email: string;
    password: string;
    address?: string;
    role: number;
    orders?: IOrder[];
    createdAt: Date;
    updatedAt: Date;
}

export interface ICategory {
    id: string;
    name: string;
    slug: string;
    products?: IProduct[];
}

export interface IProduct {
    id: string;
    name: string;
    slug: string;
    description: string;
    price: number;
    quantity: number;
    sold: number;
    photoPath?: string; // Changed from Buffer to file path
    photoContentType?: string;
    shipping: boolean;
    category: ICategory;
    categoryId: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface IOrder {
    id: string;
    products: IProduct[];
    payment?: any; // JSON object for payment details
    buyer: IUser;
    buyerId: string;
    status: OrderStatus;
    createdAt: Date;
    updatedAt: Date;
}

export enum OrderStatus {
    NOT_PROCESSED = "Not processed",
    PROCESSING = "Processing",
    SHIPPED = "Shipped",
    DELIVERED = "Delivered",
    CANCELLED = "Cancelled"
}

export interface ServiceTicketFollwUpstDtoOld {
    name: string;
    description: string;
    price: number;
    quantity: number;
    categoryId: string;
    shipping: boolean;

    business_id  : string; // uuid not null,
  store_id : string; //uuid not null,
  id: string; // text not null,
  bill_id : string; //text not null,
  follow_up_date : string; //text not null,
  note : string; //text not null,
  synced_at : number ; //timestamp with time zone not null default now(),
}
// Full database row shape (what you get back on SELECT)
export interface ServiceTicketFollowupDto {
  business_id: string; // uuid
  store_id: string;    // uuid
  id: string;
  bill_id: string;
  follow_up_date: string;
  note: string;
  synced_at: string;   // ISO timestamp returned by Postgres/Supabase
  customer_name: string;
  phonenumber : number ; 
}

// Insert payload shape (makes synced_at optional since it has `default now()`)
export type ServiceTicketFollowupDtoInsert = Omit<ServiceTicketFollowupDto, 'synced_at'> & {
  synced_at?: string | Date;
};

// Example usage:
const newFollowup: ServiceTicketFollowupDtoInsert = {
  business_id: '93567504-0ed1-4c49-8418-f3dc84dd4ee3', // '550e8400-e29b-41d4-a716-446655440000',
  store_id: '5b1bf290-43eb-4cff-8850-b309bef2490b' , //'7c9e6679-7425-40de-944b-e07fc1f90ae7',
  id: 'fu_001',
  bill_id: 'bill_1024',
  follow_up_date: '2026-12-20',
  note: 'Customer requested callback in the afternoon',
  // Option A: Pass an ISO string (especially useful when syncing from offline SQLite)
  synced_at: new Date().toISOString(),
   customer_name: 'Mahadev Laptop Customer',
  phonenumber : 8856009136 
  // Option B: Omit `synced_at` completely to let Postgres `now()` populate it
};


// DTOs (Data Transfer Objects) - Industry standard for API requests
export interface CreateUserDto {
    name: string;
    email: string;
    password: string;
    address?: string;
}

export interface CreateProductDto {
    name: string;
    description: string;
    price: number;
    quantity: number;
    categoryId: string;
    shipping: boolean;
}

export interface CreateCategoryDto {
    name: string;
    slug: string;
}



export  interface ParsedFormidableFile {
    filepath: string;
    originalFilename: string | null;
    mimetype: string | null;
    size: number;
}

export interface ProductUploadFiles {
    photo?: ParsedFormidableFile | ParsedFormidableFile[];
}

export interface ProductUploadFields {
    name?: string | string[];
    description?: string | string[];
    price?: string | string[];
    category?: string | string[];
    quantity?: string | string[];
    shipping?: string | string[];
}
// 1. Define a compatibility type for different Formidable versions.

export interface FormidableFileCompat {
    filepath?: string;
    originalFilename?: string | null;
    mimetype?: string | null;

    // Older Formidable properties.
    path?: string;
    name?: string | null;
    type?: string | null;

    size: number;
}
// --- Interfaces ---


export type NotificationChannel = 'whatsapp' | 'email' | 'sms';


export interface ServiceUpdateRequestBody {
  customerName: string;
  phone?: string;
  email?: string;
  message: string;
  channel: NotificationChannel;
}


export interface UploadedFileMeta {
  name: string;
  url: string;
}
