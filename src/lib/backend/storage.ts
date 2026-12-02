import { supabase, supabaseConfig } from '../supabase';

export async function uploadImageToStorage(
  fileOrBlob: Blob | File,
  fileName: string
): Promise<{ url: string; key: string; error: string | null }> {
  if (supabase) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData?.session?.user) {
        const sanitizedName = `uploads/${sessionData.session.user.id}/${Date.now()}_${fileName.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
        const bucket = supabaseConfig.storageBucket || 'exam-assets';
        const { data, error } = await supabase.storage
          .from(bucket)
          .upload(sanitizedName, fileOrBlob, {
            upsert: true,
            contentType: fileOrBlob.type || (fileName.toLowerCase().endsWith('.svg') ? 'image/svg+xml' : undefined),
          });

        if (!error && data?.path) {
          const { data: pub } = supabase.storage.from(bucket).getPublicUrl(data.path);
          return {
            url: pub?.publicUrl || URL.createObjectURL(fileOrBlob),
            key: data.path,
            error: null,
          };
        }
      }
    } catch (err) {
      console.warn('Supabase Storage upload error, creating local DataURL fallback:', err);
    }
  }

  // Fallback: Data URL or Object URL for local browser preview
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      resolve({
        url: reader.result as string,
        key: `local-${Date.now()}-${fileName}`,
        error: null,
      });
    };
    reader.onerror = () => {
      resolve({
        url: URL.createObjectURL(fileOrBlob),
        key: `blob-${Date.now()}`,
        error: null,
      });
    };
    reader.readAsDataURL(fileOrBlob);
  });
}
