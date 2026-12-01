import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { firebaseStorage, firebaseAuth } from '../firebase';

export async function uploadImageToStorage(
  fileOrBlob: Blob | File,
  fileName: string
): Promise<{ url: string; key: string; error: string | null }> {
  if (firebaseStorage && firebaseAuth?.currentUser) {
    try {
      const sanitizedName = `uploads/${firebaseAuth.currentUser.uid}/${Date.now()}_${fileName.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
      const storageRef = ref(firebaseStorage, sanitizedName);
      await uploadBytes(storageRef, fileOrBlob);
      const url = await getDownloadURL(storageRef);
      return {
        url,
        key: sanitizedName,
        error: null,
      };
    } catch (err) {
      console.warn('Firebase Storage upload error, creating local DataURL fallback:', err);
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
