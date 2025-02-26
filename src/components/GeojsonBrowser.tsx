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
} from "@/components/ui/alert-dialog";
import { Download, Trash } from "lucide-react";
import { Progress } from '@/components/ui/progress';
import { formatFileSize, formatDate } from '../utils/formatUtils';

export default function GeojsonBrowser({ geojson }: { geojson: ReturnType<typeof import("../hooks/useGeojson").default> }) {
    const {
        geojsonUploadProgress,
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
    } = geojson;

    // Refresh on custom event after geojson is transformed in the pipeline
    useEffect(() => {
        const handleGeojsonUpdated = () => {
            fetchUploadedGeojsonFiles(currentGeojsonPage || 1);
        };
        window.addEventListener('geojsonUpdated', handleGeojsonUpdated);
        return () => window.removeEventListener('geojsonUpdated', handleGeojsonUpdated);
    }, [fetchUploadedGeojsonFiles, currentGeojsonPage]);

    // Add this new effect to listen for settings changes
    useEffect(() => {
        const handleSettingsUpdated = () => {
            fetchUploadedGeojsonFiles(currentGeojsonPage || 1);
        };
        
        // Listen for both events
        window.addEventListener('settingsUpdated', handleSettingsUpdated);
        window.addEventListener('settingsChanged', handleSettingsUpdated);
        
        return () => {
            window.removeEventListener('settingsUpdated', handleSettingsUpdated);
            window.removeEventListener('settingsChanged', handleSettingsUpdated);
        };
    }, [fetchUploadedGeojsonFiles, currentGeojsonPage]);

    useEffect(() => {
        fetchUploadedGeojsonFiles(1);
    }, [geojsonSearchQuery]);

    return (
        <div className="p-4">
            <h2 className="text-xl font-semibold mb-4">GeoJSON Files</h2>
            <div className="flex justify-between items-center mb-4">
                <Input
                    placeholder="Search GeoJSON files..."
                    value={geojsonSearchQuery}
                    onChange={(e) => setGeojsonSearchQuery(e.target.value)}
                    className="flex-grow mr-4"
                />
                <input
                    id="hidden-geojson-file"
                    type="file"
                    accept=".geojson"
                    className="hidden"
                    onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                            await uploadGeojson(file);
                            e.target.value = '';
                        }
                    }}
                />
                <Button className="mr-2" onClick={() => document.getElementById("hidden-geojson-file")?.click()}>
                    Upload GeoJSON File
                </Button>
                {geojsonUploadProgress > 0 && geojsonUploadProgress < 100 && (
                    <div className="mt-2">
                        <Progress value={geojsonUploadProgress} />
                        <p className="text-sm text-center">{geojsonUploadProgress}% uploaded</p>
                    </div>
                )}
                <Button variant="outline" onClick={downloadAllGeojsonFiles} className="mr-2">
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
                        Are you sure you want to delete all GeoJSON files?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="flex justify-end space-x-2">
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={deleteAllGeojsonFiles}>
                        Delete All
                      </AlertDialogAction>
                    </div>
                  </AlertDialogContent>
                </AlertDialog>
            </div>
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
                            className={`cursor-pointer ${selectedGeojsonFilename === file.filename ? 'font-semibold' : ''}`}
                            onClick={() => setSelectedGeojsonFilename(file.filename)}
                        >
                            <TableCell>{file.filename}</TableCell>
                            <TableCell>{formatFileSize(file.file_size)}</TableCell>
                            <TableCell>{formatDate(file.file_modified_time)}</TableCell>
                            <TableCell>
                                <Button className="mr-2" variant="outline" size="icon" onClick={() => downloadGeojsonFile(file.filename)}>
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
            <div className="flex justify-between items-center mt-4">
                <Pagination
                    currentPage={currentGeojsonPage}
                    totalPages={Math.ceil(totalGeojsonFiles / geojson.pageSize)}
                    onPageChange={(page) => fetchUploadedGeojsonFiles(page)}
                />
            </div>
        </div>
    );
}
