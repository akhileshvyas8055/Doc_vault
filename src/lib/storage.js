import { createClient } from '@supabase/supabase-js';
import CryptoJS from 'crypto-js';
import path from 'path';

// Initialize Supabase client with service role key for server-side operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'documents';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'docvault-encryption-key-change-in-production';

// Ensure the bucket exists
let bucketChecked = false;
async function ensureBucket() {
  if (bucketChecked) return;
  try {
    const { data: buckets } = await supabase.storage.listBuckets();
    const exists = buckets?.some(b => b.name === BUCKET);
    if (!exists) {
      await supabase.storage.createBucket(BUCKET, {
        public: false,
        fileSizeLimit: 52428800, // 50MB
      });
    }
    bucketChecked = true;
  } catch (error) {
    console.error('Bucket check error:', error);
    bucketChecked = true; // Don't retry on error
  }
}

export async function uploadFile(fileBuffer, fileName, documentId) {
  await ensureBucket();
  const storagePath = `uploads/${documentId}/${fileName}`;

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, fileBuffer, {
      contentType: 'application/octet-stream',
      upsert: true,
    });

  if (error) {
    console.error('Upload error:', error);
    throw new Error(`Failed to upload file: ${error.message}`);
  }

  return storagePath;
}

export async function uploadVersionFile(fileBuffer, fileName, documentId, versionNumber) {
  await ensureBucket();
  const storagePath = `versions/${documentId}/v${versionNumber}/${fileName}`;

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, fileBuffer, {
      contentType: 'application/octet-stream',
      upsert: true,
    });

  if (error) {
    console.error('Version upload error:', error);
    throw new Error(`Failed to upload version: ${error.message}`);
  }

  return storagePath;
}

export async function getFile(filePath) {
  await ensureBucket();

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .download(filePath);

  if (error) {
    console.error('Download error:', error);
    return null;
  }

  // Convert Blob to Buffer
  const arrayBuffer = await data.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export async function deleteFile(filePath) {
  await ensureBucket();

  const { error } = await supabase.storage
    .from(BUCKET)
    .remove([filePath]);

  if (error) {
    console.error('Delete error:', error);
  }
}

export function encryptFile(buffer) {
  const base64 = buffer.toString('base64');
  const encrypted = CryptoJS.AES.encrypt(base64, ENCRYPTION_KEY).toString();
  return Buffer.from(encrypted, 'utf-8');
}

export function decryptFile(encryptedBuffer) {
  const encrypted = encryptedBuffer.toString('utf-8');
  const bytes = CryptoJS.AES.decrypt(encrypted, ENCRYPTION_KEY);
  const base64 = bytes.toString(CryptoJS.enc.Utf8);
  return Buffer.from(base64, 'base64');
}

export function getFileExtension(filename) {
  return path.extname(filename).toLowerCase();
}

export function getMimeType(filename) {
  const ext = getFileExtension(filename);
  const mimeTypes = {
    '.pdf': 'application/pdf',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xls': 'application/vnd.ms-excel',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.ppt': 'application/vnd.ms-powerpoint',
    '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    '.txt': 'text/plain',
    '.csv': 'text/csv',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.zip': 'application/zip',
    '.rar': 'application/x-rar-compressed',
    '.mp4': 'video/mp4',
    '.mp3': 'audio/mpeg',
    '.json': 'application/json',
    '.xml': 'application/xml',
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
  };
  return mimeTypes[ext] || 'application/octet-stream';
}
