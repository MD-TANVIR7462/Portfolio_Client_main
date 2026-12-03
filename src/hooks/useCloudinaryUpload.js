import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { useGetUploadSignatureMutation } from '@/redux/api/apiSlice';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_PREFIX = 'image/';

/**
 * Custom hook to securely upload images to Cloudinary via backend-signed credentials.
 */
export const useCloudinaryUpload = (defaultFolder = 'portfolio') => {
  const [getUploadSignature] = useGetUploadSignatureMutation();
  const [isUploading, setIsUploading] = useState(false);

  const validateImageFile = (file) => {
    if (!file) {
      throw new Error('No file selected.');
    }
    const isSvg = file.name?.toLowerCase().endsWith('.svg');
    const isIco = file.name?.toLowerCase().endsWith('.ico');
    if (!file.type?.startsWith(ALLOWED_MIME_PREFIX) && !isSvg && !isIco) {
      throw new Error('Please select a valid image file (PNG, JPG, WEBP, SVG, GIF, ICO).');
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new Error('Image size must be 10 MB or less.');
    }
  };

  const uploadSingleFile = useCallback(
    async (file, folder = defaultFolder) => {
      validateImageFile(file);

      const sigRes = await getUploadSignature({ folder }).unwrap();
      const { signature, timestamp, cloudName, apiKey, folder: resolvedFolder } =
        sigRes?.data || {};

      if (!signature || !cloudName || !apiKey) {
        throw new Error('Could not obtain Cloudinary upload signature.');
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', apiKey);
      formData.append('timestamp', String(timestamp));
      formData.append('signature', signature);
      formData.append('folder', resolvedFolder);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: 'POST',
          body: formData,
        }
      );

      const data = await response.json();
      if (!response.ok || data?.error) {
        throw new Error(data?.error?.message || 'Cloudinary upload failed.');
      }

      return data.secure_url;
    },
    [defaultFolder, getUploadSignature]
  );

  const uploadImage = useCallback(
    async (file, folder = defaultFolder) => {
      setIsUploading(true);
      try {
        const url = await uploadSingleFile(file, folder);
        toast.success('Image uploaded successfully!');
        return url;
      } catch (err) {
        const message = err?.data?.message || err?.message || 'Failed to upload image.';
        toast.error(message);
        throw err;
      } finally {
        setIsUploading(false);
      }
    },
    [defaultFolder, uploadSingleFile]
  );

  const uploadMultipleImages = useCallback(
    async (files, folder = defaultFolder) => {
      const fileList = Array.from(files || []);
      if (fileList.length === 0) return [];

      setIsUploading(true);
      try {
        const urls = [];
        for (const file of fileList) {
          const url = await uploadSingleFile(file, folder);
          urls.push(url);
        }
        toast.success(
          urls.length === 1
            ? 'Screenshot uploaded successfully!'
            : `${urls.length} screenshots uploaded successfully!`
        );
        return urls;
      } catch (err) {
        const message = err?.data?.message || err?.message || 'Failed to upload image(s).';
        toast.error(message);
        throw err;
      } finally {
        setIsUploading(false);
      }
    },
    [defaultFolder, uploadSingleFile]
  );

  return {
    uploadImage,
    uploadMultipleImages,
    isUploading,
  };
};
