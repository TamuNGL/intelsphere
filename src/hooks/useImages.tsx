import { useState } from 'react';
import useLocalStorage from './useLocalStorage';

export default function useImages() {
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
        thumbnailUrls, setThumbnailUrls
        
    };
}
