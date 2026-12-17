import { createClient, SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

export const SUPABASE_URL = process.env.SUPABASE_URL?.trim() || '';
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
  process.env.SUPABASE_ANON_KEY?.trim() ||
  '';
export const SUPABASE_SECRET_KEY =
  process.env.SUPABASE_SECRET_KEY?.trim() ||
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  '';
export const SUPABASE_STORAGE_BUCKET =
  process.env.SUPABASE_STORAGE_BUCKET?.trim() || 'goyal-assets';

// Backend client prefers the secret/service_role key for admin writes & RLS bypass;
// falls back to publishable key for read-only connectivity if secret key is not yet provided.
const activeKey = SUPABASE_SECRET_KEY || SUPABASE_PUBLISHABLE_KEY;

export const supabase: SupabaseClient | null =
  SUPABASE_URL && activeKey
    ? createClient(SUPABASE_URL, activeKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
    : null;

export const isSupabaseConfigured = Boolean(SUPABASE_URL && activeKey);
export const hasSupabaseSecretKey = Boolean(SUPABASE_URL && SUPABASE_SECRET_KEY);

/**
 * Uploads an image buffer (product photo, QR code, brand logo) to Supabase Storage.
 * Returns the public CDN URL if successful, or null if storage is unavailable.
 */
export async function uploadToSupabaseStorage(
  buffer: Buffer,
  filename: string,
  contentType: string
): Promise<string | null> {
  if (!supabase || !hasSupabaseSecretKey) {
    return null;
  }

  try {
    const objectPath = `uploads/${filename}`;
    const { error } = await supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .upload(objectPath, buffer, {
        contentType,
        upsert: true,
      });

    if (error) {
      console.error('Supabase Storage upload error:', error.message);
      return null;
    }

    const { data } = supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .getPublicUrl(objectPath);

    return data?.publicUrl || null;
  } catch (err: any) {
    console.error('Supabase Storage exception:', err?.message || err);
    return null;
  }
}
