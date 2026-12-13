
interface ParsedFormidableFile {
    filepath: string;
    originalFilename: string | null;
    mimetype: string | null;
    size: number;
}

interface ProductUploadFiles {
    photo?: ParsedFormidableFile | ParsedFormidableFile[];
}

interface ProductUploadFields {
    name?: string | string[];
    description?: string | string[];
    price?: string | string[];
    category?: string | string[];
    quantity?: string | string[];
    shipping?: string | string[];
}
// 1. Define a compatibility type for different Formidable versions.

interface FormidableFileCompat {
    filepath?: string;
    originalFilename?: string | null;
    mimetype?: string | null;

    // Older Formidable properties.
    path?: string;
    name?: string | null;
    type?: string | null;

    size: number;
}
