"use client"

import { useState, useEffect, useCallback } from "react"
import axios from "axios"
import {
  Activity,
  Database,
  Waves,
  Image as ImageIcon,
  FileJson,
  BarChart3,
  Layers,
  LayoutGrid,
  Clock
} from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from "recharts"

import useGeojson from "@/hooks/useGeojson"
import useImages from "@/hooks/useImages"
import usePreprocessedImages, { UploadedImage } from "@/hooks/usePreprocessedImages"
import useSettings from "@/hooks/useSettings"
import { formatFileSize, formatDate } from "@/utils/formatUtils"

interface StatsCardProps {
  title: string
  value: string | number
  description: string
  icon: React.ReactNode
  isLoading?: boolean
}

function StatsCard({
  title,
  value,
  description,
  icon,
  isLoading = false
}: StatsCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">
          {title}
        </CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-28" />
        ) : (
          <div className="text-2xl font-bold">{value}</div>
        )}
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  )
}

// Custom color palette
const COLORS = ['#f43f5e', '#8b5cf6', '#06b6d4', '#22c55e', '#eab308', '#f97316'];

// Define interfaces for stats data
interface GeojsonStats {
  avg_features_per_file?: number;
  total_features?: number;
  total_size?: number;
  avg_size?: number;
  total_bounding_boxes?: number;
  unique_images_referenced?: number;
}

interface ImageStats {
  total_size?: number;
  avg_size?: number;
  compressed_size?: number;
  original_size?: number;
}

interface PreprocessingStats {
  total_bounding_boxes?: number;
  coverage_ratio?: string;
}

// Interface for pie chart data items
interface PieChartItem {
  name: string;
  value: number;
}

// Interface for dataset growth data
interface DatasetGrowthItem {
  date: string;
  'Original Images': number;
  'Preprocessed Images': number;
  'GeoJSON Files': number;
}

export function DatasetStatistics() {
  const { apiBaseUrl } = useSettings()
  const { geojsonFiles, totalGeojsonFiles, getAllGeojsonFiles } = useGeojson()
  const { totalImages, getAllUploadedImages } = useImages()
  const { totalPreprocessedImages, getAllPreprocessedImages } = usePreprocessedImages()
  
  const [isLoading, setIsLoading] = useState(true)
  const [geojsonStats, setGeojsonStats] = useState<GeojsonStats>({})
  const [imageStats, setImageStats] = useState<ImageStats>({})
  const [preprocessingStats, setPreprocessingStats] = useState<PreprocessingStats>({})
  const [datasetGrowth, setDatasetGrowth] = useState<DatasetGrowthItem[]>([])
  const [filesizeDistribution, setFilesizeDistribution] = useState<PieChartItem[]>([])
  const [typeDistribution, setTypeDistribution] = useState<PieChartItem[]>([])
  
  // Fetch comprehensive statistics about the datasets
  const fetchStats = useCallback(async () => {
    setIsLoading(true)
    try {
      // Fetch all datasets to compute statistics
      const allGeojsonFiles = await getAllGeojsonFiles()
      const allOriginalImages = await getAllUploadedImages()
      const allProcessedImages = await getAllPreprocessedImages()
      
      // Load and analyze GeoJSON files for real statistics
      const typeDistributionCount: Record<string, number> = {}
      let totalFeatures = 0
      let totalBoundingBoxes = 0
      let imageIdsInGeojson = new Set<string>()
      
      // Fetch actual GeoJSON file contents
      for (const geojsonFile of allGeojsonFiles) {
        try {
          const response = await axios.get(`${apiBaseUrl}/static/geojson/${geojsonFile.filename}`)
          const geojsonData = response.data
          
          if (geojsonData && geojsonData.features && Array.isArray(geojsonData.features)) {
            totalFeatures += geojsonData.features.length
            
            // Count features by type
            geojsonData.features.forEach((feature: any) => {
              if (feature.properties) {
                // Use type_id or class_name as the type identifier
                const typeId = String(feature.properties.type_id || feature.properties.class_name || 'unknown')
                typeDistributionCount[typeId] = (typeDistributionCount[typeId] || 0) + 1
                
                // Track unique image IDs
                if (feature.properties.image_id) {
                  imageIdsInGeojson.add(feature.properties.image_id)
                }
                
                // Count bounding boxes
                if (feature.properties.bounds_imcoords) {
                  totalBoundingBoxes++
                }
              }
            })
          }
        } catch (error) {
          console.error(`Error loading GeoJSON file ${geojsonFile.filename}:`, error)
        }
      }
      
      // Convert type distribution to chart format
      const typeDistributionData: PieChartItem[] = Object.entries(typeDistributionCount)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5)  // Limit to top 5 for better visualization
      
      // Add "Other" category if there are more
      if (Object.keys(typeDistributionCount).length > 5) {
        const otherCount = Object.entries(typeDistributionCount)
          .sort((a, b) => b[1] - a[1])
          .slice(5)
          .reduce((sum, [_, count]) => sum + count, 0)
        
        if (otherCount > 0) {
          typeDistributionData.push({ name: 'Other', value: otherCount })
        }
      }
      
      setTypeDistribution(typeDistributionData)
      
      // Compute basic statistics from available data
      const imageStats: ImageStats = {
        total_size: allOriginalImages.reduce((total: number, img: UploadedImage) => total + img.file_size, 0),
        avg_size: allOriginalImages.length > 0 
          ? allOriginalImages.reduce((total: number, img: UploadedImage) => total + img.file_size, 0) / allOriginalImages.length
          : 0,
        compressed_size: allProcessedImages.reduce((total: number, img: UploadedImage) => total + img.file_size, 0),
        original_size: allOriginalImages.reduce((total: number, img: UploadedImage) => total + img.file_size, 0)
      }
      
      const avgFeaturesPerFile = allGeojsonFiles.length > 0 
        ? Math.round(totalFeatures / allGeojsonFiles.length) 
        : 0
        
      const geojsonStats: GeojsonStats = {
        avg_features_per_file: avgFeaturesPerFile,
        total_features: totalFeatures,
        total_size: allGeojsonFiles.reduce((total: number, file: any) => total + file.file_size, 0),
        avg_size: allGeojsonFiles.length > 0
          ? allGeojsonFiles.reduce((total: number, file: any) => total + file.file_size, 0) / allGeojsonFiles.length
          : 0,
        total_bounding_boxes: totalBoundingBoxes,
        unique_images_referenced: imageIdsInGeojson.size
      }
      
      const preprocessingStats: PreprocessingStats = {
        total_bounding_boxes: totalBoundingBoxes,
        coverage_ratio: imageIdsInGeojson.size > 0 && allOriginalImages.length > 0 
          ? (imageIdsInGeojson.size / allOriginalImages.length * 100).toFixed(1) + '%' 
          : 'N/A'
      }
      
      setImageStats(imageStats)
      setGeojsonStats(geojsonStats)
      setPreprocessingStats(preprocessingStats)
      
      // Calculate filesize distribution
      if (allOriginalImages.length > 0) {
        // Group by filesize ranges
        const ranges = [
          { name: '< 1MB', min: 0, max: 1024 * 1024 },
          { name: '1-5MB', min: 1024 * 1024, max: 5 * 1024 * 1024 },
          { name: '5-10MB', min: 5 * 1024 * 1024, max: 10 * 1024 * 1024 },
          { name: '> 10MB', min: 10 * 1024 * 1024, max: Infinity }
        ]
        
        const distribution = ranges.map(range => {
          const count = allOriginalImages.filter(
            (img: UploadedImage) => img.file_size >= range.min && img.file_size < range.max
          ).length
          
          return {
            name: range.name,
            value: count
          }
        })
        
        setFilesizeDistribution(distribution)
      }
      
      // Generate dataset growth data based on file timestamps
      const today = new Date()
      const growthData: DatasetGrowthItem[] = []
      
      // Sort images by upload time
      const sortedOriginalImages = [...allOriginalImages].sort((a, b) => 
        a.file_modified_time - b.file_modified_time
      )
      
      const sortedProcessedImages = [...allProcessedImages].sort((a, b) => 
        a.file_modified_time - b.file_modified_time
      )
      
      const sortedGeojsonFiles = [...allGeojsonFiles].sort((a, b) => 
        a.file_modified_time - b.file_modified_time
      )
      
      // Create growth data points over the last 7 days
      for (let i = 6; i >= 0; i--) {
        const date = new Date()
        date.setDate(today.getDate() - i)
        date.setHours(0, 0, 0, 0)
        const timestamp = date.getTime() / 1000 // Convert to seconds
        const dateString = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        
        // Count items created up to this date
        const origImgCount = sortedOriginalImages.filter(img => img.file_modified_time <= timestamp).length
        const procImgCount = sortedProcessedImages.filter(img => img.file_modified_time <= timestamp).length
        const geoCount = sortedGeojsonFiles.filter(file => file.file_modified_time <= timestamp).length
        
        growthData.push({
          date: dateString,
          'Original Images': origImgCount,
          'Preprocessed Images': procImgCount,
          'GeoJSON Files': geoCount
        })
      }
      
      setDatasetGrowth(growthData)
      
    } catch (error) {
      console.error('Error generating dataset statistics:', error)
    } finally {
      setIsLoading(false)
    }
  }, [apiBaseUrl, getAllGeojsonFiles, getAllUploadedImages, getAllPreprocessedImages, totalImages, totalPreprocessedImages, totalGeojsonFiles])
  
  // Fetch stats when component mounts
  useEffect(() => {
    fetchStats()
  }, [fetchStats])
  
  return (
    <Card className="w-full mb-6">
      <CardHeader>
        <CardTitle>Dataset Statistics</CardTitle>
        <CardDescription>
          Key metrics and statistics about your satellite imagery dataset
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="overview">
          <TabsList className="mb-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="distributions">Distributions</TabsTrigger>
            <TabsTrigger value="processing">Processing</TabsTrigger>
          </TabsList>
          
          <TabsContent value="overview">
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
              <StatsCard
                title="Total Images"
                value={totalImages}
                description="Original uploaded satellite images"
                icon={<ImageIcon className="h-4 w-4 text-muted-foreground" />}
                isLoading={isLoading}
              />
              <StatsCard
                title="Preprocessed Images"
                value={totalPreprocessedImages}
                description="Images produced by augmentation pipeline"
                icon={<Layers className="h-4 w-4 text-muted-foreground" />}
                isLoading={isLoading}
              />
              <StatsCard
                title="GeoJSON Files"
                value={totalGeojsonFiles}
                description="Annotation files with geographical data"
                icon={<FileJson className="h-4 w-4 text-muted-foreground" />}
                isLoading={isLoading}
              />
              <StatsCard
                title="Total Storage"
                value={imageStats?.total_size ? formatFileSize(imageStats.total_size) : '0 KB'}
                description="Combined size of all images"
                icon={<Database className="h-4 w-4 text-muted-foreground" />}
                isLoading={isLoading}
              />
            </div>
            
            <div className="mt-6">
              <h3 className="text-lg font-medium mb-4">Dataset Growth</h3>
              <div className="h-[300px] w-full">
                {isLoading ? (
                  <Skeleton className="h-full w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={datasetGrowth}
                      margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Area
                        type="monotone"
                        dataKey="Original Images"
                        stackId="1"
                        stroke="#8b5cf6"
                        fill="#8b5cf6"
                      />
                      <Area
                        type="monotone"
                        dataKey="Preprocessed Images"
                        stackId="1"
                        stroke="#06b6d4"
                        fill="#06b6d4"
                      />
                      <Area
                        type="monotone"
                        dataKey="GeoJSON Files"
                        stackId="1"
                        stroke="#22c55e"
                        fill="#22c55e"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="distributions">
            <div className="grid gap-6 grid-cols-1 md:grid-cols-2">
              {/* File Size Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Image Size Distribution</CardTitle>
                  <CardDescription>
                    Breakdown of original images by file size
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[250px]">
                    {isLoading ? (
                      <Skeleton className="h-full w-full" />
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={filesizeDistribution}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                          >
                            {filesizeDistribution.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </CardContent>
              </Card>
              
              {/* Type Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Object Type Distribution</CardTitle>
                  <CardDescription>
                    Distribution of object types across GeoJSON files
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[250px]">
                    {isLoading ? (
                      <Skeleton className="h-full w-full" />
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={typeDistribution}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                          >
                            {typeDistribution.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
            
            <div className="mt-6">
              <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
                <StatsCard
                  title="Avg. Image Size"
                  value={imageStats?.avg_size ? formatFileSize(imageStats.avg_size) : 'N/A'}
                  description="Average file size of original images"
                  icon={<BarChart3 className="h-4 w-4 text-muted-foreground" />}
                  isLoading={isLoading}
                />
                <StatsCard
                  title="Avg. Features"
                  value={geojsonStats?.avg_features_per_file || 'N/A'}
                  description="Average features per GeoJSON file"
                  icon={<Waves className="h-4 w-4 text-muted-foreground" />}
                  isLoading={isLoading}
                />
                <StatsCard
                  title="Total Bounding Boxes"
                  value={geojsonStats?.total_bounding_boxes || 0}
                  description="Total annotations across all files"
                  icon={<FileJson className="h-4 w-4 text-muted-foreground" />}
                  isLoading={isLoading}
                />
                <StatsCard
                  title="Unique Images Referenced"
                  value={geojsonStats?.unique_images_referenced || 0}
                  description="Images with GeoJSON annotations"
                  icon={<LayoutGrid className="h-4 w-4 text-muted-foreground" />}
                  isLoading={isLoading}
                />
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="processing">
            <div className="text-center p-8">
              <h3 className="text-lg font-medium mb-4">Processing Statistics</h3>
              <p className="text-muted-foreground mb-4">
                This section displays real data about your preprocessed images and annotations
              </p>
              
              <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 mt-6">
                <StatsCard
                  title="Coverage Ratio" 
                  value={preprocessingStats?.coverage_ratio || 'N/A'}
                  description="% of images with annotations"
                  icon={<Layers className="h-4 w-4 text-muted-foreground" />}
                  isLoading={isLoading}
                />
                <StatsCard
                  title="Annotation Count"
                  value={preprocessingStats?.total_bounding_boxes || 0}
                  description="Total bounding boxes"
                  icon={<Database className="h-4 w-4 text-muted-foreground" />}
                  isLoading={isLoading}
                />
                <StatsCard
                  title="Total Features"
                  value={geojsonStats?.total_features || 0}
                  description="Total features across all GeoJSON files"
                  icon={<FileJson className="h-4 w-4 text-muted-foreground" />}
                  isLoading={isLoading}
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
      <CardFooter className="flex justify-between text-sm text-muted-foreground">
        <div>Updated just now</div>
      </CardFooter>
    </Card>
  )
} 