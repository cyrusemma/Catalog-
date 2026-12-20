import { compressImage } from './imageOptimization'
import { extensionForMime, validateImageFile } from './productValidation'
import { supabase } from './supabase'

/** Checks, shrinks and uploads a picture for a shop, and returns its public address. */
export async function uploadStoreImage(file: File, folder: string): Promise<string> {
  const problem = validateImageFile(file)
  if (problem) throw new Error(problem)
  const small = await compressImage(file)
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensionForMime(small.type) || 'webp'}`
  const { error } = await supabase.storage.from('product-images').upload(path, small, { cacheControl: '31536000', upsert: false, contentType: small.type })
  if (error) throw error
  return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl
}
