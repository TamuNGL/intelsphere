import { useState, useCallback, useEffect } from 'react';
import useLocalStorage from './useLocalStorage';
import axios from 'axios';
import useSettings from './useSettings';
import { UploadedImage } from './usePreprocessedImages';

export default function useImages() {
    const { apiBaseUrl } = useSettings();
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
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
    const [sortField, setSortField] = useState<string>("filename");
    const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

    // Sorting function
    const sortImages = useCallback((images: UploadedImage[], field: string, direction: "asc" | "desc") => {
        setSortField(field);
        setSortDirection(direction);
        
        return [...images].sort((a, b) => {
            const valueA = a[field];
            const valueB = b[field];
            
            if (direction === "asc") {
                return valueA > valueB ? 1 : -1;
            } else {
                return valueA < valueB ? 1 : -1;
            }
        });
    }, []);

    // Handle sorting changes
    const handleSortChange = useCallback((field: string, direction?: "asc" | "desc") => {
        const newDirection = direction || (field === sortField 
            ? (sortDirection === "asc" ? "desc" : "asc") 
            : "asc");
        
        setSortField(field);
        setSortDirection(newDirection);
        setUploadedImages(prev => sortImages(prev, field, newDirection));
    }, [uploadedImages, sortField, sortDirection, sortImages]);

    // Add function to fetch images with sorting
    const fetchImages = useCallback(async (page = 1) => {
        setIsLoading(true);
        try {
            const response = await axios.get(`${apiBaseUrl}/uploaded-images/`, {
                params: { page, page_size: 20, search: searchQuery },
            });
            const { images, total } = response.data;
            // Apply sorting
            const sortedImages = sortImages(images, sortField, sortDirection);
            setUploadedImages(sortedImages);
            setTotalImages(total);
            setCurrentPage(page);
        } catch (error) {
            setErrorMessage('Failed to load images.');
            console.error('Error fetching images:', error);
        } finally {
            setIsLoading(false);
        }
    }, [apiBaseUrl, searchQuery, sortField, sortDirection, sortImages]);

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

    // Initial fetch of images
    useEffect(() => {
        fetchImages(1);
    }, [fetchImages]);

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
        getAllUploadedImages,
        // Sorting-related fields
        sortField,
        sortDirection,
        handleSortChange,
        sortImages,
        // Fetch function
        fetchImages
    };
}
