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
