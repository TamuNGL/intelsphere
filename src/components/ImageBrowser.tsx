import React, { useEffect, useState, useCallback, useRef } from 'react';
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
    Upload,
    Loader2,
    SortAsc,
    SortDesc,
    Image as ImageIcon,
    CheckSquare,
    Square,
} from "lucide-react"
import { Progress } from '@/components/ui/progress';
import { formatFileSize, formatDate } from '../utils/formatUtils';
import useImages from '../hooks/useImages';
import useSettings from '../hooks/useSettings';
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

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
    
    // New state for multi-select functionality
    const [selectedImages, setSelectedImages] = useState<string[]>([]);
    const [sortField, setSortField] = useState<string>("filename");
    const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
    const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
    const dropZoneRef = useRef<HTMLDivElement>(null);
    
    const handleSort = (field: string) => {
        if (sortField === field) {
            setSortDirection(sortDirection === "asc" ? "desc" : "asc");
        } else {
            setSortField(field);
            setSortDirection("asc");
        }
        
        // Sort the images
        const sortedImages = [...uploadedImages].sort((a, b) => {
            const valueA = a[field];
            const valueB = b[field];
            
            if (sortDirection === "asc") {
                return valueA > valueB ? 1 : -1;
            } else {
                return valueA < valueB ? 1 : -1;
            }
        });
        
        setUploadedImages(sortedImages);
    };

    const uploadImages = async (files: FileList | null) => {
        if (!files || files.length === 0) {
            toast.error("Please select at least one image to upload.");
            return;
        }

        try {
            setIsLoading(true);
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
                        try {
                            const response = JSON.parse(xhr.responseText);
                            const uploaded = response?.uploaded_files || [];
                            if (!Array.isArray(uploaded)) {
                                throw new Error("'uploaded_files' is not an array in the response");
                            }
                            console.log('Uploaded files:', uploaded);
                            
                            // Fetch the most recent image data instead of constructing it manually
                            fetchUploadedImages(1);
                            
                            if (!selectedImageId && uploaded.length > 0) {
                                setSelectedImageId(uploaded[0]);
                                // We'll get the full URL from the API response after fetching
                            }
                            
                            // Replace alert with toast notification
                            toast.success(`${uploaded.length} image${uploaded.length === 1 ? '' : 's'} uploaded successfully!`, {
                                description: "Your images are now available in the gallery."
                            });
                            
                            setImagesUploadProgress(0); // Reset progress after successful upload

                            // Clear previews and selected files
                            setImagePreviews([]);
                            setImageFiles(null);
                            
                            // Dispatch a custom event to notify other components that images have been uploaded
                            window.dispatchEvent(new Event('imagesUploaded'));
                            
                            resolve();
                        } catch (error) {
                            console.error('Error parsing response:', error);
                            toast.error('Failed to process upload response', { 
                                description: 'Please check the console for details.'
                            });
                            setImagesUploadProgress(0);
                            reject(error);
                        }
                    } else {
                        console.error('Error:', xhr.responseText);
                        toast.error('Failed to upload images', {
                            description: 'Please check the console for details.'
                        });
                        setImagesUploadProgress(0); // Reset progress on error
                        reject(new Error(`Upload failed with status ${xhr.status}`));
                    }
                });

                xhr.addEventListener('error', () => {
                    console.error('Error:', xhr.responseText);
                    toast.error('Failed to upload images', {
                        description: 'Please check the console for details.'
                    });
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
        } finally {
            setIsLoading(false);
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
    
    const downloadSelectedImages = async () => {
        if (selectedImages.length === 0) {
            toast.warning("Please select at least one image to download");
            return;
        }
        
        try {
            // This would need to be implemented on the backend
            // For now, we'll just download them one by one
            for (const imageName of selectedImages) {
                await downloadImage(imageName);
            }
        } catch (error) {
            console.error('Error downloading selected images:', error);
        }
    };

    const deleteImage = async (imageName: string) => {
        try {
            await axios.delete(`${apiBaseUrl}/delete-image/${imageName}`)
            // Refresh the list after deletion
            fetchUploadedImages(currentPage)
            // Remove from selected images if it was selected
            setSelectedImages(prev => prev.filter(name => name !== imageName));
            
            // Dispatch a custom event to notify other components that images have been deleted
            window.dispatchEvent(new Event('imagesDeleted'));
        } catch (error) {
            console.error('Error deleting image:', error)
        }
    };

    const deleteAllImages = async () => {
        try {
            await axios.delete(`${apiBaseUrl}/delete-all-images/`);
            fetchUploadedImages(currentPage);
            setSelectedImages([]);
            
            // Dispatch a custom event to notify other components that all images have been deleted
            window.dispatchEvent(new Event('imagesDeleted'));
        } catch (error) {
            console.error('Error deleting all images:', error);
        }
    };
    
    const deleteSelectedImages = async () => {
        if (selectedImages.length === 0) {
            toast.warning("Please select at least one image to delete");
            return;
        }
        
        try {
            for (const imageName of selectedImages) {
                await deleteImage(imageName);
            }
            setSelectedImages([]);
            fetchUploadedImages(currentPage);
            
            // We don't need an additional event here since deleteImage already dispatches the event
        } catch (error) {
            console.error('Error deleting selected images:', error);
        }
    };
    
    const toggleSelectAll = () => {
        if (selectedImages.length === uploadedImages.length) {
            setSelectedImages([]);
        } else {
            setSelectedImages(uploadedImages.map(img => img.filename));
        }
    };
    
    const toggleSelectImage = (imageName: string) => {
        if (selectedImages.includes(imageName)) {
            setSelectedImages(prev => prev.filter(name => name !== imageName));
        } else {
            setSelectedImages(prev => [...prev, imageName]);
        }
    };
    
    // Drag and drop handlers
    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDraggingOver(true);
    }, []);
    
    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDraggingOver(false);
    }, []);
    
    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDraggingOver(false);
        
        if (e.dataTransfer.files) {
            uploadImages(e.dataTransfer.files);
        }
    }, [uploadImages]);
    
    // Set up event listeners for the dropzone
    useEffect(() => {
        const dropZone = dropZoneRef.current;
        if (!dropZone) return;
        
        dropZone.addEventListener('dragover', handleDragOver as unknown as EventListener);
        dropZone.addEventListener('dragleave', handleDragLeave as unknown as EventListener);
        dropZone.addEventListener('drop', handleDrop as unknown as EventListener);
        
        return () => {
            dropZone.removeEventListener('dragover', handleDragOver as unknown as EventListener);
            dropZone.removeEventListener('dragleave', handleDragLeave as unknown as EventListener);
            dropZone.removeEventListener('drop', handleDrop as unknown as EventListener);
        };
    }, [dropZoneRef, handleDragOver, handleDragLeave, handleDrop]);

    return (
        <div className="p-4" ref={dropZoneRef}>
            <div className={`rounded-lg border-2 ${isDraggingOver ? 'border-primary border-dashed bg-secondary/20' : 'border-transparent'} transition-all duration-200 ease-in-out`}>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold">Uploaded Images</h2>
                    <Badge variant="secondary" className="ml-2">
                        {totalImages} {totalImages === 1 ? 'image' : 'images'}
                    </Badge>
                </div>
                
                <div className="flex flex-col gap-4 mb-4">
                    <div className="flex justify-between items-center">
                        <div className="flex gap-2 items-center flex-1">
                            <Input
                                placeholder="Search images..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="flex-grow mr-2"
                            />
                        </div>
                        
                        <div className="flex gap-2">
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
                                <Upload className="h-4 w-4 mr-2" /> Upload Images
                            </Button>
                            
                            {selectedImages.length > 0 && (
                                <>
                                    <Button variant="outline" onClick={downloadSelectedImages} className="mr-2">
                                        <Download className="h-4 w-4 mr-2" /> Download Selected ({selectedImages.length})
                                    </Button>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="destructive">
                                                <Trash className="h-4 w-4 mr-2" /> Delete Selected ({selectedImages.length})
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>
                                                    Delete {selectedImages.length} selected images?
                                                </AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    This action cannot be undone.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <div className="flex justify-end space-x-2">
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={deleteSelectedImages}>
                                                    Delete
                                                </AlertDialogAction>
                                            </div>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </>
                            )}
                            
                            {selectedImages.length === 0 && (
                                <>
                                    <Button variant="outline" onClick={downloadAllImages} className="mr-2">
                                        <Download className="h-4 w-4 mr-2" /> Download All
                                    </Button>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="destructive">
                                                <Trash className="h-4 w-4 mr-2" /> Delete All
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
                                </>
                            )}
                        </div>
                    </div>
                    
                    {imagesUploadProgress > 0 && imagesUploadProgress < 100 && (
                        <div className="mt-2">
                            <Progress value={imagesUploadProgress} />
                            <p className="text-sm text-center">{imagesUploadProgress}% uploaded</p>
                        </div>
                    )}
                </div>
                
                {isLoading ? (
                    <div className="space-y-4">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <div className="flex items-center space-x-4" key={i}>
                                <Skeleton className="h-16 w-16 rounded" />
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-[200px]" />
                                    <Skeleton className="h-4 w-[150px]" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : errorMessage ? (
                    <div className="text-red-500 p-4 border border-red-200 rounded-md bg-red-50 dark:bg-red-900/20">
                        {errorMessage}
                    </div>
                ) : uploadedImages.length === 0 ? (
                    <Card className="bg-muted/40">
                        <CardContent className="pt-6 flex flex-col items-center justify-center min-h-[200px]">
                            <ImageIcon className="h-12 w-12 text-muted-foreground mb-4" />
                            <CardTitle className="text-lg mb-2">No Images Found</CardTitle>
                            <CardDescription>
                                Upload images to get started or change your search query.
                            </CardDescription>
                            <Button 
                                variant="outline" 
                                className="mt-4"
                                onClick={() => document.getElementById("image-upload")?.click()}
                            >
                                <Upload className="h-4 w-4 mr-2" /> Upload Images
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <Table className="border rounded-md">
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[40px]">
                                    <Checkbox 
                                        checked={uploadedImages.length > 0 && selectedImages.length === uploadedImages.length} 
                                        onCheckedChange={toggleSelectAll} 
                                        aria-label="Select all images"
                                    />
                                </TableHead>
                                <TableHead>Thumbnail</TableHead>
                                <TableHead className="cursor-pointer" onClick={() => handleSort("filename")}>
                                    Name {sortField === "filename" && (sortDirection === "asc" ? <SortAsc className="inline h-3 w-3" /> : <SortDesc className="inline h-3 w-3" />)}
                                </TableHead>
                                <TableHead className="cursor-pointer" onClick={() => handleSort("file_size")}>
                                    Size {sortField === "file_size" && (sortDirection === "asc" ? <SortAsc className="inline h-3 w-3" /> : <SortDesc className="inline h-3 w-3" />)}
                                </TableHead>
                                <TableHead className="cursor-pointer" onClick={() => handleSort("file_modified_time")}>
                                    Date Modified {sortField === "file_modified_time" && (sortDirection === "asc" ? <SortAsc className="inline h-3 w-3" /> : <SortDesc className="inline h-3 w-3" />)}
                                </TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {Array.isArray(uploadedImages) && uploadedImages.map((image) => (
                                image && image.filename ? (
                                <TableRow key={image.filename} className={selectedImages.includes(image.filename) ? "bg-muted/40" : ""}>
                                    <TableCell>
                                        <Checkbox 
                                            checked={selectedImages.includes(image.filename)} 
                                            onCheckedChange={() => toggleSelectImage(image.filename)} 
                                            aria-label={`Select ${image.filename}`}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <Dialog>
                                            <DialogTrigger asChild>
                                                <img
                                                    alt={image.filename}
                                                    src={image.thumbnail_url}
                                                    className="h-16 w-16 object-cover rounded cursor-pointer hover:opacity-80 transition-opacity"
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
                                                    src={image && image.filename && (image.filename.toLowerCase().endsWith('.tif') || image.filename.toLowerCase().endsWith('.tiff')) 
                                                        ? `${apiBaseUrl}/preview-image/${image.filename}?source=original`
                                                        : image.image_url}
                                                    className="w-full h-auto"
                                                    loading="lazy"
                                                />
                                                {image && image.filename && (image.filename.toLowerCase().endsWith('.tif') || image.filename.toLowerCase().endsWith('.tiff')) && (
                                                    <div className="text-sm text-muted-foreground mt-2">
                                                        Note: Showing JPG preview. <a href={`${apiBaseUrl}/download-image/${image.filename}`} download={image.filename} className="text-primary hover:underline">Download original</a> for full quality.
                                                    </div>
                                                )}
                                            </DialogContent>
                                        </Dialog>
                                    </TableCell>
                                    <TableCell className="font-medium">{image.filename}</TableCell>
                                    <TableCell>{formatFileSize(image.file_size)}</TableCell>
                                    <TableCell>{formatDate(image.file_modified_time)}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1">
                                            <Button className="mr-1" variant="outline" size="icon" onClick={() => downloadImage(image.filename)} title="Download">
                                                <Download className="h-4 w-4" />
                                            </Button>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon" title="Delete">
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
                                        </div>
                                    </TableCell>
                                </TableRow>
                                ) : null
                            ))}
                        </TableBody>
                    </Table>
                )}
                
                {uploadedImages.length > 0 && (
                    <div className="flex justify-between items-center mt-4">
                        <div className="text-sm text-muted-foreground">
                            {selectedImages.length > 0 ? 
                                `${selectedImages.length} of ${totalImages} selected` : 
                                `Showing ${uploadedImages.length} of ${totalImages} images`}
                        </div>
                        <Pagination
                            currentPage={currentPage}
                            totalPages={Math.ceil(totalImages / pageSize)}
                            onPageChange={(page) => fetchUploadedImages(page)}
                        />
                    </div>
                )}
                
                {isDraggingOver && (
                    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center pointer-events-none">
                        <div className="bg-card border-2 border-dashed border-primary rounded-lg p-12 text-center">
                            <Upload className="h-12 w-12 mx-auto mb-4 text-primary" />
                            <h3 className="text-xl font-semibold mb-2">Drop images to upload</h3>
                            <p className="text-muted-foreground">Release to upload your files</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
