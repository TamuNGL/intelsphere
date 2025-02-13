"use client"

import { useState, useEffect, useRef } from "react"
import axios from "axios";
import {
  Image as ImageIcon,
  Layers,
  Zap,
  Sun,
  Eye,
  Settings,
  HelpCircle,
  User,
  Play,
  Moon,
  ScanEye,
  Download,
  Trash,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider
} from "@/components/ui/tooltip"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Switch } from "@/components/ui/switch"
import { Progress } from "@/components/ui/progress"
import { Configuration, TransformationConfig } from '@/hooks/types';
import 'react-lazy-load-image-component/src/effects/blur.css';
import useDebounce from "@/hooks/useDebounce"
import { Pagination } from "@/components/ui/pagination"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import 'leaflet/dist/leaflet.css';
import useLocalStorage from "@/hooks/useLocalStorage"; // Import the custom hook
import dynamic from 'next/dynamic';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarProvider,
} from "@/components/ui/sidebar"
import { useSidebar } from "@/components/ui/sidebar"
import { toggleSidebarExternally } from "@/components/ui/sidebarControl"

// Dynamically import the Map component
const Map = dynamic(() => import('../components/Map'), { ssr: false });

export default function SatelliteImagePreprocessor() {
  const [selectedImage, setSelectedImage] = useLocalStorage<string | null>("selectedImage", null);
  const [isDarkMode, setIsDarkMode] = useLocalStorage<boolean>("isDarkMode", false);

  const [progress, setProgress] = useState<number>(0)
  const [isPolling, setIsPolling] = useState<boolean>(false)
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // ---------------------------------------------
  // NEW: Toggle for showing the map
  // ---------------------------------------------
  const [showMap, setShowMap] = useLocalStorage<boolean>("showMap", true);
  // ---------------------------------------------

  // Preprocessing settings
  const [enableCropping, setEnableCropping] = useLocalStorage<boolean>("enableCropping", false);
  const [cropSize, setCropSize] = useLocalStorage<number>("cropSize", 512);

  // Resizing settings
  const [enableResize, setEnableResize] = useLocalStorage<boolean>("enableResize", false);
  const [resizeImageSize, setResizeImageSize] = useLocalStorage<number>("resizeImageSize", 256);

  const [brightnessValue, setBrightnessValue] = useLocalStorage<number>("brightnessValue", 0.5);
  const [contrastValue, setContrastValue] = useLocalStorage<number>("contrastValue", 0.5);
  const [saturationValue, setSaturationValue] = useLocalStorage<number>("saturationValue", 0.5);
  const [hueValue, setHueValue] = useLocalStorage<number>("hueValue", 0.1);
  const [rotationMinValue, setRotationMinValue] = useLocalStorage<number>("rotationMinValue", -45);
  const [rotationMaxValue, setRotationMaxValue] = useLocalStorage<number>("rotationMaxValue", 45);

  const [scaleMinValue, setScaleMinValue] = useLocalStorage<number>("scaleMinValue", 0.08);
  const [scaleMaxValue, setScaleMaxValue] = useLocalStorage<number>("scaleMaxValue", 1);
  const [affineDegrees, setAffineDegrees] = useLocalStorage<number>("affineDegrees", 30);
  const [affineTranslateX, setAffineTranslateX] = useLocalStorage<number>("affineTranslateX", 0.1);
  const [affineTranslateY, setAffineTranslateY] = useLocalStorage<number>("affineTranslateY", 0.1);
  const [affineScaleX, setAffineScaleX] = useLocalStorage<number>("affineScaleX", 1.0);
  const [affineScaleY, setAffineScaleY] = useLocalStorage<number>("affineScaleY", 1.0);
  const [blurSigma, setBlurSigma] = useLocalStorage<number>("blurSigma", 0.5);
  const [gaussianBlurKernel, setGaussianBlurKernel] = useLocalStorage<number>("gaussianBlurKernel", 5);

  // Transformation probabilities
  const [horizontalFlipProbability, setHorizontalFlipProbability] = useLocalStorage<number>("horizontalFlipProbability", 0.5);
  const [verticalFlipProbability, setVerticalFlipProbability] = useLocalStorage<number>("verticalFlipProbability", 0.5);
  const [colorJitterProbability, setColorJitterProbability] = useLocalStorage<number>("colorJitterProbability", 0.5);
  const [rotationProbability, setRotationProbability] = useLocalStorage<number>("rotationProbability", 0.5);
  const [randomResizedCropProbability, setRandomResizedCropProbability] = useLocalStorage<number>("randomResizedCropProbability", 0.5);
  const [randomAffineProbability, setRandomAffineProbability] = useLocalStorage<number>("randomAffineProbability", 0.5);
  const [randomGrayscaleProbability, setRandomGrayscaleProbability] = useLocalStorage<number>("randomGrayscaleProbability", 0.5);
  const [gaussianBlurProbability, setGaussianBlurProbability] = useLocalStorage<number>("gaussianBlurProbability", 0.5);

  const [enableHorizontalFlip, setEnableHorizontalFlip] = useLocalStorage<boolean>("enableHorizontalFlip", false);
  const [enableVerticalFlip, setEnableVerticalFlip] = useLocalStorage<boolean>("enableVerticalFlip", false);
  const [enableColorJitter, setEnableColorJitter] = useLocalStorage<boolean>("enableColorJitter", false);
  const [enableRotation, setEnableRotation] = useLocalStorage<boolean>("enableRotation", false);
  const [enableRandomResizedCrop, setEnableRandomResizedCrop] = useLocalStorage<boolean>("enableRandomResizedCrop", false);
  const [enableRandomAffine, setEnableRandomAffine] = useLocalStorage<boolean>("enableRandomAffine", false);
  const [enableRandomGrayscale, setEnableRandomGrayscale] = useLocalStorage<boolean>("enableRandomGrayscale", false);
  const [enableGaussianBlur, setEnableGaussianBlur] = useLocalStorage<boolean>("enableGaussianBlur", false);
  const [enableNormalization, setEnableNormalization] = useLocalStorage<boolean>("enableNormalization", false);

  const [geojsonFile, setGeojsonFile] = useState<File | null>(null);
  const [batchSize, setBatchSize] = useLocalStorage<number>("batchSize", 32);
  const [imageFiles, setImageFiles] = useState<FileList | null>(null)
  const [status, setStatus] = useState<string>("")

  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);

  const [geojsonUploadProgress, setGeojsonUploadProgress] = useState<number>(0);
  const [imagesUploadProgress, setImagesUploadProgress] = useState<number>(0);

  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [thumbnailUrls, setThumbnailUrls] = useState<string[]>([]);
  const [totalImages, setTotalImages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);

  const [geojsonFiles, setGeojsonFiles] = useState<UploadedGeoJSON[]>([]);
  const [selectedGeojsonFilename, setSelectedGeojsonFilename] = useState<string | null>(null);

  const [totalGeojsonFiles, setTotalGeojsonFiles] = useState<number>(0);
  const [currentGeojsonPage, setCurrentGeojsonPage] = useState<number>(1);

  const [geojsonSearchQuery, setGeojsonSearchQuery] = useState<string>('');
  const debouncedGeojsonSearchQuery = useDebounce(geojsonSearchQuery, 500);

  const [isGeojsonLoading, setIsGeojsonLoading] = useState<boolean>(false);
  const [geojsonErrorMessage, setGeojsonErrorMessage] = useState<string>('');

  interface UploadedGeoJSON {
    filename: string;
    file_size: number;
    file_modified_time: number;
  }

  useEffect(() => {
    const root = window.document.documentElement;
    if (isDarkMode) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDarkMode]);

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode)
  }

  useEffect(() => {
    fetchUploadedImages();
  }, []);

  useEffect(() => {
    fetchUploadedGeojsonFiles();
  }, []);

  const [geojsonFilesList, setGeojsonFilesList] = useState<string[]>([]);

  useEffect(() => {
    const fetchGeojsonFilesList = async () => {
      try {
        const response = await axios.get('http://localhost:8000/geojson-files/');
        setGeojsonFilesList(response.data.files);
      } catch (error) {
        console.error('Error fetching GeoJSON files:', error);
      }
    };

    fetchGeojsonFilesList();
  }, []);

  useEffect(() => {
    fetchUploadedGeojsonFiles(1);
  }, [debouncedGeojsonSearchQuery]);

  interface UploadedImage {
    filename: string;
    image_url: string;
    thumbnail_url: string;
    file_size: number;
    file_modified_time: number;
  }

  const fetchUploadedGeojsonFiles = async (page = 1) => {
    setIsGeojsonLoading(true);
    try {
      const response = await axios.get('http://localhost:8000/uploaded-geojson/', {
        params: { page, page_size: 20, search: geojsonSearchQuery },
      });
      const { files, total } = response.data;
      setGeojsonFiles(files);
      setTotalGeojsonFiles(total);
      setCurrentGeojsonPage(page);
      // Set the selected GeoJSON if not already set
      if (!selectedGeojsonFilename && files.length > 0) {
        setSelectedGeojsonFilename(files[0].filename);
      }
    } catch (error) {
      setGeojsonErrorMessage('Failed to load GeoJSON files.');
      console.error('Error fetching GeoJSON files:', error);
    } finally {
      setIsGeojsonLoading(false);
    }
  };

  const fetchUploadedImages = async (page = 1) => {
    setIsLoading(true);
    try {
      const response = await axios.get('http://localhost:8000/uploaded-images/', {
        params: { page, page_size: 20, search: searchQuery },
      });
      const { images, total } = response.data;
      setUploadedImages(images);
      setTotalImages(total);
      setCurrentPage(page);
      // Set the selected image if not already set
      if (!selectedImageId && images.length > 0) {
        setSelectedImageId(images[0].filename);
        setSelectedImage(images[0].image_url);
      }
    } catch (error) {
      setErrorMessage('Failed to load images.');
      console.error('Error fetching uploaded images:', error);
    } finally {
      setIsLoading(false);
    }
  };

  function formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  function formatDate(timestamp: number): string {
    const date = new Date(timestamp * 1000); // Convert to milliseconds
    return date.toLocaleString();
  }

  const uploadGeojson = async (file: File) => {
    try {
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', 'http://localhost:8000/upload-geojson/');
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
            console.log('Response:', xhr.responseText);
            alert('GeoJSON file uploaded successfully!');
            setGeojsonUploadProgress(0); // Reset progress after successful upload
            resolve();
          } else {
            console.error('Error:', xhr.responseText);
            alert('Failed to upload GeoJSON file. Please check the console for details.');
            setGeojsonUploadProgress(0); // Reset progress on error
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        });

        xhr.addEventListener('error', () => {
          console.error('Error:', xhr.responseText);
          alert('Failed to upload GeoJSON file. Please check the console for details.');
          setGeojsonUploadProgress(0); // Reset progress on error
          reject(new Error('Upload failed'));
        });

        const formData = new FormData();
        formData.append('file', file);
        xhr.send(formData);
      });
      fetchUploadedGeojsonFiles(currentGeojsonPage);
    } catch (error) {
      console.error(error);
    }
  };

  const uploadImages = async (files: FileList | null) => {
    if (!files || files.length === 0) {
      alert('Please select at least one image to upload.');
      return;
    }

    try {
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', 'http://localhost:8000/upload-images/');
        xhr.setRequestHeader('Accept', 'application/json');

        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            const percentCompleted = Math.round((event.loaded * 100) / event.total);
            setImagesUploadProgress(percentCompleted);
            console.log(`Images Upload Progress: ${percentCompleted}%`);
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status === 200) {
            console.log('Response:', xhr.responseText);
            const response = JSON.parse(xhr.responseText);
            const uploaded = response.uploaded_files;
            if (!uploaded) {
              throw new Error("No 'uploaded_files' key in response data");
            }
            console.log('Uploaded files:', uploaded);
            setUploadedImages((prev) => [...prev, ...uploaded]);
            if (!selectedImageId && uploaded.length > 0) {
              setSelectedImageId(uploaded[0]);
              setSelectedImage(`http://localhost:8000/static/images/${uploaded[0]}`);
            }
            alert(`${uploaded.length} image(s) uploaded successfully!`);
            setImagesUploadProgress(0); // Reset progress after successful upload

            // Refresh the list of uploaded images
            fetchUploadedImages();
            // Clear previews and selected files
            setImagePreviews([]);
            setImageFiles(null);
            resolve();
          } else {
            console.error('Error:', xhr.responseText);
            alert('Failed to upload images. Please check the console for details.');
            setImagesUploadProgress(0); // Reset progress on error
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        });

        xhr.addEventListener('error', () => {
          console.error('Error:', xhr.responseText);
          alert('Failed to upload images. Please check the console for details.');
          setImagesUploadProgress(0); // Reset progress on error
          reject(new Error('Upload failed'));
        });

        const formData = new FormData();
        for (let i = 0; i < files.length; i++) {
          formData.append('files', files[i]);
        }
        xhr.send(formData);
      });
    } catch (error) {
      console.error(error);
    }
  };

  const configurePreprocessor = async () => {
    try {
      const transformationConfig: { [key: string]: TransformationConfig } = {
        random_horizontal_flip: {
          enabled: enableHorizontalFlip,
          probability: horizontalFlipProbability,
          parameters: {},
        },
        random_vertical_flip: {
          enabled: enableVerticalFlip,
          probability: verticalFlipProbability,
          parameters: {},
        },
        color_jitter: {
          enabled: enableColorJitter,
          probability: colorJitterProbability,
          parameters: {
            brightness: brightnessValue,
            contrast: contrastValue,
            saturation: saturationValue,
            hue: hueValue,
          },
        },
        random_rotation: {
          enabled: enableRotation,
          probability: rotationProbability,
          parameters: {
            min_degree: rotationMinValue,
            max_degree: rotationMaxValue,
          },
        },
        random_resized_crop: {
          enabled: enableRandomResizedCrop,
          probability: randomResizedCropProbability,
          parameters: {
            size: resizeImageSize,
            scale: [scaleMinValue, scaleMaxValue],
            ratio: [0.75, 1.3333],
          },
        },
        random_affine: {
          enabled: enableRandomAffine,
          probability: randomAffineProbability,
          parameters: {
            degrees: affineDegrees,
            translate: [affineTranslateX, affineTranslateY],
            scale: [affineScaleX, affineScaleY],
          },
        },
        random_grayscale: {
          enabled: enableRandomGrayscale,
          probability: randomGrayscaleProbability,
          parameters: {},
        },
        gaussian_blur: {
          enabled: enableGaussianBlur,
          probability: gaussianBlurProbability,
          parameters: {
            kernel_size: gaussianBlurKernel,
            sigma: blurSigma,
          },
        },
      };

      const config: Configuration = {
        batch_size: batchSize,
        enable_cropping: enableCropping,
        crop_size: cropSize,
        enable_resize: enableResize,
        resize_image_size: resizeImageSize,
        use_normalization: enableNormalization,
        random_horizontal_flip: transformationConfig.random_horizontal_flip,
        random_vertical_flip: transformationConfig.random_vertical_flip,
        color_jitter: transformationConfig.color_jitter,
        random_rotation: transformationConfig.random_rotation,
        random_resized_crop: transformationConfig.random_resized_crop,
        random_affine: transformationConfig.random_affine,
        random_grayscale: transformationConfig.random_grayscale,
        gaussian_blur: transformationConfig.gaussian_blur,
        geojson_filename: selectedGeojsonFilename || "",
      };

      const response = await axios.post("http://localhost:8000/configure/", config, {
        headers: { "Content-Type": "application/json" },
      });
      console.log(response.data);
    } catch (error) {
      console.error(error);
      alert("Failed to update configuration. Check the console for details.");
    }
  };

  const runPreprocessing = async () => {
    try {
      const response = await axios.post('http://localhost:8000/run-preprocessing/');
      console.log(response.data);
      setStatus(response.data.status);
      setProgress(0); // Reset progress
      startPolling(); // Start polling for progress updates
    } catch (error) {
      console.error(error);
      setStatus('Preprocessing failed');
    }
  };

  const handleRunPipeline = async () => {
    await configurePreprocessor();
    await runPreprocessing();

    // Clear existing thumbnail URLs and preprocessed images
    setThumbnailUrls([]);
    setPreprocessedImages([]);

    // Start polling for status updates
    startPolling();
  };

  // Function to fetch the current status and progress
  const fetchStatus = async () => {
    try {
      const response = await axios.get('http://localhost:8000/status/');
      const data = response.data;
      const progressStr: string = data.progress; // e.g., "50%"
      const statusStr: string = data.status; // e.g., "Running", "Completed"

      // Parse the progress string to extract the numerical value
      const progressValue = parseInt(progressStr.replace('%', ''), 10);
      setProgress(isNaN(progressValue) ? 0 : progressValue);
      setStatus(statusStr);

      // Stop polling if completed or failed
      if (statusStr === 'Completed' || statusStr === 'Failed') {
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }
        setIsPolling(false);

        // Fetch preprocessed images to update thumbnails
        await fetchPreprocessedImages();
        // NEW: Refresh the GeoJSON list too
        await fetchUploadedGeojsonFiles(currentGeojsonPage);
      }
    } catch (error) {
      console.error('Error fetching status:', error);
    }
  };

  // Function to start polling
  const startPolling = () => {
    if (pollingIntervalRef.current) return; // Already polling
    pollingIntervalRef.current = setInterval(fetchStatus, 2000); // Poll every 2 seconds
    setIsPolling(true);
  };

  // Cleanup on component unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);

  const debouncedSearchQuery = useDebounce(searchQuery, 500)

  useEffect(() => {
    fetchUploadedImages(1)
  }, [debouncedSearchQuery])

  const deleteImage = async (imageName: string) => {
    try {
      await axios.delete(`http://localhost:8000/delete-image/${imageName}`)
      // Refresh the list after deletion
      fetchUploadedImages(currentPage)
    } catch (error) {
      console.error('Error deleting image:', error)
    }
  }

  const deleteGeojsonFile = async (filename: string) => {
    try {
      await axios.delete(`http://localhost:8000/delete-geojson/${filename}`);
      fetchUploadedGeojsonFiles(currentGeojsonPage);
    } catch (error) {
      console.error('Error deleting GeoJSON file:', error);
    }
  };

  const deleteAllImages = async () => {
    try {
      await axios.delete('http://localhost:8000/delete-all-images/');
      fetchUploadedImages(currentPage);
    } catch (error) {
      console.error('Error deleting all images:', error);
    }
  };

  const deleteAllGeojsonFiles = async () => {
    try {
      await axios.delete('http://localhost:8000/delete-all-geojson/');
      fetchUploadedGeojsonFiles(currentGeojsonPage);
    } catch (error) {
      console.error('Error deleting all GeoJSON files:', error);
    }
  };

  const deleteAllPreprocessedImages = async () => {
    try {
      await axios.delete('http://localhost:8000/delete-all-preprocessed-images/');
      fetchPreprocessedImages(currentPreprocessedPage);
    } catch (error) {
      console.error('Error deleting all preprocessed images:', error);
    }
  };

  const downloadAllImages = async () => {
    try {
      const response = await axios.get('http://localhost:8000/download-all-images/', {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'all_images.zip');
      document.body.appendChild(link);
      link.click();
    } catch (error) {
      console.error('Error downloading all images:', error);
    }
  };

  const downloadAllGeojsonFiles = async () => {
    try {
      const response = await axios.get('http://localhost:8000/download-all-geojson/', {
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

  const downloadAllPreprocessedImages = async () => {
    try {
      const response = await axios.get('http://localhost:8000/download-all-preprocessed-images/', {
        responseType: 'blob',
      });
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

  const downloadImage = async (imageName: string) => {
    try {
      const response = await axios.get(`http://localhost:8000/download-image/${imageName}`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', imageName);
      document.body.appendChild(link);
      link.click();
    } catch (error) {
      console.error('Error downloading image:', error);
    }
  };

  const downloadGeojsonFile = async (filename: string) => {
    try {
      const response = await axios.get(`http://localhost:8000/download-geojson/${filename}`, {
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

  // State for preprocessed images
  const [preprocessedImages, setPreprocessedImages] = useState<UploadedImage[]>([]);
  const [totalPreprocessedImages, setTotalPreprocessedImages] = useState<number>(0);
  const [currentPreprocessedPage, setCurrentPreprocessedPage] = useState<number>(1);
  const [preprocessedSearchQuery, setPreprocessedSearchQuery] = useState<string>('');
  const [isPreprocessedLoading, setIsPreprocessedLoading] = useState<boolean>(false);
  const [preprocessedErrorMessage, setPreprocessedErrorMessage] = useState<string>('');

  // Fetch preprocessed images
  const fetchPreprocessedImages = async (page = 1) => {
    setIsPreprocessedLoading(true);
    try {
      const response = await axios.get('http://localhost:8000/preprocessed-images/', {
        params: { page, page_size: 20, search: preprocessedSearchQuery },
      });
      const { images, total } = response.data;
      setPreprocessedImages(images);
      setTotalPreprocessedImages(total);
      setCurrentPreprocessedPage(page);
    } catch (error) {
      setPreprocessedErrorMessage('Failed to load preprocessed images.');
      console.error('Error fetching preprocessed images:', error);
    } finally {
      setIsPreprocessedLoading(false);
    }
  };

  // Trigger fetching when search query changes
  useEffect(() => {
    fetchPreprocessedImages(1);
  }, [preprocessedSearchQuery]);

  const deletePreprocessedImage = async (imageName: string) => {
    try {
      await axios.delete(`http://localhost:8000/delete-image/${imageName}`);
      fetchPreprocessedImages(currentPreprocessedPage);
    } catch (error) {
      console.error('Error deleting preprocessed image:', error);
    }
  };

  const downloadPreprocessedImage = async (imageName: string) => {
    try {
      const response = await axios.get(`http://localhost:8000/download-preprocessed-image/${imageName}`, {
        responseType: 'blob',
      });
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

  // Update local thumbnail references for preprocessed images
  useEffect(() => {
    const updatedThumbnails = preprocessedImages.map(
      (image) => `http://localhost:8000/static/thumbnails/${image.filename}`
    );
    setThumbnailUrls(updatedThumbnails);
  }, [preprocessedImages]);

  return (
    <div className="grid h-screen w-full pl-[56px] bg-background text-foreground relative overflow-hidden">
      <aside className="fixed inset-y-0 left-0 z-20 flex h-full w-14 flex-col border-r bg-background/80 backdrop-blur-sm">
        <div className="border-b p-2">
          <Button variant="outline" size="icon" aria-label="Home">
            <ImageIcon className="h-5 w-5 fill-foreground" />
          </Button>
        </div>
        <TooltipProvider>
          <nav className="grid gap-1 p-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-lg bg-muted"
                  aria-label="Preprocessor"
                  onClick={toggleSidebarExternally}
                >
                  <Layers className="h-5 w-5" />
                </Button>

              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={5}>
                Preprocessor
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-lg"
                  aria-label="Transformation"
                >
                  <Zap className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={5}>
                Model
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-lg"
                  aria-label="Classification"
                >
                  <ScanEye className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={5}>
                Classification
              </TooltipContent>
            </Tooltip>
          </nav>
          <nav className="mt-auto grid gap-1 p-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="mt-auto rounded-lg"
                  aria-label="Help"
                >
                  <HelpCircle className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={5}>
                Help
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="mt-auto rounded-lg"
                  aria-label="Account"
                >
                  <User className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={5}>
                Account
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="mt-auto rounded-lg"
                  aria-label="Toggle Theme"
                  onClick={toggleTheme}
                >
                  {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={5}>
                Toggle Theme
              </TooltipContent>
            </Tooltip>
          </nav>
        </TooltipProvider>
      </aside>

      <div className="flex flex-col h-full overflow-hidden">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-4 border-b bg-background/80 backdrop-blur-sm px-6">
          <h1 className="text-lg font-semibold text-foreground">Satellite Image Preprocessor</h1>
          <Drawer>
            <DrawerTrigger asChild>
              <Button variant="outline" size="sm" className="ml-auto gap-1.5">
                <Settings className="h-4 w-4" />
                Settings
              </Button>
            </DrawerTrigger>
            <DrawerContent>
              <DrawerHeader>
                <DrawerTitle className="text-foreground">Preprocessor Settings</DrawerTitle>
                <DrawerDescription className="text-muted-foreground">
                  Configure global settings for the image preprocessor.
                </DrawerDescription>
              </DrawerHeader>
              <div className="grid gap-4 p-4">
                <div className="grid gap-2">
                  <Label htmlFor="batch-size" className="text-foreground">Batch Size</Label>
                  <Input
                    id="batch-size"
                    type="number"
                    value={batchSize}
                    onChange={(e) => setBatchSize(Number(e.target.value))}
                    min={1}
                    className="text-foreground"
                  />
                </div>
              </div>
            </DrawerContent>
          </Drawer>
        </header>
        <main className="flex flex-1 overflow-hidden">

          <div className="flex border-r bg-background/80 backdrop-blur-sm">
            <SidebarProvider >
              <Sidebar className="flex flex-col h-full">
                <div className="flex-grow overflow-auto">
                  <Tabs defaultValue="preprocessing" className="w-full overflow-auto">
                    <SidebarHeader>
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="preprocessing" className="rounded-lg">Preprocessing</TabsTrigger>
                        <TabsTrigger value="transformation" className="rounded-lg">Transformation</TabsTrigger>
                      </TabsList>
                    </SidebarHeader>
                    <SidebarContent>
                      <TabsContent value="preprocessing" className="mt-0">
                        <div className="flex-1 overflow-auto p-4">
                          <form className="grid gap-4">
                            <div className="grid gap-2">
                              <Label htmlFor="image-upload" className="text-foreground">Upload Images</Label>
                              <div className="flex items-center gap-2">
                                <Input
                                  id="image-upload"
                                  type="file"
                                  multiple
                                  className="w-full text-foreground file:text-foreground file:bg-secondary file:hover:bg-secondary/80"
                                  onChange={async (e) => {
                                    if (e.target.files) {
                                      console.log("Files selected:", e.target.files);
                                      setImageFiles(e.target.files);
                                      await uploadImages(e.target.files);
                                    } else {
                                      console.log("No files selected.");
                                    }
                                  }}
                                />
                                {imagesUploadProgress > 0 && imagesUploadProgress < 100 && (
                                  <div className="mt-2">
                                    <Progress value={imagesUploadProgress} />
                                    <p className="text-sm text-center">{imagesUploadProgress}% uploaded</p>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="grid gap-2">
                              <Label htmlFor="geojson-file" className="text-foreground">Upload GeoJSON file</Label>
                              <div className="flex items-center gap-2">
                                <Input
                                  id="geojson-file"
                                  type="file"
                                  accept=".geojson"
                                  className="w-full text-foreground file:text-foreground file:bg-secondary file:hover:bg-secondary/80"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      setGeojsonFile(file);
                                      await uploadGeojson(file);
                                    }
                                  }}
                                />
                                {geojsonUploadProgress > 0 && geojsonUploadProgress < 100 && (
                                  <div className="mt-2">
                                    <Progress value={geojsonUploadProgress} />
                                    <p className="text-sm text-center">{geojsonUploadProgress}% uploaded</p>
                                  </div>
                                )}
                              </div>
                            </div>
                            <Accordion type="single" collapsible className="w-full">
                              <AccordionItem value="cropping">
                                <AccordionTrigger className="text-foreground">Cropping</AccordionTrigger>
                                <AccordionContent>
                                  <div className="grid gap-4">
                                    <div className="flex items-center space-x-2">
                                      <Switch
                                        id="enable-cropping"
                                        checked={enableCropping}
                                        onCheckedChange={(checked) => setEnableCropping(checked)}
                                      />
                                      <Label htmlFor="enable-cropping" className="text-foreground">Enable Cropping</Label>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label htmlFor="crop-size" className="text-foreground">Crop Size</Label>
                                      <Input
                                        id="crop-size"
                                        type="number"
                                        value={cropSize}
                                        onChange={(e) => setCropSize(Number(e.target.value))}
                                        min={1}
                                        className="text-foreground"
                                      />
                                    </div>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>
                              <AccordionItem value="resizing">
                                <AccordionTrigger className="text-foreground">Resizing</AccordionTrigger>
                                <AccordionContent>
                                  <div className="grid gap-4">
                                    <div className="flex items-center space-x-2">
                                      <Switch
                                        id="enable-resize"
                                        checked={enableResize}
                                        onCheckedChange={(checked) => setEnableResize(checked)}
                                      />
                                      <Label htmlFor="enable-resize" className="text-foreground">Enable Resize</Label>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label htmlFor="resize-image-size" className="text-foreground">Resize Image Size</Label>
                                      <Input
                                        id="resize-image-size"
                                        type="number"
                                        value={resizeImageSize}
                                        onChange={(e) => setResizeImageSize(Number(e.target.value))}
                                        min={1}
                                        className="text-foreground"
                                      />
                                    </div>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>
                            </Accordion>
                          </form>
                        </div>
                      </TabsContent>
                      <TabsContent value="transformation" className="mt-0">
                        <div className="flex-1 overflow-auto p-4">
                          <form className="grid gap-4">
                            <Accordion type="multiple" className="w-full">
                              <AccordionItem value="flip">
                                <AccordionTrigger className="text-foreground">Flip</AccordionTrigger>
                                <AccordionContent>
                                  <div className="grid gap-4">
                                    <div className="flex items-center space-x-2">
                                      <Switch
                                        id="enable-horizontal-flip"
                                        checked={enableHorizontalFlip}
                                        onCheckedChange={(checked) => setEnableHorizontalFlip(checked)}
                                      />
                                      <Label htmlFor="enable-horizontal-flip" className="text-foreground">
                                        Enable Horizontal Flip
                                      </Label>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label
                                        htmlFor="horizontal-flip-probability"
                                        className="text-foreground"
                                      >
                                        Horizontal Flip Probability: {horizontalFlipProbability.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="horizontal-flip-probability"
                                          min={0}
                                          max={1}
                                          step={0.01}
                                          value={[horizontalFlipProbability]}
                                          onValueChange={(value) => setHorizontalFlipProbability(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={horizontalFlipProbability}
                                          onChange={(e) => setHorizontalFlipProbability(Number(e.target.value))}
                                          step={0.01}
                                          min={0}
                                          max={1}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <Switch
                                        id="enable-vertical-flip"
                                        checked={enableVerticalFlip}
                                        onCheckedChange={(checked) => setEnableVerticalFlip(checked)}
                                      />
                                      <Label htmlFor="enable-vertical-flip" className="text-foreground">
                                        Enable Vertical Flip
                                      </Label>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label
                                        htmlFor="vertical-flip-probability"
                                        className="text-foreground"
                                      >
                                        Vertical Flip Probability: {verticalFlipProbability.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="vertical-flip-probability"
                                          min={0}
                                          max={1}
                                          step={0.01}
                                          value={[verticalFlipProbability]}
                                          onValueChange={(value) => setVerticalFlipProbability(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={verticalFlipProbability}
                                          onChange={(e) => setVerticalFlipProbability(Number(e.target.value))}
                                          step={0.01}
                                          min={0}
                                          max={1}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>
                              <AccordionItem value="color-jitter">
                                <AccordionTrigger className="text-foreground">Color Jitter</AccordionTrigger>
                                <AccordionContent>
                                  <div className="grid gap-4">
                                    <div className="flex items-center space-x-2">
                                      <Switch
                                        id="enable-color-jitter"
                                        checked={enableColorJitter}
                                        onCheckedChange={(checked) => setEnableColorJitter(checked)}
                                      />
                                      <Label htmlFor="enable-color-jitter" className="text-foreground">
                                        Enable Color Jitter
                                      </Label>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label
                                        htmlFor="color-jitter-probability"
                                        className="text-foreground"
                                      >
                                        Probability: {colorJitterProbability.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="color-jitter-probability"
                                          min={0}
                                          max={1}
                                          step={0.01}
                                          value={[colorJitterProbability]}
                                          onValueChange={(value) => setColorJitterProbability(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={colorJitterProbability}
                                          onChange={(e) => setColorJitterProbability(Number(e.target.value))}
                                          step={0.01}
                                          min={0}
                                          max={1}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label htmlFor="brightness" className="text-foreground">
                                        Brightness: {brightnessValue.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="brightness"
                                          min={0}
                                          max={1}
                                          step={0.01}
                                          value={[brightnessValue]}
                                          onValueChange={(value) => setBrightnessValue(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={brightnessValue}
                                          onChange={(e) => setBrightnessValue(Number(e.target.value))}
                                          step={0.01}
                                          min={0}
                                          max={1}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label htmlFor="contrast" className="text-foreground">
                                        Contrast: {contrastValue.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="contrast"
                                          min={0}
                                          max={1}
                                          step={0.01}
                                          value={[contrastValue]}
                                          onValueChange={(value) => setContrastValue(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={contrastValue}
                                          onChange={(e) => setContrastValue(Number(e.target.value))}
                                          step={0.01}
                                          min={0}
                                          max={1}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label htmlFor="saturation" className="text-foreground">
                                        Saturation: {saturationValue.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="saturation"
                                          min={0}
                                          max={1}
                                          step={0.01}
                                          value={[saturationValue]}
                                          onValueChange={(value) => setSaturationValue(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={saturationValue}
                                          onChange={(e) => setSaturationValue(Number(e.target.value))}
                                          step={0.01}
                                          min={0}
                                          max={1}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label htmlFor="hue" className="text-foreground">
                                        Hue: {hueValue.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="hue"
                                          min={0}
                                          max={0.5}
                                          step={0.01}
                                          value={[hueValue]}
                                          onValueChange={(value) => setHueValue(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={hueValue}
                                          onChange={(e) => setHueValue(Number(e.target.value))}
                                          step={0.01}
                                          min={0}
                                          max={0.5}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>
                              <AccordionItem value="rotation">
                                <AccordionTrigger className="text-foreground">Rotation</AccordionTrigger>
                                <AccordionContent>
                                  <div className="grid gap-4">
                                    <div className="flex items-center space-x-2">
                                      <Switch
                                        id="enable-rotation"
                                        checked={enableRotation}
                                        onCheckedChange={(checked) => setEnableRotation(checked)}
                                      />
                                      <Label htmlFor="enable-rotation" className="text-foreground">
                                        Enable Rotation
                                      </Label>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label htmlFor="rotation-probability" className="text-foreground">
                                        Probability: {rotationProbability.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="rotation-probability"
                                          min={0}
                                          max={1}
                                          step={0.01}
                                          value={[rotationProbability]}
                                          onValueChange={(value) => setRotationProbability(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={rotationProbability}
                                          onChange={(e) => setRotationProbability(Number(e.target.value))}
                                          step={0.01}
                                          min={0}
                                          max={1}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label
                                        htmlFor="rotation-min-degrees"
                                        className="text-foreground"
                                      >
                                        Min Rotation Degrees: {rotationMinValue}°
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="rotation-min-degrees"
                                          min={-180}
                                          max={0}
                                          step={1}
                                          value={[rotationMinValue]}
                                          onValueChange={(value) => setRotationMinValue(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={rotationMinValue}
                                          onChange={(e) => setRotationMinValue(Number(e.target.value))}
                                          step={1}
                                          min={-180}
                                          max={0}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label
                                        htmlFor="rotation-max-degrees"
                                        className="text-foreground"
                                      >
                                        Max Rotation Degrees: {rotationMaxValue}°
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="rotation-max-degrees"
                                          min={0}
                                          max={360}
                                          step={1}
                                          value={[rotationMaxValue]}
                                          onValueChange={(value) => setRotationMaxValue(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={rotationMaxValue}
                                          onChange={(e) => setRotationMaxValue(Number(e.target.value))}
                                          step={1}
                                          min={0}
                                          max={360}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>
                              <AccordionItem value="random-resized-crop">
                                <AccordionTrigger className="text-foreground">
                                  Random Resized Crop
                                </AccordionTrigger>
                                <AccordionContent>
                                  <div className="grid gap-4">
                                    <div className="flex items-center space-x-2">
                                      <Switch
                                        id="enable-random-resized-crop"
                                        checked={enableRandomResizedCrop}
                                        onCheckedChange={(checked) => setEnableRandomResizedCrop(checked)}
                                      />
                                      <Label
                                        htmlFor="enable-random-resized-crop"
                                        className="text-foreground"
                                      >
                                        Enable Random Resized Crop
                                      </Label>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label
                                        htmlFor="random-resized-crop-probability"
                                        className="text-foreground"
                                      >
                                        Probability: {randomResizedCropProbability.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="random-resized-crop-probability"
                                          min={0}
                                          max={1}
                                          step={0.01}
                                          value={[randomResizedCropProbability]}
                                          onValueChange={(value) =>
                                            setRandomResizedCropProbability(value[0])
                                          }
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={randomResizedCropProbability}
                                          onChange={(e) =>
                                            setRandomResizedCropProbability(Number(e.target.value))
                                          }
                                          step={0.01}
                                          min={0}
                                          max={1}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label
                                        htmlFor="resized-crop-scale-min"
                                        className="text-foreground"
                                      >
                                        Scale Min: {scaleMinValue.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="resized-crop-scale-min"
                                          min={0.08}
                                          max={1}
                                          step={0.01}
                                          value={[scaleMinValue]}
                                          onValueChange={(value) => setScaleMinValue(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={scaleMinValue}
                                          onChange={(e) => setScaleMinValue(Number(e.target.value))}
                                          step={0.01}
                                          min={0.08}
                                          max={1}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label
                                        htmlFor="resized-crop-scale-max"
                                        className="text-foreground"
                                      >
                                        Scale Max: {scaleMaxValue.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="resized-crop-scale-max"
                                          min={0.08}
                                          max={1}
                                          step={0.01}
                                          value={[scaleMaxValue]}
                                          onValueChange={(value) => setScaleMaxValue(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={scaleMaxValue}
                                          onChange={(e) => setScaleMaxValue(Number(e.target.value))}
                                          step={0.01}
                                          min={0.08}
                                          max={1}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>
                              <AccordionItem value="random-affine">
                                <AccordionTrigger className="text-foreground">
                                  Random Affine
                                </AccordionTrigger>
                                <AccordionContent>
                                  <div className="grid gap-4">
                                    <div className="flex items-center space-x-2">
                                      <Switch
                                        id="enable-random-affine"
                                        checked={enableRandomAffine}
                                        onCheckedChange={(checked) => setEnableRandomAffine(checked)}
                                      />
                                      <Label htmlFor="enable-random-affine" className="text-foreground">
                                        Enable Random Affine
                                      </Label>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label
                                        htmlFor="random-affine-probability"
                                        className="text-foreground"
                                      >
                                        Probability: {randomAffineProbability.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="random-affine-probability"
                                          min={0}
                                          max={1}
                                          step={0.01}
                                          value={[randomAffineProbability]}
                                          onValueChange={(value) => setRandomAffineProbability(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={randomAffineProbability}
                                          onChange={(e) =>
                                            setRandomAffineProbability(Number(e.target.value))
                                          }
                                          step={0.01}
                                          min={0}
                                          max={1}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label htmlFor="affine-degrees" className="text-foreground">
                                        Degrees: {affineDegrees}°
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="affine-degrees"
                                          min={0}
                                          max={180}
                                          step={1}
                                          value={[affineDegrees]}
                                          onValueChange={(value) => setAffineDegrees(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={affineDegrees}
                                          onChange={(e) => setAffineDegrees(Number(e.target.value))}
                                          step={1}
                                          min={0}
                                          max={180}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label
                                        htmlFor="affine-translate-x"
                                        className="text-foreground"
                                      >
                                        Translate X: {affineTranslateX.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="affine-translate-x"
                                          min={0}
                                          max={1}
                                          step={0.01}
                                          value={[affineTranslateX]}
                                          onValueChange={(value) => setAffineTranslateX(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={affineTranslateX}
                                          onChange={(e) =>
                                            setAffineTranslateX(Number(e.target.value))
                                          }
                                          step={0.01}
                                          min={0}
                                          max={1}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label
                                        htmlFor="affine-translate-y"
                                        className="text-foreground"
                                      >
                                        Translate Y: {affineTranslateY.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="affine-translate-y"
                                          min={0}
                                          max={1}
                                          step={0.01}
                                          value={[affineTranslateY]}
                                          onValueChange={(value) => setAffineTranslateY(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={affineTranslateY}
                                          onChange={(e) =>
                                            setAffineTranslateY(Number(e.target.value))
                                          }
                                          step={0.01}
                                          min={0}
                                          max={1}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label
                                        htmlFor="affine-scale-x"
                                        className="text-foreground"
                                      >
                                        Scale X: {affineScaleX.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="affine-scale-x"
                                          min={0.5}
                                          max={1.5}
                                          step={0.01}
                                          value={[affineScaleX]}
                                          onValueChange={(value) => setAffineScaleX(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={affineScaleX}
                                          onChange={(e) => setAffineScaleX(Number(e.target.value))}
                                          step={0.01}
                                          min={0.5}
                                          max={1.5}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label
                                        htmlFor="affine-scale-y"
                                        className="text-foreground"
                                      >
                                        Scale Y: {affineScaleY.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="affine-scale-y"
                                          min={0.5}
                                          max={1.5}
                                          step={0.01}
                                          value={[affineScaleY]}
                                          onValueChange={(value) => setAffineScaleY(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={affineScaleY}
                                          onChange={(e) => setAffineScaleY(Number(e.target.value))}
                                          step={0.01}
                                          min={0.5}
                                          max={1.5}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>
                              <AccordionItem value="grayscale-blur">
                                <AccordionTrigger className="text-foreground">
                                  Grayscale &amp; Blur
                                </AccordionTrigger>
                                <AccordionContent>
                                  <div className="grid gap-4">
                                    <div className="flex items-center space-x-2">
                                      <Switch
                                        id="enable-random-grayscale"
                                        checked={enableRandomGrayscale}
                                        onCheckedChange={(checked) => setEnableRandomGrayscale(checked)}
                                      />
                                      <Label
                                        htmlFor="enable-random-grayscale"
                                        className="text-foreground"
                                      >
                                        Enable Random Grayscale
                                      </Label>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label
                                        htmlFor="random-grayscale-probability"
                                        className="text-foreground"
                                      >
                                        Grayscale Probability: {randomGrayscaleProbability.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="random-grayscale-probability"
                                          min={0}
                                          max={1}
                                          step={0.01}
                                          value={[randomGrayscaleProbability]}
                                          onValueChange={(value) =>
                                            setRandomGrayscaleProbability(value[0])
                                          }
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={randomGrayscaleProbability}
                                          onChange={(e) =>
                                            setRandomGrayscaleProbability(Number(e.target.value))
                                          }
                                          step={0.01}
                                          min={0}
                                          max={1}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <Switch
                                        id="enable-gaussian-blur"
                                        checked={enableGaussianBlur}
                                        onCheckedChange={(checked) => setEnableGaussianBlur(checked)}
                                      />
                                      <Label htmlFor="enable-gaussian-blur" className="text-foreground">
                                        Enable Gaussian Blur
                                      </Label>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label
                                        htmlFor="gaussian-blur-probability"
                                        className="text-foreground"
                                      >
                                        Gaussian Blur Probability: {gaussianBlurProbability.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="gaussian-blur-probability"
                                          min={0}
                                          max={1}
                                          step={0.01}
                                          value={[gaussianBlurProbability]}
                                          onValueChange={(value) =>
                                            setGaussianBlurProbability(value[0])
                                          }
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={gaussianBlurProbability}
                                          onChange={(e) =>
                                            setGaussianBlurProbability(Number(e.target.value))
                                          }
                                          step={0.01}
                                          min={0}
                                          max={1}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label
                                        htmlFor="gaussian-blur-kernel"
                                        className="text-foreground"
                                      >
                                        Gaussian Blur Kernel
                                      </Label>
                                      <Input
                                        id="gaussian-blur-kernel"
                                        type="number"
                                        value={gaussianBlurKernel}
                                        onChange={(e) => setGaussianBlurKernel(Number(e.target.value))}
                                        min={1}
                                        step={1}
                                        className="text-foreground"
                                      />
                                    </div>
                                    <div className="grid gap-2">
                                      <Label htmlFor="gaussian-blur-sigma" className="text-foreground">
                                        Gaussian Blur Sigma: {blurSigma.toFixed(2)}
                                      </Label>
                                      <div className="flex items-center gap-2">
                                        <Slider
                                          id="gaussian-blur-sigma"
                                          min={0.1}
                                          max={2}
                                          step={0.1}
                                          value={[blurSigma]}
                                          onValueChange={(value) => setBlurSigma(value[0])}
                                          className="flex-grow"
                                        />
                                        <Input
                                          type="number"
                                          value={blurSigma}
                                          onChange={(e) => setBlurSigma(Number(e.target.value))}
                                          step={0.1}
                                          min={0.1}
                                          max={2}
                                          className="w-20 text-foreground"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>
                              <AccordionItem value="normalization">
                                <AccordionTrigger className="text-foreground">
                                  Normalization
                                </AccordionTrigger>
                                <AccordionContent>
                                  <div className="grid gap-4">
                                    <div className="flex items-center space-x-2">
                                      <Switch
                                        id="enable-normalization"
                                        checked={enableNormalization}
                                        onCheckedChange={(checked) => setEnableNormalization(checked)}
                                      />
                                      <Label htmlFor="enable-normalization" className="text-foreground">
                                        Enable Normalization
                                      </Label>
                                    </div>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>
                            </Accordion>
                          </form>
                        </div>
                      </TabsContent>
                    </SidebarContent>
                  </Tabs>
                </div>
                <SidebarFooter>
                  <div className="border-t p-4">
                    {isPolling && (
                      <div className="mb-4">
                        <Progress value={progress} />
                        <p className="mt-2 text-center">{status} - {progress}%</p>
                      </div>
                    )}
                    <Button
                      className="w-full gap-2"
                      onClick={handleRunPipeline}
                      disabled={uploadedImages.length === 0 || !selectedGeojsonFilename}
                    >
                      <Play className="h-4 w-4" />
                      Run Preprocessing Pipeline
                    </Button>
                    {status && !isPolling && <p className="mt-2 text-center">{status}</p>}
                  </div>
                </SidebarFooter>
              </Sidebar>
              {/* <SidebarTrigger /> */}
            </SidebarProvider>
          </div>


          <div className="flex-1 overflow-auto">

            {showMap && (
              <div className="h-3/4 border overflow-hidden w-full">
                <Map />
              </div>
            )}

            {/* Image Browser */}
            <div className="p-4">
              <h2 className="text-xl font-semibold mb-4">Uploaded Images</h2>
              <div className="flex justify-between items-center mb-4">
                <Input
                  placeholder="Search images..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                  }}
                  className="flex-grow mr-4"
                />
                <Button variant="outline" onClick={downloadAllImages} className="mr-2">
                  Download All
                </Button>
                <Button variant="destructive" onClick={deleteAllImages}>
                  Delete All
                </Button>
              </div>
              {isLoading && <div className="text-center">Loading...</div>}
              {errorMessage && <div className="text-red-500">{errorMessage}</div>}

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Thumbnail</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Date Modified</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {uploadedImages.map((image) => (
                    <TableRow key={image.filename}>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <img
                              alt={image.filename}
                              src={image.thumbnail_url}
                              className="h-16 w-16 object-cover rounded cursor-pointer"
                              onClick={() => {
                                setSelectedImageId(image.filename)
                                setSelectedImage(image.image_url)
                              }}
                            />
                          </DialogTrigger>
                          <DialogContent>
                            <DialogTitle>Image Preview</DialogTitle>
                            <img
                              alt={image.filename}
                              src={image.image_url}
                              className="w-full h-auto"
                            />
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                      <TableCell>{image.filename}</TableCell>
                      <TableCell>{formatFileSize(image.file_size)}</TableCell>
                      <TableCell>{formatDate(image.file_modified_time)}</TableCell>
                      <TableCell>
                        <Button className="mr-2" variant="outline" size="icon" onClick={() => downloadImage(image.filename)}>
                          <Download className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <Trash className="h-4 w-4 text-red-500" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Are you sure you want to delete this image?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <div className="flex justify-end space-x-2">
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteImage(image.filename)}>
                                Delete
                              </AlertDialogAction>
                            </div>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination Controls */}
              <div className="flex justify-between items-center mt-4">
                <Pagination
                  currentPage={currentPage}
                  totalPages={Math.ceil(totalImages / 20)}
                  onPageChange={(page) => fetchUploadedImages(page)}
                />
              </div>
            </div>

            {/* GeoJSON Browser */}
            <div className="p-4">
              <h2 className="text-xl font-semibold mb-4">GeoJSON Files</h2>
              <div className="flex justify-between items-center mb-4">
                <Input
                  placeholder="Search GeoJSON files..."
                  value={geojsonSearchQuery}
                  onChange={(e) => {
                    setGeojsonSearchQuery(e.target.value);
                  }}
                  className="flex-grow mr-4"
                />
                <Button variant="outline" onClick={downloadAllGeojsonFiles} className="mr-2">
                  Download All
                </Button>
                <Button variant="destructive" onClick={deleteAllGeojsonFiles}>
                  Delete All
                </Button>
              </div>
              {isGeojsonLoading && <div className="text-center">Loading...</div>}
              {geojsonErrorMessage && <div className="text-red-500">{geojsonErrorMessage}</div>}

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Date Modified</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {geojsonFiles.map((file) => (
                    <TableRow
                      key={file.filename}
                      className={`cursor-pointer ${selectedGeojsonFilename === file.filename ? ' font-semibold' : ''
                        }`}
                      onClick={() => setSelectedGeojsonFilename(file.filename)}
                    >
                      <TableCell>{file.filename}</TableCell>
                      <TableCell>{formatFileSize(file.file_size)}</TableCell>
                      <TableCell>{formatDate(file.file_modified_time)}</TableCell>
                      <TableCell>
                        <Button
                          className="mr-2"
                          variant="outline"
                          size="icon"
                          onClick={() => downloadGeojsonFile(file.filename)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <Trash className="h-4 w-4 text-red-500" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Are you sure you want to delete this file?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <div className="flex justify-end space-x-2">
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteGeojsonFile(file.filename)}>
                                Delete
                              </AlertDialogAction>
                            </div>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination Controls */}
              <div className="flex justify-between items-center mt-4">
                <Pagination
                  currentPage={currentGeojsonPage}
                  totalPages={Math.ceil(totalGeojsonFiles / 20)}
                  onPageChange={(page) => fetchUploadedGeojsonFiles(page)}
                />
              </div>
            </div>

            {/* Preprocessed Images */}
            <div className="p-4">
              <h2 className="text-xl font-semibold mb-4">Preprocessed Images</h2>
              <div className="flex justify-between items-center mb-4">
                <Input
                  placeholder="Search preprocessed images..."
                  value={preprocessedSearchQuery}
                  onChange={(e) => {
                    setPreprocessedSearchQuery(e.target.value);
                  }}
                  className="flex-grow mr-4"
                />
                <Button variant="outline" onClick={downloadAllPreprocessedImages} className="mr-2">
                  Download All
                </Button>
                <Button variant="destructive" onClick={deleteAllPreprocessedImages}>
                  Delete All
                </Button>
              </div>
              {isPreprocessedLoading && <div className="text-center">Loading...</div>}
              {preprocessedErrorMessage && <div className="text-red-500">{preprocessedErrorMessage}</div>}

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Image</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Date Modified</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preprocessedImages.map((image) => (
                    <TableRow key={image.filename}>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <img
                              alt={image.filename}
                              src={`http://localhost:8000/static/preprocessed-images/thumbnails/${image.filename}`}
                              className="h-16 w-16 object-cover rounded cursor-pointer"
                              onClick={() => {
                                setSelectedImageId(image.filename)
                                // You could set a larger preview if needed
                                setSelectedImage(
                                  `http://localhost:8000/static/preprocessed-images/${image.filename}`
                                )
                              }}
                            />
                          </DialogTrigger>
                          <DialogContent>
                            <DialogTitle>Preprocessed Image Preview</DialogTitle>
                            <img
                              alt={image.filename}
                              src={`http://localhost:8000/static/preprocessed-images/${image.filename}`}
                              className="w-full h-auto"
                            />
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                      <TableCell>{image.filename}</TableCell>
                      <TableCell>{formatFileSize(image.file_size)}</TableCell>
                      <TableCell>{formatDate(image.file_modified_time)}</TableCell>
                      <TableCell>
                        <Button
                          className="mr-2"
                          variant="outline"
                          size="icon"
                          onClick={() => downloadPreprocessedImage(image.filename)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <Trash className="h-4 w-4 text-red-500" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Are you sure you want to delete this image?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <div className="flex justify-end space-x-2">
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deletePreprocessedImage(image.filename)}
                              >
                                Delete
                              </AlertDialogAction>
                            </div>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination Controls */}
              <div className="flex justify-between items-center mt-4">
                <Pagination
                  currentPage={currentPreprocessedPage}
                  totalPages={Math.ceil(totalPreprocessedImages / 20)}
                  onPageChange={(page) => fetchPreprocessedImages(page)}
                />
              </div>
            </div>
          </div>

          {/* <div className="border-t p-4">
              <div className="flex items-center justify-between">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <Eye className="h-4 w-4" />
                  Preview Changes
                </Button>
                <Button size="sm">Save Processed Image</Button>
              </div>
            </div> */}
        </main>
      </div>
    </div>
  )
}