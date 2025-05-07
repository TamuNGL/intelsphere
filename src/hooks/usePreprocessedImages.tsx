import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import useSettings from "./useSettings";

export interface UploadedImage {
  filename: string;
  image_url: string;
  thumbnail_url: string;
  file_size: number;
  file_modified_time: number;
  [key: string]: any; // Add index signature to allow string indexing
}

export default function usePreprocessedImages() {
  const [totalPreprocessedImages, setTotalPreprocessedImages] = useState<number>(0);
  const [currentPreprocessedPage, setCurrentPreprocessedPage] = useState<number>(1);
  const [preprocessedSearchQuery, setPreprocessedSearchQuery] = useState<string>('');
  const [isPreprocessedLoading, setIsPreprocessedLoading] = useState<boolean>(false);
  const [preprocessedErrorMessage, setPreprocessedErrorMessage] = useState<string>('');
  const [preprocessedImages, setPreprocessedImages] = useState<UploadedImage[]>([]);
  const [sortField, setSortField] = useState<string>("filename");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [timestamp, setTimestamp] = useState<number>(Date.now());

  const { apiBaseUrl, pageSize } = useSettings();
  const apiUrlRef = useRef(apiBaseUrl);
  const pageSizeRef = useRef(pageSize);

  // Helper to ensure thumbnail URLs use JPG extension
  const ensureJpgThumbnail = useCallback((url: string | undefined) => {
    // Return empty string if url is undefined or null
    if (!url) {
      return '';
    }
    
    // Check if this is a thumbnail URL
    if (url.includes('/thumbnails/')) {
      // Extract base path and filename
      const lastSlashIndex = url.lastIndexOf('/');
      if (lastSlashIndex > 0) {
        const basePath = url.substring(0, lastSlashIndex + 1);
        const filename = url.substring(lastSlashIndex + 1);
        
        // Extract filename without extension
        const filenameWithoutExt = filename.substring(0, filename.lastIndexOf('.')) || filename;
        
        // Create new URL with jpg extension and timestamp
        return `${basePath}${filenameWithoutExt}.jpg?t=${timestamp}`;
      }
    }
    return url;
  }, [timestamp]);

  // Update refs when values change
  useEffect(() => {
    apiUrlRef.current = apiBaseUrl;
    pageSizeRef.current = pageSize;
  }, [apiBaseUrl, pageSize]);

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

  const fetchPreprocessedImages = useCallback(async (page = 1) => {
    setIsPreprocessedLoading(true);
    try {
      // Generate a new timestamp to force cache refresh
      const newTimestamp = Date.now();
      setTimestamp(newTimestamp);
      
      // Always use the most current API URL from the ref
      const response = await axios.get(`${apiUrlRef.current}/preprocessed-images/`, {
        params: { 
          page, 
          page_size: pageSizeRef.current, 
          search: preprocessedSearchQuery,
          t: newTimestamp // Add timestamp parameter to prevent caching
        },
      });
      const { images, total } = response.data;
      
      // Ensure all thumbnail URLs use JPG extension
      const processedImages = images.map((img: UploadedImage) => ({
        ...img,
        thumbnail_url: ensureJpgThumbnail(img.thumbnail_url)
      }));
      
      // Sort images before setting state
      const sortedImages = sortImages(processedImages, sortField, sortDirection);
      setPreprocessedImages(sortedImages);
      setTotalPreprocessedImages(total);
      setCurrentPreprocessedPage(page);
    } catch (error) {
      setPreprocessedErrorMessage('Failed to load preprocessed images.');
      console.error(error);
    } finally {
      setIsPreprocessedLoading(false);
    }
  }, [preprocessedSearchQuery, sortField, sortDirection, sortImages, ensureJpgThumbnail]);

  // Add a refreshImages function to force refresh from outside components
  const refreshImages = useCallback(() => {
    setTimestamp(Date.now());
    fetchPreprocessedImages(currentPreprocessedPage);
  }, [fetchPreprocessedImages, currentPreprocessedPage]);

  useEffect(() => {
    const handleSettingsUpdated = () => {
      fetchPreprocessedImages(currentPreprocessedPage || 1);
    };
    
    // Listen for both events
    window.addEventListener('settingsUpdated', handleSettingsUpdated);
    window.addEventListener('settingsChanged', handleSettingsUpdated);
    
    // Add listener for preprocessedUpdated event
    const handlePreprocessedUpdated = () => {
      // Force refresh when preprocessing completes
      refreshImages();
    };
    window.addEventListener('preprocessedUpdated', handlePreprocessedUpdated);
    
    return () => {
      window.removeEventListener('settingsUpdated', handleSettingsUpdated);
      window.removeEventListener('settingsChanged', handleSettingsUpdated);
      window.removeEventListener('preprocessedUpdated', handlePreprocessedUpdated);
    };
  }, [fetchPreprocessedImages, currentPreprocessedPage, refreshImages]);

  const deletePreprocessedImage = async (imageName: string) => {
    try {
      await axios.delete(`${apiUrlRef.current}/delete-image/${imageName}`);
      fetchPreprocessedImages(currentPreprocessedPage);
    } catch (error) {
      console.error('Error deleting preprocessed image:', error);
    }
  };

  const downloadPreprocessedImage = async (imageName: string) => {
    try {
      const response = await axios.get(`${apiUrlRef.current}/download-preprocessed-image/${imageName}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', imageName);
      document.body.appendChild(link);
      link.click();
    } catch (error) {
      console.error('Error downloading preprocessed image:', error);
    }
  };

  const deleteAllPreprocessedImages = async () => {
    try {
      await axios.delete(`${apiUrlRef.current}/delete-all-preprocessed-images/`);
      fetchPreprocessedImages(currentPreprocessedPage);
    } catch (error) {
      console.error('Error deleting all preprocessed images:', error);
    }
  };

  const downloadAllPreprocessedImages = async () => {
    try {
      const response = await axios.get(`${apiUrlRef.current}/download-all-preprocessed-images/`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'all_preprocessed_images.zip');
      document.body.appendChild(link);
      link.click();
    } catch (error) {
      console.error('Error downloading all preprocessed images:', error);
    }
  };

  useEffect(() => {
    fetchPreprocessedImages(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preprocessedSearchQuery]);

  // Re-fetch when settings change
  useEffect(() => {
    fetchPreprocessedImages(currentPreprocessedPage || 1);
  }, [apiBaseUrl, pageSize]); // Re-fetch when these change

  // Add function to get all preprocessed image filenames without pagination
  const getAllPreprocessedImages = useCallback(async () => {
    try {
      // Get all images by requesting a large number of items per page
      const response = await axios.get(`${apiUrlRef.current}/preprocessed-images/`, {
        params: { page: 1, page_size: 1000 },
      });
      
      // Ensure all thumbnail URLs use JPG extension
      return (response.data.images || []).map((img: UploadedImage) => ({
        ...img,
        thumbnail_url: ensureJpgThumbnail(img.thumbnail_url)
      }));
    } catch (error) {
      console.error('Error fetching all preprocessed images:', error);
      return [];
    }
  }, [ensureJpgThumbnail]);

  // Handle sorting changes
  const handleSortChange = useCallback((field: string, direction?: "asc" | "desc") => {
    const newDirection = direction || (field === sortField 
      ? (sortDirection === "asc" ? "desc" : "asc") 
      : "asc");
    
    setSortField(field);
    setSortDirection(newDirection);
    setPreprocessedImages(sortImages(preprocessedImages, field, newDirection));
  }, [preprocessedImages, sortField, sortDirection, sortImages]);

  return {
    preprocessedImages,
    totalPreprocessedImages,
    currentPreprocessedPage,
    preprocessedSearchQuery,
    setPreprocessedSearchQuery,
    isPreprocessedLoading,
    preprocessedErrorMessage,
    fetchPreprocessedImages,
    deletePreprocessedImage,
    downloadPreprocessedImage,
    deleteAllPreprocessedImages,
    downloadAllPreprocessedImages,
    setPreprocessedImages,
    getAllPreprocessedImages,
    ensureJpgThumbnail,
    // Add sorting-related properties and methods
    sortField,
    sortDirection,
    handleSortChange,
    sortImages,
    // Add refresh function
    refreshImages,
    timestamp
  };
}
