"use client"

import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import useSettings from "./useSettings";

export interface AugmentedImage {
  style: string;
  filename: string;
  image_url: string;
  thumbnail_url: string;
  file_size: number;
  file_modified_time: number;
}

export default function useAugmentedImages() {
  const { apiBaseUrl } = useSettings();
  
  const [augmentedImages, setAugmentedImages] = useState<AugmentedImage[]>([]);
  const [totalAugmentedImages, setTotalAugmentedImages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [styleFilter, setStyleFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'date' | 'name' | 'size'>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  
  const apiUrlRef = useRef(apiBaseUrl);
  
  // Update ref when values change
  useEffect(() => {
    apiUrlRef.current = apiBaseUrl;
  }, [apiBaseUrl]);
  
  // Helper to ensure thumbnail URLs use JPG extension
  const ensureThumbnailJpg = useCallback((url: string) => {
    if (!url) return '';
    if (!url.endsWith('.jpg') && !url.includes('?')) {
      return `${url}.jpg`;
    }
    return url;
  }, []);
  
  // Sorting function
  const sortImages = useCallback((images: AugmentedImage[]) => {
    return [...images].sort((a, b) => {
      if (sortBy === 'date') {
        return sortDirection === 'asc' 
          ? a.file_modified_time - b.file_modified_time
          : b.file_modified_time - a.file_modified_time;
      } else if (sortBy === 'name') {
        return sortDirection === 'asc'
          ? a.filename.localeCompare(b.filename)
          : b.filename.localeCompare(a.filename);
      } else if (sortBy === 'size') {
        return sortDirection === 'asc'
          ? a.file_size - b.file_size
          : b.file_size - a.file_size;
      }
      return 0;
    });
  }, [sortBy, sortDirection]);
  
  // Fetch augmented images with pagination
  const getAugmentedImages = useCallback(async (page = 1, limit = 20, query = '') => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await axios.get(`${apiUrlRef.current}/augmented-images/`, {
        params: {
          page,
          page_size: limit,
          search: query || undefined,
          style: styleFilter || undefined
        }
      });
      
      const { images = [], total = 0 } = response.data;
      
      // Process thumbnails to ensure they have jpg extension
      const processedImages = images.map((img: AugmentedImage) => ({
        ...img,
        thumbnail_url: ensureThumbnailJpg(img.thumbnail_url)
      }));
      
      setAugmentedImages(sortImages(processedImages));
      setTotalAugmentedImages(total);
      setCurrentPage(page);
      setSearchQuery(query);
      
      return processedImages;
    } catch (err) {
      console.error('Failed to fetch augmented images:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch augmented images';
      setError(errorMessage);
      setAugmentedImages([]);
      setTotalAugmentedImages(0);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [apiUrlRef, styleFilter, ensureThumbnailJpg, sortImages]);
  
  // Get all augmented images (no pagination)
  const getAllAugmentedImages = useCallback(async () => {
    try {
      const response = await axios.get(`${apiUrlRef.current}/augmented-images/`, {
        params: { page: 1, page_size: 1000 }
      });
      
      const { images = [] } = response.data;
      
      // Process thumbnails to ensure they have jpg extension
      const processedImages = images.map((img: AugmentedImage) => ({
        ...img,
        thumbnail_url: ensureThumbnailJpg(img.thumbnail_url)
      }));
      
      return processedImages;
    } catch (err) {
      console.error('Failed to fetch all augmented images:', err);
      return [];
    }
  }, [apiUrlRef, ensureThumbnailJpg]);
  
  // Download all augmented images
  const downloadAllAugmentedImages = useCallback(async () => {
    try {
      // Trigger download through browser
      window.open(`${apiUrlRef.current}/download-augmented-images/`, '_blank');
      return true;
    } catch (err) {
      console.error('Failed to download augmented images:', err);
      return false;
    }
  }, [apiUrlRef]);
  
  // Download selected augmented images
  const downloadSelectedAugmentedImages = useCallback(async (imageIds: string[]) => {
    try {
      // Create form data with image IDs
      const formData = new FormData();
      imageIds.forEach(id => {
        formData.append('image_ids', id);
      });
      
      // Post form data to trigger download
      const response = await axios.post(
        `${apiUrlRef.current}/download-selected-augmented-images/`,
        formData,
        {
          responseType: 'blob'
        }
      );
      
      // Create blob URL and trigger download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'selected_augmented_images.zip');
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      return true;
    } catch (err) {
      console.error('Failed to download selected augmented images:', err);
      return false;
    }
  }, [apiUrlRef]);
  
  // Download augmented images by style
  const downloadAugmentedImagesByStyle = useCallback(async (style: string) => {
    try {
      // Trigger download through browser
      window.open(`${apiUrlRef.current}/download-augmented-images-by-style/${encodeURIComponent(style)}`, '_blank');
      return true;
    } catch (err) {
      console.error(`Failed to download augmented images for style ${style}:`, err);
      return false;
    }
  }, [apiUrlRef]);
  
  // Get unique styles from augmented images
  const getUniqueStyles = useCallback(() => {
    if (!augmentedImages || augmentedImages.length === 0) {
      return [];
    }
    const styles = augmentedImages.map(img => img.style).filter(Boolean);
    return [...new Set(styles)];
  }, [augmentedImages]);
  
  // Filter augmented images by style
  const filterByStyle = useCallback((style: string | null) => {
    setStyleFilter(style);
    getAugmentedImages(1, 20, searchQuery);
  }, [getAugmentedImages, searchQuery]);
  
  // Group images by style
  const groupByStyle = useCallback(() => {
    const grouped: Record<string, AugmentedImage[]> = {};
    
    augmentedImages.forEach(img => {
      const style = img.style || 'Unknown';
      if (!grouped[style]) {
        grouped[style] = [];
      }
      grouped[style].push(img);
    });
    
    return grouped;
  }, [augmentedImages]);
  
  // Delete an augmented image
  const deleteAugmentedImage = useCallback(async (style: string, filename: string) => {
    try {
      await axios.delete(`${apiUrlRef.current}/delete-augmented-image/${style}/${filename}`);
      
      // Update state to remove the deleted image
      setAugmentedImages(prev => prev.filter(img => !(img.style === style && img.filename === filename)));
      setTotalAugmentedImages(prev => prev - 1);
      
      return true;
    } catch (err) {
      console.error('Failed to delete augmented image:', err);
      return false;
    }
  }, [apiUrlRef]);
  
  // Initial fetch on component mount
  useEffect(() => {
    getAugmentedImages();
  }, [getAugmentedImages]);
  
  return {
    augmentedImages,
    totalAugmentedImages,
    currentPage,
    searchQuery,
    isLoading,
    error,
    styleFilter,
    sortBy,
    sortDirection,
    getAugmentedImages,
    getAllAugmentedImages,
    downloadAllAugmentedImages,
    downloadSelectedAugmentedImages,
    downloadAugmentedImagesByStyle,
    getUniqueStyles,
    filterByStyle,
    groupByStyle,
    deleteAugmentedImage,
    setSearchQuery,
    setSortBy,
    setSortDirection
  };
} 