import React, { useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableCell, TableRow, TableHead } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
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
    Download,
    Trash,
} from "lucide-react"
import { Progress } from '@/components/ui/progress';
import { formatFileSize, formatDate } from '../utils/formatUtils';
import useImages from '../hooks/useImages';
import useSettings from '../hooks/useSettings';

import axios from 'axios';

export default function ImageBrowser() {
    const {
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
        selectedImage, setSelectedImage
    } = useImages();
    const { apiBaseUrl, pageSize } = useSettings();

    const uploadImages = async (files: FileList | null) => {
        if (!files || files.length === 0) {
            alert('Please select at least one image to upload.');
            return;
        }

        try {
            await new Promise<void>((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                xhr.open('POST', `${apiBaseUrl}/upload-images/`);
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

    const fetchUploadedImages = async (page = 1) => {
        setIsLoading(true);
        try {
            const response = await axios.get(`${apiBaseUrl}/uploaded-images/`, {
                params: { page, page_size: pageSize, search: searchQuery },
            });
            const { images, total } = response.data;
            setUploadedImages(images);
            setTotalImages(total);
            setCurrentPage(page);
        } catch (error) {
            setErrorMessage('Failed to load images.');
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchUploadedImages(1);
    }, [searchQuery]);

    // Add this new effect to listen for settings changes
    useEffect(() => {
        const handleSettingsUpdated = () => {
            fetchUploadedImages(currentPage || 1);
        };
        
        // Listen for both events
        window.addEventListener('settingsUpdated', handleSettingsUpdated);
        window.addEventListener('settingsChanged', handleSettingsUpdated);
        
        return () => {
            window.removeEventListener('settingsUpdated', handleSettingsUpdated);
            window.removeEventListener('settingsChanged', handleSettingsUpdated);
        };
    }, [fetchUploadedImages, currentPage]);
    
    // Re-fetch when settings change
    useEffect(() => {
        fetchUploadedImages(currentPage || 1);
    }, [apiBaseUrl, pageSize]);

    const downloadImage = async (imageName: string) => {
        try {
            const response = await axios.get(`${apiBaseUrl}/download-image/${imageName}`, {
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

    const downloadAllImages = async () => {
        try {
            const response = await axios.get(`${apiBaseUrl}/download-all-images/`, {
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

    const deleteImage = async (imageName: string) => {
        try {
            await axios.delete(`${apiBaseUrl}/delete-image/${imageName}`)
            // Refresh the list after deletion
            fetchUploadedImages(currentPage)
        } catch (error) {
            console.error('Error deleting image:', error)
        }
    };

    const deleteAllImages = async () => {
        try {
            await axios.delete(`${apiBaseUrl}/delete-all-images/`);
            fetchUploadedImages(currentPage);
        } catch (error) {
            console.error('Error deleting all images:', error);
        }
    };

    return (
        <div className="p-4">
            <h2 className="text-xl font-semibold mb-4">Uploaded Images</h2>
            <div className="flex justify-between items-center mb-4">
                <Input
                    placeholder="Search images..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-grow mr-4"
                />
                <input
                    id="image-upload"
                    type="file"
                    multiple
                    className="hidden"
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
                <Button onClick={() => document.getElementById("image-upload")?.click()} className='mr-2'>
                    Upload Images
                </Button>
                {imagesUploadProgress > 0 && imagesUploadProgress < 100 && (
                    <div className="mt-2">
                        <Progress value={imagesUploadProgress} />
                        <p className="text-sm text-center">{imagesUploadProgress}% uploaded</p>
                    </div>
                )}
                <Button variant="outline" onClick={downloadAllImages} className="mr-2">
                    Download All
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive">
                      Delete All
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Are you sure you want to delete all uploaded images?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="flex justify-end space-x-2">
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={deleteAllImages}>
                        Delete All
                      </AlertDialogAction>
                    </div>
                  </AlertDialogContent>
                </AlertDialog>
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
            <div className="flex justify-between items-center mt-4">
                <Pagination
                    currentPage={currentPage}
                    totalPages={Math.ceil(totalImages / pageSize)}
                    onPageChange={(page) => fetchUploadedImages(page)}
                />
            </div>
        </div>
    );
}
