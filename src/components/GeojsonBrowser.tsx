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
} from "@/components/ui/alert-dialog";
import { Download, Trash, Upload, SortAsc, SortDesc, FileJson, Loader2 } from "lucide-react";
import { Progress } from '@/components/ui/progress';
import { formatFileSize, formatDate } from '../utils/formatUtils';
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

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
        isLoadingGeojsonFiles,
        sortField,
        sortDirection,
        handleSortChange
    } = geojson;

    // Add state for multi-select
    const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
    const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
    const dropZoneRef = useRef<HTMLDivElement>(null);
    
    // Multi-select functionality
    const toggleSelectAll = () => {
        if (selectedFiles.length === geojsonFiles.length) {
            setSelectedFiles([]);
        } else {
            setSelectedFiles(geojsonFiles.map(file => file.filename));
        }
    };
    
    const toggleSelectFile = (filename: string) => {
        if (selectedFiles.includes(filename)) {
            setSelectedFiles(prev => prev.filter(name => name !== filename));
        } else {
            setSelectedFiles(prev => [...prev, filename]);
        }
    };
    
    // Method to download selected files
    const downloadSelectedFiles = async () => {
        if (selectedFiles.length === 0) {
            alert("Please select at least one file to download");
            return;
        }
        
        try {
            // For now, download them one by one
            for (const filename of selectedFiles) {
                await downloadGeojsonFile(filename);
            }
        } catch (error) {
            console.error('Error downloading selected files:', error);
        }
    };
    
    // Method to delete selected files
    const deleteSelectedFiles = async () => {
        if (selectedFiles.length === 0) {
            alert("Please select at least one file to delete");
            return;
        }
        
        try {
            for (const filename of selectedFiles) {
                await deleteGeojsonFile(filename);
            }
            setSelectedFiles([]);
        } catch (error) {
            console.error('Error deleting selected files:', error);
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
        
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            // Filter for geojson files
            const geojsonFile = Array.from(e.dataTransfer.files).find(file => 
                file.name.endsWith('.geojson') || file.type === 'application/geo+json'
            );
            
            if (geojsonFile) {
                uploadGeojson(geojsonFile);
            } else {
                alert('Please drop a valid GeoJSON file (.geojson)');
            }
        }
    }, [uploadGeojson]);
    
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
    }, [geojsonSearchQuery, fetchUploadedGeojsonFiles]);
    
    // Clear selected files when geojsonFiles changes
    useEffect(() => {
        setSelectedFiles([]);
    }, [geojsonFiles]);

    return (
        <div className="p-4" ref={dropZoneRef}>
            <div className={`rounded-lg border-2 ${isDraggingOver ? 'border-primary border-dashed bg-secondary/20' : 'border-transparent'} transition-all duration-200 ease-in-out`}>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold">GeoJSON Files</h2>
                    <Badge variant="secondary" className="ml-2">
                        {totalGeojsonFiles} {totalGeojsonFiles === 1 ? 'file' : 'files'}
                    </Badge>
                </div>
                
                <div className="flex flex-col gap-4 mb-4">
                    <div className="flex justify-between items-center">
                        <div className="flex gap-2 items-center flex-1">
                            <Input
                                placeholder="Search GeoJSON files..."
                                value={geojsonSearchQuery}
                                onChange={(e) => setGeojsonSearchQuery(e.target.value)}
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
                            <input
                                id="hidden-geojson-file"
                                type="file"
                                accept=".geojson,application/geo+json"
                                className="hidden"
                                onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                        await uploadGeojson(file);
                                        e.target.value = '';
                                    }
                                }}
                            />
                            <Button onClick={() => document.getElementById("hidden-geojson-file")?.click()} className='mr-2'>
                                <Upload className="h-4 w-4 mr-2" /> Upload GeoJSON
                            </Button>
                            
                            {selectedFiles.length > 0 ? (
                                <>
                                    <Button variant="outline" onClick={downloadSelectedFiles} className="mr-2">
                                        <Download className="h-4 w-4 mr-2" /> Download Selected ({selectedFiles.length})
                                    </Button>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="destructive">
                                                <Trash className="h-4 w-4 mr-2" /> Delete Selected ({selectedFiles.length})
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>
                                                    Delete {selectedFiles.length} selected files?
                                                </AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    This action cannot be undone.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <div className="flex justify-end space-x-2">
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={deleteSelectedFiles}>
                                                    Delete
                                                </AlertDialogAction>
                                            </div>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </>
                            ) : (
                                <>
                                    <Button variant="outline" onClick={downloadAllGeojsonFiles} className="mr-2">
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
                                </>
                            )}
                        </div>
                    </div>
                    
                    {geojsonUploadProgress > 0 && geojsonUploadProgress < 100 && (
                        <div className="mt-2">
                            <Progress value={geojsonUploadProgress} />
                            <p className="text-sm text-center">{geojsonUploadProgress}% uploaded</p>
                        </div>
                    )}
                </div>
                
                {isLoadingGeojsonFiles ? (
                    <div className="space-y-4">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <div className="flex items-center space-x-4" key={i}>
                                <Skeleton className="h-4 w-4 rounded" />
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-[200px]" />
                                    <Skeleton className="h-4 w-[150px]" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : geojsonErrorMessage ? (
                    <div className="text-red-500 p-4 border border-red-200 rounded-md bg-red-50 dark:bg-red-900/20">
                        {geojsonErrorMessage}
                    </div>
                ) : geojsonFiles.length === 0 ? (
                    <Card className="bg-muted/40">
                        <CardContent className="pt-6 flex flex-col items-center justify-center min-h-[200px]">
                            <FileJson className="h-12 w-12 text-muted-foreground mb-4" />
                            <CardTitle className="text-lg mb-2">No GeoJSON Files Found</CardTitle>
                            <CardDescription>
                                Upload GeoJSON files to get started or change your search query.
                            </CardDescription>
                            <Button 
                                variant="outline" 
                                className="mt-4"
                                onClick={() => document.getElementById("hidden-geojson-file")?.click()}
                            >
                                <Upload className="h-4 w-4 mr-2" /> Upload GeoJSON
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <Table className="border rounded-md">
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[40px]">
                                    <Checkbox 
                                        checked={geojsonFiles.length > 0 && selectedFiles.length === geojsonFiles.length} 
                                        onCheckedChange={toggleSelectAll} 
                                        aria-label="Select all files"
                                    />
                                </TableHead>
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
                            {geojsonFiles.map((file) => (
                                <TableRow
                                    key={file.filename}
                                    className={`cursor-pointer ${selectedGeojsonFilename === file.filename ? 'bg-muted' : ''} ${selectedFiles.includes(file.filename) ? 'bg-muted/40' : ''}`}
                                    onClick={() => setSelectedGeojsonFilename(file.filename)}
                                >
                                    <TableCell onClick={(e) => e.stopPropagation()}>
                                        <Checkbox 
                                            checked={selectedFiles.includes(file.filename)} 
                                            onCheckedChange={() => toggleSelectFile(file.filename)} 
                                            aria-label={`Select ${file.filename}`}
                                        />
                                    </TableCell>
                                    <TableCell className="font-medium">
                                        <div className="flex items-center gap-2">
                                            <FileJson className="h-4 w-4 text-blue-500" />
                                            <span>{file.filename}</span>
                                            {selectedGeojsonFilename === file.filename && (
                                                <Badge variant="outline" className="ml-2">Selected</Badge>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>{formatFileSize(file.file_size)}</TableCell>
                                    <TableCell>{formatDate(file.file_modified_time)}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1">
                                            <Button className="mr-1" variant="outline" size="icon" onClick={(e) => { e.stopPropagation(); downloadGeojsonFile(file.filename); }} title="Download">
                                                <Download className="h-4 w-4" />
                                            </Button>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon" onClick={(e) => e.stopPropagation()} title="Delete">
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
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
                
                {geojsonFiles.length > 0 && (
                    <div className="flex justify-between items-center mt-4">
                        <div className="text-sm text-muted-foreground">
                            {selectedFiles.length > 0 ? 
                                `${selectedFiles.length} of ${totalGeojsonFiles} selected` : 
                                `Showing ${geojsonFiles.length} of ${totalGeojsonFiles} files`}
                        </div>
                        <Pagination
                            currentPage={currentGeojsonPage}
                            totalPages={Math.ceil(totalGeojsonFiles / geojson.pageSize)}
                            onPageChange={(page) => fetchUploadedGeojsonFiles(page)}
                        />
                    </div>
                )}
                
                {isDraggingOver && (
                    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center pointer-events-none">
                        <div className="bg-card border-2 border-dashed border-primary rounded-lg p-12 text-center">
                            <Upload className="h-12 w-12 mx-auto mb-4 text-primary" />
                            <h3 className="text-xl font-semibold mb-2">Drop GeoJSON file</h3>
                            <p className="text-muted-foreground">Release to upload your .geojson file</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
