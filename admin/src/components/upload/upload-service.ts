import { coreEndpoints as endpoints } from 'src/lib/endpoints';
import axiosInstance from 'src/lib/axios';

// Error message constants that can be translated where they are used
export const UPLOAD_ERROR_MESSAGES = {
  GENERAL_ERROR: 'Error uploading image',
};

/**
 * Upload an image to the server
 * @param file The image file to upload
 * @returns Promise with the uploaded image URL
 */
export async function uploadImage(file: File): Promise<string> {
  try {
    const formData = new FormData();
    formData.append('image', file);

    // Override the Content-Type header to allow FormData to set the correct boundary
    const config = {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    };
    const response = await axiosInstance.post<{ status: boolean; image: string }>(
      endpoints.upload.images,
      formData,
      config
    );

    // Return the image path from the response
    return response.data.image;
  } catch (error) {
    // Using a constant error message makes it easier to translate in the UI component
    console.error(UPLOAD_ERROR_MESSAGES.GENERAL_ERROR, error);
    throw error;
  }
}
