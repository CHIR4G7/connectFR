import { supabase } from './supabaseClient'

const BUCKET = 'resumes'

// Objects are stored under `${userId}/...` — the storage RLS policies in
// supabase/schema/0002_profile_matchmaking/03_resumes.sql require this
// exact layout (they check the first path segment against auth.uid()).
function buildStoragePath(userId, file) {
  return `${userId}/${Date.now()}-${file.name}`
}

export async function uploadResume(userId, file) {
  const path = buildStoragePath(userId, file)

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { upsert: false })

  if (uploadError) {
    throw new Error(uploadError.message || 'Unable to upload resume')
  }

  const { data, error } = await supabase
    .from('resumes')
    .insert({
      profile_id: userId,
      file_name: file.name,
      file_type: file.type || 'application/octet-stream',
      storage_path: path,
    })
    .select()
    .single()

  if (error) {
    // Best-effort cleanup so a failed DB insert doesn't leave an orphaned file.
    await supabase.storage.from(BUCKET).remove([path])
    throw new Error(error.message || 'Unable to save resume record')
  }

  return data
}

export async function getLatestResume(userId) {
  const { data, error } = await supabase
    .from('resumes')
    .select('*')
    .eq('profile_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    throw new Error(error.message || 'Unable to load resume')
  }

  return data
}

export async function deleteResume(resume) {
  const { error: storageError } = await supabase.storage.from(BUCKET).remove([resume.storage_path])
  if (storageError) {
    throw new Error(storageError.message || 'Unable to delete resume file')
  }

  const { error } = await supabase.from('resumes').delete().eq('id', resume.id)
  if (error) {
    throw new Error(error.message || 'Unable to delete resume record')
  }
}
