import React, { useEffect, useState, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableCell, TableRow, TableHead } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Download, Trash, SortAsc, SortDesc, Image as ImageIcon } from "lucide-react";
import usePreprocessedImages from '../hooks/usePreprocessedImages';
import { formatFileSize, formatDate } from '../utils/formatUtils';
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from '@/components/ui/dialog';
import useSettings from "../hooks/useSettings";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

export default function PreprocessedImagesBrowser() {
  const {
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
    sortField,
    sortDirection,
    handleSortChange
  } = usePreprocessedImages();

  const { apiBaseUrl, pageSize } = useSettings();
  
  // Keep selected images as local state
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  
  // Methods for multi-select functionality
  const toggleSelectAll = () => {
    if (selectedImages.length === preprocessedImages.length) {
      setSelectedImages([]);
    } else {
      setSelectedImages(preprocessedImages.map(img => img.filename));
    }
  };
  
  const toggleSelectImage = (imageName: string) => {
    if (selectedImages.includes(imageName)) {
      setSelectedImages(prev => prev.filter(name => name !== imageName));
    } else {
      setSelectedImages(prev => [...prev, imageName]);
    }
  };
  
  // Method to download selected images
  const downloadSelectedImages = async () => {
    if (selectedImages.length === 0) {
      alert("Please select at least one image to download");
      return;
    }
    
    try {
      // This would need a backend API to support multiple downloads
      // For now, download them one by one
      for (const imageName of selectedImages) {
        await downloadPreprocessedImage(imageName);
      }
    } catch (error) {
      console.error('Error downloading selected images:', error);
    }
  };
  
  // Method to delete selected images
  const deleteSelectedImages = async () => {
    if (selectedImages.length === 0) {
      alert("Please select at least one image to delete");
      return;
    }
    
    try {
      for (const imageName of selectedImages) {
        await deletePreprocessedImage(imageName);
      }
      setSelectedImages([]);
      fetchPreprocessedImages(currentPreprocessedPage);
    } catch (error) {
      console.error('Error deleting selected images:', error);
    }
  };

  useEffect(() => {
    const handlePreprocessedUpdated = () => {
      fetchPreprocessedImages(currentPreprocessedPage || 1);
    };
    window.addEventListener('preprocessedUpdated', handlePreprocessedUpdated);
    return () => window.removeEventListener('preprocessedUpdated', handlePreprocessedUpdated);
  }, [fetchPreprocessedImages, currentPreprocessedPage]);
  
  // Clear selected images when the images list changes
  useEffect(() => {
    setSelectedImages([]);
  }, [preprocessedImages]);

  return (
    <div className="p-4">
      <div className="rounded-lg border-2 border-transparent transition-all duration-200 ease-in-out">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Preprocessed Images</h2>
          <Badge variant="secondary" className="ml-2">
            {totalPreprocessedImages} {totalPreprocessedImages === 1 ? 'image' : 'images'}
          </Badge>
        </div>
        
        <div className="flex flex-col gap-4 mb-4">
          <div className="flex justify-between items-center">
            <div className="flex gap-2 items-center flex-1">
              <Input
                placeholder="Search preprocessed images..."
                value={preprocessedSearchQuery}
                onChange={(e) => setPreprocessedSearchQuery(e.target.value)}
                className="flex-grow mr-2"
              />
              <Select value={sortField} onValueChange={(value) => handleSortChange(value)}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="filename">Filename</SelectItem>
                  <SelectItem value="file_size">Size</SelectItem>
                  <SelectItem value="file_modified_time">Date Modified</SelectItem>
                </SelectContent>
              </Select>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => handleSortChange(sortField, sortDirection === "asc" ? "desc" : "asc")}
              >
                {sortDirection === "asc" ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />}
              </Button>
            </div>
            
            <div className="flex gap-2">
              {selectedImages.length > 0 ? (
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
              ) : (
                <>
                  <Button variant="outline" onClick={downloadAllPreprocessedImages} className="mr-2">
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
                          Are you sure you want to delete all preprocessed images?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <div className="flex justify-end space-x-2">
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={deleteAllPreprocessedImages}>
                          Delete All
                        </AlertDialogAction>
                      </div>
                    </AlertDialogContent>
                  </AlertDialog>
                </>
              )}
            </div>
          </div>
        </div>
        
        {isPreprocessedLoading ? (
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
        ) : preprocessedErrorMessage ? (
          <div className="text-red-500 p-4 border border-red-200 rounded-md bg-red-50 dark:bg-red-900/20">
            {preprocessedErrorMessage}
          </div>
        ) : preprocessedImages.length === 0 ? (
          <Card className="bg-muted/40">
            <CardContent className="pt-6 flex flex-col items-center justify-center min-h-[200px]">
              <ImageIcon className="h-12 w-12 text-muted-foreground mb-4" />
              <CardTitle className="text-lg mb-2">No Preprocessed Images Found</CardTitle>
              <CardDescription>
                Run the preprocessing pipeline to generate preprocessed images.
              </CardDescription>
            </CardContent>
          </Card>
        ) : (
          <Table className="border rounded-md">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[40px]">
                  <Checkbox 
                    checked={preprocessedImages.length > 0 && selectedImages.length === preprocessedImages.length} 
                    onCheckedChange={toggleSelectAll} 
                    aria-label="Select all images"
                  />
                </TableHead>
                <TableHead>Image</TableHead>
                <TableHead className="cursor-pointer" onClick={() => handleSortChange("filename")}>
                  Name {sortField === "filename" && (sortDirection === "asc" ? <SortAsc className="inline h-3 w-3" /> : <SortDesc className="inline h-3 w-3" />)}
                </TableHead>
                <TableHead className="cursor-pointer" onClick={() => handleSortChange("file_size")}>
                  Size {sortField === "file_size" && (sortDirection === "asc" ? <SortAsc className="inline h-3 w-3" /> : <SortDesc className="inline h-3 w-3" />)}
                </TableHead>
                <TableHead className="cursor-pointer" onClick={() => handleSortChange("file_modified_time")}>
                  Date Modified {sortField === "file_modified_time" && (sortDirection === "asc" ? <SortAsc className="inline h-3 w-3" /> : <SortDesc className="inline h-3 w-3" />)}
                </TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.isArray(preprocessedImages) && preprocessedImages.map((image) => (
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
                          src={`${apiBaseUrl}/static/preprocessed-images/thumbnails/${image.filename ? image.filename.split('.')[0] : ''}.jpg`}
                          className="h-16 w-16 object-cover rounded cursor-pointer hover:opacity-80 transition-opacity"
                        />
                      </DialogTrigger>
                      <DialogContent>
                        <DialogTitle>Preprocessed Image Preview</DialogTitle>
                        <img
                          alt={image.filename}
                          src={`${apiBaseUrl}/preview-image/${image.filename}?source=preprocessed`}
                          className="w-full h-auto"
                          loading="lazy"
                        />
                        <div className="text-sm text-muted-foreground mt-2">
                          Note: Showing JPG preview. <a href={`${apiBaseUrl}/static/preprocessed-images/${image.filename}`} download={image.filename} className="text-primary hover:underline">Download original</a> for full quality.
                        </div>
                      </DialogContent>
                    </Dialog>
                  </TableCell>
                  <TableCell className="font-medium">{image.filename}</TableCell>
                  <TableCell>{formatFileSize(image.file_size)}</TableCell>
                  <TableCell>{formatDate(image.file_modified_time)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button className="mr-1" variant="outline" size="icon" onClick={() => downloadPreprocessedImage(image.filename)} title="Download">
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
                            <AlertDialogAction onClick={() => deletePreprocessedImage(image.filename)}>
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
        
        {preprocessedImages.length > 0 && (
          <div className="flex justify-between items-center mt-4">
            <div className="text-sm text-muted-foreground">
              {selectedImages.length > 0 ? 
                `${selectedImages.length} of ${totalPreprocessedImages} selected` : 
                `Showing ${preprocessedImages.length} of ${totalPreprocessedImages} images`}
            </div>
            <Pagination
              currentPage={currentPreprocessedPage}
              totalPages={Math.ceil(totalPreprocessedImages / pageSize)}
              onPageChange={(page) => fetchPreprocessedImages(page)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
