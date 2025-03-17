import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import useSettings from "./useSettings";
import { UploadedImage } from './usePreprocessedImages';
import { toast } from "sonner";

// Interface for GeoJSON files
export interface GeojsonFile {
  filename: string;
  file_size: number;
  file_modified_time: number;
  [key: string]: any; // Add index signature to allow string indexing
}

export default function useGeojson() {
  const [geojsonUploadProgress, setGeojsonUploadProgress] = useState<number>(0);
  const [geojsonFiles, setGeojsonFiles] = useState<GeojsonFile[]>([]);
  const [totalGeojsonFiles, setTotalGeojsonFiles] = useState<number>(0);
  const [currentGeojsonPage, setCurrentGeojsonPage] = useState<number>(1);
  const [geojsonSearchQuery, setGeojsonSearchQuery] = useState<string>('');
  const [geojsonErrorMessage, setGeojsonErrorMessage] = useState<string>('');
  const [selectedGeojsonFilename, setSelectedGeojsonFilename] = useState<string | null>(null);
  const [geojsonFilesList, setGeojsonFilesList] = useState<string[]>([]);
  const [isLoadingGeojsonFiles, setIsLoadingGeojsonFiles] = useState<boolean>(false);
  const [sortField, setSortField] = useState<string>("filename");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const { apiBaseUrl, pageSize } = useSettings();
  // Add refs to keep track of current values for event handlers
  const apiUrlRef = useRef(apiBaseUrl);
  const pageSizeRef = useRef(pageSize);

  // Update refs when values change
  useEffect(() => {
    apiUrlRef.current = apiBaseUrl;
    pageSizeRef.current = pageSize;
  }, [apiBaseUrl, pageSize]);

  // Sorting function
  const sortFiles = useCallback((files: GeojsonFile[], field: string, direction: "asc" | "desc") => {
    setSortField(field);
    setSortDirection(direction);
    
    return [...files].sort((a, b) => {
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
    setGeojsonFiles(prev => sortFiles(prev, field, newDirection));
  }, [geojsonFiles, sortField, sortDirection, sortFiles]);

  const fetchUploadedGeojsonFiles = useCallback(async (page = 1) => {
    try {
      setIsLoadingGeojsonFiles(true);
      // Always use the most current values from refs
      const response = await axios.get(`${apiUrlRef.current}/uploaded-geojson/`, {
        params: { page, page_size: pageSizeRef.current, search: geojsonSearchQuery },
      });
      const { files, total } = response.data;
      // Apply sorting
      const sortedFiles = sortFiles(files, sortField, sortDirection);
      setGeojsonFiles(sortedFiles);
      setTotalGeojsonFiles(total);
      setCurrentGeojsonPage(page);
      if (!selectedGeojsonFilename && files.length > 0) {
        setSelectedGeojsonFilename(files[0].filename);
      }
    } catch (error) {
      setGeojsonErrorMessage('Failed to load GeoJSON files.');
      console.error(error);
    } finally {
      setIsLoadingGeojsonFiles(false);
    }
  }, [geojsonSearchQuery, selectedGeojsonFilename, sortField, sortDirection, sortFiles]);

  // Only re-fetch when these dependencies change - not on every render
  useEffect(() => {
    fetchUploadedGeojsonFiles(currentGeojsonPage);
  }, [apiBaseUrl, pageSize, fetchUploadedGeojsonFiles, currentGeojsonPage]);

  // Memoize the fetchGeojsonFilesList function to prevent unnecessary re-creation
  const fetchGeojsonFilesList = useCallback(async () => {
    if (isLoadingGeojsonFiles) return; // Prevent multiple simultaneous requests
    
    try {
      setIsLoadingGeojsonFiles(true);
      const response = await axios.get(`${apiUrlRef.current}/geojson-files/`);
      setGeojsonFilesList(response.data.files);
    } catch (error) {
      console.error('Error fetching GeoJSON files:', error);
    } finally {
      setIsLoadingGeojsonFiles(false);
    }
  }, [isLoadingGeojsonFiles]);

  // Only fetch the GeoJSON files list once on mount, not on every render
  useEffect(() => {
    fetchGeojsonFilesList();
    // No dependencies intentionally - we only want this to run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const uploadGeojson = async (file: File) => {
    try {
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `${apiUrlRef.current}/upload-geojson/`);
        xhr.setRequestHeader('Accept', 'application/json');

        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            const percentCompleted = Math.round((event.loaded * 100) / event.total);
            setGeojsonUploadProgress(percentCompleted);
            console.log(`GeoJSON Upload Progress: ${percentCompleted}%`);
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status === 200) {
            toast.success('GeoJSON file uploaded successfully!', {
              description: `"${file.name}" is now available for use.`
            });
            setGeojsonUploadProgress(0);
            resolve();
          } else {
            toast.error('Failed to upload GeoJSON file', {
              description: 'Please check the console for details.'
            });
            setGeojsonUploadProgress(0);
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        });

        xhr.addEventListener('error', () => {
          toast.error('Failed to upload GeoJSON file', {
            description: 'Please check the console for details.'
          });
          setGeojsonUploadProgress(0);
          reject(new Error('Upload failed'));
        });

        const formData = new FormData();
        formData.append('file', file);
        xhr.send(formData);
      });
      await fetchUploadedGeojsonFiles(currentGeojsonPage);
      // After uploading a new GeoJSON file, refresh the files list
      await fetchGeojsonFilesList();
    } catch (error) {
      console.error(error);
    }
  };

  const deleteGeojsonFile = async (filename: string) => {
    try {
      await axios.delete(`${apiUrlRef.current}/delete-geojson/${filename}`);

      const response = await axios.get(`${apiUrlRef.current}/uploaded-geojson/`, {
        params: { page: currentGeojsonPage, page_size: pageSizeRef.current, search: geojsonSearchQuery },
      });
      const { files, total } = response.data;
      // Apply sorting to the new list
      const sortedFiles = sortFiles(files, sortField, sortDirection);
      setGeojsonFiles(sortedFiles);
      setTotalGeojsonFiles(total);

      if (selectedGeojsonFilename === filename) {
        if (files.length > 0) {
          setSelectedGeojsonFilename(files[0].filename);
        } else {
          setSelectedGeojsonFilename(null);
        }
      }
      
      // After deleting a GeoJSON file, refresh the files list
      await fetchGeojsonFilesList();
    } catch (error) {
      console.error('Error deleting GeoJSON file:', error);
    }
  };

  const deleteAllGeojsonFiles = async () => {
    try {
      await axios.delete(`${apiUrlRef.current}/delete-all-geojson/`);
      await fetchUploadedGeojsonFiles(currentGeojsonPage);

      // Clear the selected file
      setSelectedGeojsonFilename(null);
      
      // After deleting all GeoJSON files, refresh the files list
      await fetchGeojsonFilesList();
    } catch (error) {
      console.error('Error deleting all GeoJSON files:', error);
    }
  };

  const downloadGeojsonFile = async (filename: string) => {
    try {
      const response = await axios.get(`${apiUrlRef.current}/download-geojson/${filename}`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
    } catch (error) {
      console.error('Error downloading GeoJSON file:', error);
    }
  };

  const downloadAllGeojsonFiles = async () => {
    try {
      const response = await axios.get(`${apiUrlRef.current}/download-all-geojson/`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'all_geojson.zip');
      document.body.appendChild(link);
      link.click();
    } catch (error) {
      console.error('Error downloading all GeoJSON files:', error);
    }
  };

  // Add function to get all GeoJSON files without pagination
  const getAllGeojsonFiles = useCallback(async () => {
    try {
      // Get all geojson files by requesting a large number of items per page
      const response = await axios.get(`${apiUrlRef.current}/uploaded-geojson/`, {
        params: { page: 1, page_size: 1000 },
      });
      return response.data.files || [];
    } catch (error) {
      console.error('Error fetching all GeoJSON files:', error);
      return [];
    }
  }, []);

  return {
    geojsonUploadProgress,
    setGeojsonUploadProgress,
    geojsonFiles,
    totalGeojsonFiles,
    currentGeojsonPage,
    geojsonSearchQuery,
    setGeojsonSearchQuery,
    geojsonErrorMessage,
    selectedGeojsonFilename,
    setSelectedGeojsonFilename,
    fetchUploadedGeojsonFiles,
    uploadGeojson,
    deleteGeojsonFile,
    deleteAllGeojsonFiles,
    downloadGeojsonFile,
    downloadAllGeojsonFiles,
    geojsonFilesList,
    fetchGeojsonFilesList,
    isLoadingGeojsonFiles,
    pageSize, // Make sure to expose pageSize in the return object for the component
    // Export sorting related properties and functions
    sortField,
    sortDirection,
    handleSortChange,
    sortFiles,
    // Add the new function to the return object
    getAllGeojsonFiles
  };
}
