import { useState, useCallback } from 'react';
import useLocalStorage from './useLocalStorage';
import axios from 'axios';
import useSettings from './useSettings';

export default function useImages() {
    const { apiBaseUrl } = useSettings();
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [uploadedImages, setUploadedImages] = useState<any[]>([]);
    const [totalImages, setTotalImages] = useState<number>(0);
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [imagesUploadProgress, setImagesUploadProgress] = useState<number>(0);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string>('');
    const [imageFiles, setImageFiles] = useState<FileList | null>(null);
    const [imagePreviews, setImagePreviews] = useState<string[]>([]);
    const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
    const [selectedImage, setSelectedImage] = useLocalStorage<string | null>("selectedImage", null);
    const [thumbnailUrls, setThumbnailUrls] = useState<string[]>([]);

    // Add function to get all uploaded images without pagination
    const getAllUploadedImages = useCallback(async () => {
        try {
            // Get all images by requesting a large number of items per page
            const response = await axios.get(`${apiBaseUrl}/uploaded-images/`, {
                params: { page: 1, page_size: 1000 },
            });
            return response.data.images || [];
        } catch (error) {
            console.error('Error fetching all uploaded images:', error);
            return [];
        }
    }, [apiBaseUrl]);

    return {
        searchQuery, setSearchQuery,
        uploadedImages, setUploadedImages,
        totalImages, setTotalImages,
        currentPage, setCurrentPage,
        imagesUploadProgress, setImagesUploadProgress,
        isLoading, setIsLoading,
        errorMessage, setErrorMessage,
        imageFiles, setImageFiles,
        imagePreviews, setImagePreviews,
        selectedImageId, setSelectedImageId,
        selectedImage, setSelectedImage,
        thumbnailUrls, setThumbnailUrls,
        getAllUploadedImages // Add this new function to the return object
    };
}
