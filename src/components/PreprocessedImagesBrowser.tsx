import React, { useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableCell, TableRow, TableHead } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Download, Trash } from "lucide-react";
import usePreprocessedImages from '../hooks/usePreprocessedImages';
import { formatFileSize, formatDate } from '../utils/formatUtils';
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from '@/components/ui/dialog';
import useSettings from "../hooks/useSettings";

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
  } = usePreprocessedImages();

  const { apiBaseUrl, pageSize } = useSettings();

  useEffect(() => {
    const handlePreprocessedUpdated = () => {
      fetchPreprocessedImages(currentPreprocessedPage || 1);
    };
    window.addEventListener('preprocessedUpdated', handlePreprocessedUpdated);
    return () => window.removeEventListener('preprocessedUpdated', handlePreprocessedUpdated);
  }, [fetchPreprocessedImages, currentPreprocessedPage]);

  return (
    <div className="p-4">
      <h2 className="text-xl font-semibold mb-4">Preprocessed Images</h2>
      <div className="flex justify-between items-center mb-4">
        <Input
          placeholder="Search preprocessed images..."
          value={preprocessedSearchQuery}
          onChange={(e) => setPreprocessedSearchQuery(e.target.value)}
          className="flex-grow mr-4"
        />
        <Button variant="outline" onClick={downloadAllPreprocessedImages} className="mr-2">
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
                      src={`${apiBaseUrl}/static/preprocessed-images/thumbnails/${image.filename}`}
                      className="h-16 w-16 object-cover rounded cursor-pointer"
                    />
                  </DialogTrigger>
                  <DialogContent>
                    <DialogTitle>Preprocessed Image Preview</DialogTitle>
                    <img
                      alt={image.filename}
                      src={`${apiBaseUrl}/static/preprocessed-images/${image.filename}`}
                      className="w-full h-auto"
                    />
                  </DialogContent>
                </Dialog>
              </TableCell>
              <TableCell>{image.filename}</TableCell>
              <TableCell>{formatFileSize(image.file_size)}</TableCell>
              <TableCell>{formatDate(image.file_modified_time)}</TableCell>
              <TableCell>
                <Button className="mr-2" variant="outline" size="icon" onClick={() => downloadPreprocessedImage(image.filename)}>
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
                      <AlertDialogAction onClick={() => deletePreprocessedImage(image.filename)}>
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
          currentPage={currentPreprocessedPage}
          totalPages={Math.ceil(totalPreprocessedImages / pageSize)}
          onPageChange={(page) => fetchPreprocessedImages(page)}
        />
      </div>
    </div>
  );
}
