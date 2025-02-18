import { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL, PAGE_SIZE } from '../constants';

export default function usePreprocessedImages() {
  const [totalPreprocessedImages, setTotalPreprocessedImages] = useState<number>(0);
  const [currentPreprocessedPage, setCurrentPreprocessedPage] = useState<number>(1);
  const [preprocessedSearchQuery, setPreprocessedSearchQuery] = useState<string>('');
  const [isPreprocessedLoading, setIsPreprocessedLoading] = useState<boolean>(false);
  const [preprocessedErrorMessage, setPreprocessedErrorMessage] = useState<string>('');
  const [preprocessedImages, setPreprocessedImages] = useState<UploadedImage[]>([]);

  interface UploadedImage {
    filename: string;
    image_url: string;
    thumbnail_url: string;
    file_size: number;
    file_modified_time: number;
  }

  const fetchPreprocessedImages = async (page = 1) => {
    setIsPreprocessedLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/preprocessed-images/`, {
        params: { page, page_size: PAGE_SIZE, search: preprocessedSearchQuery },
      });
      const { images, total } = response.data;
      setPreprocessedImages(images);
      setTotalPreprocessedImages(total);
      setCurrentPreprocessedPage(page);
    } catch (error) {
      setPreprocessedErrorMessage('Failed to load preprocessed images.');
      console.error(error);
    } finally {
      setIsPreprocessedLoading(false);
    }
  };

  const deletePreprocessedImage = async (imageName: string) => {
    try {
      await axios.delete(`${API_BASE_URL}/delete-image/${imageName}`);
      fetchPreprocessedImages(currentPreprocessedPage);
    } catch (error) {
      console.error('Error deleting preprocessed image:', error);
    }
  };

  const downloadPreprocessedImage = async (imageName: string) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/download-preprocessed-image/${imageName}`, { responseType: 'blob' });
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
      await axios.delete(`${API_BASE_URL}/delete-all-preprocessed-images/`);
      fetchPreprocessedImages(currentPreprocessedPage);
    } catch (error) {
      console.error('Error deleting all preprocessed images:', error);
    }
  };

  const downloadAllPreprocessedImages = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/download-all-preprocessed-images/`, { responseType: 'blob' });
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
    setPreprocessedImages
  };
}
