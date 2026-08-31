import { getStoredConfig, getClient } from './client';

export async function uploadImageToStorage(
  fileOrBlob: Blob | File,
  fileName: string
): Promise<{ url: string; key: string; error: string | null }> {
  const config = getStoredConfig();
  const bucketName = config.bucketName || 'exam-assets';
  const client = getClient();

  if (client) {
    try {
      const sanitizedName = `uploads/${Date.now()}_${fileName.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
      const { data, error } = await client.storage
        .from(bucketName)
        .upload(sanitizedName, fileOrBlob);

      if (error) throw error;
      return {
        url: data?.url || URL.createObjectURL(fileOrBlob),
        key: data?.key || sanitizedName,
        error: null,
      };
    } catch (err: any) {
      console.warn('Insforge Storage upload error, creating object URL fallback:', err);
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
