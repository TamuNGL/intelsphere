"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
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
  Clock,
  RefreshCw,
  AlertCircle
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
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
  CartesianGrid,
  BarChart,
  Bar,
  TooltipProps
} from "recharts"

import useGeojson, { GeojsonFile } from "@/hooks/useGeojson"
import useImages from "@/hooks/useImages"
import usePreprocessedImages, { UploadedImage } from "@/hooks/usePreprocessedImages"
import useAugmentedImages, { AugmentedImage } from "@/hooks/useAugmentedImages"
import useSettings from "@/hooks/useSettings"
import { formatFileSize, formatDate } from "@/utils/formatUtils"

interface StatsCardProps {
  title: string
  value: string | number
  description: string
  icon: React.ReactNode
  isLoading?: boolean
  trend?: number
}

function StatsCard({
  title,
  value,
  description,
  icon,
  isLoading = false,
  trend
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
        {trend !== undefined && (
          <div className={`text-xs mt-1 flex items-center ${trend > 0 ? 'text-green-500' : trend < 0 ? 'text-red-500' : 'text-gray-500'}`}>
            {trend > 0 ? '↑' : trend < 0 ? '↓' : '→'} {Math.abs(trend)}% from previous period
          </div>
        )}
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
  compression_ratio?: number;
}

interface PreprocessingStats {
  total_bounding_boxes?: number;
  coverage_ratio?: string;
  coverage_ratio_value?: number;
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
  'Augmented Images': number;
  'GeoJSON Files': number;
}

// Custom tooltip component for charts
const CustomTooltip = ({ active, payload, label }: TooltipProps<any, any>) => {
  if (active && payload && payload.length) {
    return (
      <div className="custom-tooltip bg-background border rounded-md shadow-md p-2 text-xs">
        <p className="font-medium">{label}</p>
        {payload.map((entry, index) => (
          <p key={`item-${index}`} style={{ color: entry.color }}>
            {entry.name}: {entry.dataKey === 'value' ? entry.value : entry.value.toLocaleString()}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export function DatasetStatistics() {
  const { apiBaseUrl } = useSettings()
  const { geojsonFiles, totalGeojsonFiles, getAllGeojsonFiles } = useGeojson()
  const { totalImages, getAllUploadedImages } = useImages()
  const { totalPreprocessedImages, getAllPreprocessedImages } = usePreprocessedImages()
  const { totalAugmentedImages, getUniqueStyles, getAllAugmentedImages } = useAugmentedImages()
  
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [geojsonStats, setGeojsonStats] = useState<GeojsonStats>({})
  const [imageStats, setImageStats] = useState<ImageStats>({})
  const [preprocessingStats, setPreprocessingStats] = useState<PreprocessingStats>({})
  const [datasetGrowth, setDatasetGrowth] = useState<DatasetGrowthItem[]>([])
  const [filesizeDistribution, setFilesizeDistribution] = useState<PieChartItem[]>([])
  const [typeDistribution, setTypeDistribution] = useState<PieChartItem[]>([])
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())
  const [isRefreshing, setIsRefreshing] = useState(false)
  
  // State to track statistics
  const [trends, setTrends] = useState({
    imagesGrowth: 0,
    preprocessedGrowth: 0,
    geojsonGrowth: 0,
    storageGrowth: 0,
    augmentedGrowth: 0
  })

  // State for data visualization
  const [augmentedStylesData, setAugmentedStylesData] = useState<PieChartItem[]>([])
  const [augmentedStyleCount, setAugmentedStyleCount] = useState<number>(0)
  const [augmentationRatio, setAugmentationRatio] = useState<string>('0%')
  
  // Simple cache mechanism for GeoJSON data to prevent redundant fetches
  const geojsonCache = useMemo(() => new Map<string, any>(), [])
  
  // Fetch comprehensive statistics about the datasets
  const fetchStats = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    setIsRefreshing(true)
    
    try {
      // Fetch all datasets to compute statistics
      const [
        allGeojsonFiles,
        allOriginalImages,
        allProcessedImages,
        allAugmentedImages
      ] = await Promise.all([
        getAllGeojsonFiles(),
        getAllUploadedImages(),
        getAllPreprocessedImages(),
        getAllAugmentedImages().catch(err => {
          console.warn('Error fetching augmented images:', err);
          return []; // Return empty array on error
        })
      ])
      
      // Load and analyze GeoJSON files for real statistics
      const typeDistributionCount: Record<string, number> = {}
      let totalFeatures = 0
      let totalBoundingBoxes = 0
      let imageIdsInGeojson = new Set<string>()
      
      // Batch geojson requests to avoid too many parallel requests
      // Process in batches of 5 to limit concurrent requests
      const batchSize = 5
      const batches: GeojsonFile[][] = []
      
      for (let i = 0; i < allGeojsonFiles.length; i += batchSize) {
        batches.push(allGeojsonFiles.slice(i, i + batchSize))
      }
      
      // Process each batch sequentially
      for (const batch of batches) {
        await Promise.all(
          batch.map(async (geojsonFile: GeojsonFile) => {
            try {
              // Check if we already have this file in cache
              if (geojsonCache.has(geojsonFile.filename)) {
                const geojsonData = geojsonCache.get(geojsonFile.filename)
                processGeojsonData(geojsonData)
                return
              }
              
              const response = await axios.get(`${apiBaseUrl}/static/geojson/${geojsonFile.filename}`)
              const geojsonData = response.data
              
              // Store in cache for future use
              geojsonCache.set(geojsonFile.filename, geojsonData)
              
              processGeojsonData(geojsonData)
            } catch (error) {
              console.error(`Error loading GeoJSON file ${geojsonFile.filename}:`, error)
            }
          })
        )
      }
      
      function processGeojsonData(geojsonData: any) {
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
      const originalSize = allOriginalImages.reduce((total: number, img: UploadedImage) => total + img.file_size, 0)
      const compressedSize = allProcessedImages.reduce((total: number, img: UploadedImage) => total + img.file_size, 0)
      
      const imageStats: ImageStats = {
        total_size: originalSize,
        avg_size: allOriginalImages.length > 0 
          ? originalSize / allOriginalImages.length
          : 0,
        compressed_size: compressedSize,
        original_size: originalSize,
        compression_ratio: originalSize > 0 
          ? (1 - (compressedSize / originalSize)) * 100 
          : 0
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
      
      const coverageRatio = imageIdsInGeojson.size > 0 && allOriginalImages.length > 0 
          ? (imageIdsInGeojson.size / allOriginalImages.length * 100)
          : 0
          
      const preprocessingStats: PreprocessingStats = {
        total_bounding_boxes: totalBoundingBoxes,
        coverage_ratio: coverageRatio.toFixed(1) + '%',
        coverage_ratio_value: coverageRatio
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
        }).filter(item => item.value > 0) // Only include ranges with data
        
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
      
      const sortedAugmentedImages = Array.isArray(allAugmentedImages) && allAugmentedImages.length > 0 
        ? [...allAugmentedImages]
            .filter((img: any): img is AugmentedImage => img !== null && img !== undefined)
            .sort((a, b) => a.file_modified_time - b.file_modified_time)
        : []
      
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
        const augImgCount = sortedAugmentedImages.filter(img => img.file_modified_time <= timestamp).length
        const geoCount = sortedGeojsonFiles.filter(file => file.file_modified_time <= timestamp).length
        
        growthData.push({
          date: dateString,
          'Original Images': origImgCount,
          'Preprocessed Images': procImgCount,
          'Augmented Images': augImgCount,
          'GeoJSON Files': geoCount
        })
      }
      
      // Calculate trends
      const prevImagesCount = growthData.length > 1 ? growthData[growthData.length - 2]['Original Images'] : 0
      const currentImagesCount = growthData.length > 0 ? growthData[growthData.length - 1]['Original Images'] : 0
      const imagesGrowthRate = prevImagesCount === 0 ? 0 : ((currentImagesCount - prevImagesCount) / prevImagesCount) * 100
      
      const prevProcessedCount = growthData.length > 1 ? growthData[growthData.length - 2]['Preprocessed Images'] : 0
      const currentProcessedCount = growthData.length > 0 ? growthData[growthData.length - 1]['Preprocessed Images'] : 0
      const processedGrowthRate = prevProcessedCount === 0 ? 0 : ((currentProcessedCount - prevProcessedCount) / prevProcessedCount) * 100
      
      const prevGeojsonCount = growthData.length > 1 ? growthData[growthData.length - 2]['GeoJSON Files'] : 0
      const currentGeojsonCount = growthData.length > 0 ? growthData[growthData.length - 1]['GeoJSON Files'] : 0
      const geojsonGrowthRate = prevGeojsonCount === 0 ? 0 : ((currentGeojsonCount - prevGeojsonCount) / prevGeojsonCount) * 100
      
      const prevAugmentedCount = growthData.length > 1 ? growthData[growthData.length - 2]['Augmented Images'] : 0
      const currentAugmentedCount = growthData.length > 0 ? growthData[growthData.length - 1]['Augmented Images'] : 0
      const augmentedGrowthRate = prevAugmentedCount === 0 ? 0 : ((currentAugmentedCount - prevAugmentedCount) / prevAugmentedCount) * 100
      
      // Create augmentation style data for the pie chart
      const uniqueStyles = getUniqueStyles?.() || []
      const augmentedStylesData: PieChartItem[] = uniqueStyles.map(style => ({
        name: style,
        value: (allAugmentedImages && Array.isArray(allAugmentedImages)) 
          ? allAugmentedImages.filter((img: AugmentedImage) => img && img.style === style).length 
          : 0
      }))
      
      // Calculate additional augmentation metrics
      const augmentedStyleCount = uniqueStyles.length
      const augmentationRatio = totalImages > 0 && totalAugmentedImages
        ? `${((totalAugmentedImages / totalImages) * 100).toFixed(0)}%` 
        : '0%'
      
      // Update state with processed data
      setDatasetGrowth(growthData)
      setTrends({
        imagesGrowth: imagesGrowthRate,
        preprocessedGrowth: processedGrowthRate,
        geojsonGrowth: geojsonGrowthRate,
        storageGrowth: 0,
        augmentedGrowth: augmentedGrowthRate
      })
      setAugmentedStylesData(augmentedStylesData)
      setAugmentedStyleCount(augmentedStyleCount)
      setAugmentationRatio(augmentationRatio)
      
      setLastUpdated(new Date())
      
    } catch (error) {
      console.error('Error generating dataset statistics:', error)
      setError('Failed to load dataset statistics. Please try again later.')
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [apiBaseUrl, getAllGeojsonFiles, getAllUploadedImages, getAllPreprocessedImages, getAllAugmentedImages, geojsonCache])
  
  // Fetch stats when component mounts
  useEffect(() => {
    fetchStats()
  }, [fetchStats])
  
  // Memoized compression ratio chart data
  const compressionData = useMemo(() => {
    if (!imageStats.original_size || !imageStats.compressed_size) return []
    
    return [
      { name: 'Original', value: imageStats.original_size },
      { name: 'Compressed', value: imageStats.compressed_size }
    ]
  }, [imageStats.compressed_size, imageStats.original_size])
  
  // Memoized coverage ratio chart data
  const coverageData = useMemo(() => {
    const coverageValue = preprocessingStats.coverage_ratio_value || 0
    return [
      { name: 'Covered', value: coverageValue },
      { name: 'Uncovered', value: 100 - coverageValue }
    ]
  }, [preprocessingStats.coverage_ratio_value])
  
  // Format last updated time
  const formattedLastUpdated = useMemo(() => {
    return lastUpdated.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true
    })
  }, [lastUpdated])
  
  const handleRefresh = () => {
    fetchStats()
  }
  
  return (
    <Card className="w-full mb-6">
      <CardHeader className="flex flex-row items-start justify-between">
        <div>
          <CardTitle>Dataset Statistics</CardTitle>
          <CardDescription>
            Key metrics and statistics about your satellite imagery dataset
          </CardDescription>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleRefresh} 
          disabled={isRefreshing || isLoading}
          className="h-8 w-8 p-0"
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span className="sr-only">Refresh data</span>
        </Button>
      </CardHeader>
      <CardContent>
        {error ? (
          <Alert variant="destructive" className="mb-4">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
            </div>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : (
          <Tabs defaultValue="overview">
            <TabsList className="mb-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="distributions">Distributions</TabsTrigger>
              <TabsTrigger value="processing">Processing</TabsTrigger>
              <TabsTrigger value="augmentation">Augmentation</TabsTrigger>
            </TabsList>
            
            <TabsContent value="overview">
              <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
                <StatsCard
                  title="Total Images"
                  value={totalImages}
                  description="Original uploaded satellite images"
                  icon={<ImageIcon className="h-4 w-4 text-muted-foreground" />}
                  isLoading={isLoading}
                  trend={trends.imagesGrowth}
                />
                <StatsCard
                  title="Preprocessed Images"
                  value={totalPreprocessedImages}
                  description="Images produced by preprocessing pipeline"
                  icon={<Layers className="h-4 w-4 text-muted-foreground" />}
                  isLoading={isLoading}
                  trend={trends.preprocessedGrowth}
                />
                <StatsCard
                  title="Augmented Images"
                  value={totalAugmentedImages || 0}
                  description="Images generated by diffusion model"
                  icon={<Activity className="h-4 w-4 text-muted-foreground" />}
                  isLoading={isLoading}
                  trend={trends.augmentedGrowth}
                />
                <StatsCard
                  title="GeoJSON Files"
                  value={totalGeojsonFiles}
                  description="Annotation files with geographical data"
                  icon={<FileJson className="h-4 w-4 text-muted-foreground" />}
                  isLoading={isLoading}
                  trend={trends.geojsonGrowth}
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
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        <Area
                          type="monotone"
                          dataKey="Original Images"
                          stackId="1"
                          stroke="#8b5cf6"
                          fill="#8b5cf6"
                          fillOpacity={0.8}
                        />
                        <Area
                          type="monotone"
                          dataKey="Preprocessed Images"
                          stackId="1"
                          stroke="#06b6d4"
                          fill="#06b6d4"
                          fillOpacity={0.8}
                        />
                        <Area
                          type="monotone"
                          dataKey="Augmented Images"
                          stackId="1"
                          stroke="#f43f5e"
                          fill="#f43f5e"
                          fillOpacity={0.8}
                        />
                        <Area
                          type="monotone"
                          dataKey="GeoJSON Files"
                          stackId="1"
                          stroke="#22c55e"
                          fill="#22c55e"
                          fillOpacity={0.8}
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
                      ) : filesizeDistribution.length > 0 ? (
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
                            <Tooltip content={<CustomTooltip />} />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                          No image data available
                        </div>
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
                      ) : typeDistribution.length > 0 ? (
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
                            <Tooltip content={<CustomTooltip />} />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                          No object type data available
                        </div>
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
                    value={geojsonStats?.total_bounding_boxes?.toLocaleString() || 0}
                    description="Total annotations across all files"
                    icon={<FileJson className="h-4 w-4 text-muted-foreground" />}
                    isLoading={isLoading}
                  />
                  <StatsCard
                    title="Unique Images Referenced"
                    value={geojsonStats?.unique_images_referenced?.toLocaleString() || 0}
                    description="Images with GeoJSON annotations"
                    icon={<LayoutGrid className="h-4 w-4 text-muted-foreground" />}
                    isLoading={isLoading}
                  />
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="processing">
              <div className="grid gap-6 grid-cols-1 md:grid-cols-2">
                {/* Compression Ratio Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Storage Efficiency</CardTitle>
                    <CardDescription>
                      Comparison of original vs compressed storage
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[250px]">
                      {isLoading ? (
                        <Skeleton className="h-full w-full" />
                      ) : compressionData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={compressionData}
                            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                            <XAxis dataKey="name" />
                            <YAxis tickFormatter={(value) => formatFileSize(value)} />
                            <Tooltip 
                              formatter={(value: any) => [formatFileSize(value), "Size"]}
                              content={<CustomTooltip />}
                            />
                            <Bar dataKey="value" fill="#8b5cf6">
                              {compressionData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                          No compression data available
                        </div>
                      )}
                    </div>
                    {imageStats.compression_ratio !== undefined && (
                      <div className="text-center mt-2">
                        <Badge variant="secondary" className="text-xs">
                          {imageStats.compression_ratio > 0 
                            ? `${imageStats.compression_ratio.toFixed(1)}% storage savings` 
                            : 'No compression benefit'}
                        </Badge>
                      </div>
                    )}
                  </CardContent>
                </Card>
                
                {/* Coverage Ratio Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Image Coverage</CardTitle>
                    <CardDescription>
                      Percentage of images with annotations
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[250px]">
                      {isLoading ? (
                        <Skeleton className="h-full w-full" />
                      ) : coverageData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={coverageData}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              outerRadius={80}
                              fill="#8884d8"
                              dataKey="value"
                              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                            >
                              <Cell fill="#22c55e" />
                              <Cell fill="#f43f5e" />
                            </Pie>
                            <Tooltip content={<CustomTooltip />} />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                          No coverage data available
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              <div className="mt-6">
                <div className="grid gap-4 grid-cols-1 md:grid-cols-3">
                  <StatsCard
                    title="Coverage Ratio" 
                    value={preprocessingStats?.coverage_ratio || 'N/A'}
                    description="% of images with annotations"
                    icon={<Layers className="h-4 w-4 text-muted-foreground" />}
                    isLoading={isLoading}
                  />
                  <StatsCard
                    title="Annotation Count"
                    value={preprocessingStats?.total_bounding_boxes?.toLocaleString() || 0}
                    description="Total bounding boxes"
                    icon={<Database className="h-4 w-4 text-muted-foreground" />}
                    isLoading={isLoading}
                  />
                  <StatsCard
                    title="Total Features"
                    value={geojsonStats?.total_features?.toLocaleString() || 0}
                    description="Total features across all GeoJSON files"
                    icon={<FileJson className="h-4 w-4 text-muted-foreground" />}
                    isLoading={isLoading}
                  />
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="augmentation">
              <div className="grid gap-6 grid-cols-1 md:grid-cols-2">
                {/* Augmentation Styles Distribution */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Augmentation Styles</CardTitle>
                    <CardDescription>
                      Distribution of augmented images by style
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[250px]">
                      {isLoading ? (
                        <Skeleton className="h-full w-full" />
                      ) : augmentedStylesData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={augmentedStylesData}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              outerRadius={80}
                              fill="#8884d8"
                              dataKey="value"
                              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                            >
                              {augmentedStylesData.map((entry: PieChartItem, index: number) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip content={<CustomTooltip />} />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                          No augmented images available
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
                
                {/* Augmentation Timeline */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Augmentation Growth</CardTitle>
                    <CardDescription>
                      Augmented images added over time
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[250px]">
                      {isLoading ? (
                        <Skeleton className="h-full w-full" />
                      ) : datasetGrowth.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={datasetGrowth}
                            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                            <XAxis dataKey="date" />
                            <YAxis />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend />
                            <Area
                              type="monotone"
                              dataKey="Augmented Images"
                              stroke="#f43f5e"
                              fill="#f43f5e"
                              fillOpacity={0.8}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                          No augmentation timeline data available
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              <div className="mt-6">
                <div className="grid gap-4 grid-cols-1 md:grid-cols-3">
                  <StatsCard
                    title="Augmentation Styles" 
                    value={augmentedStyleCount || 0}
                    description="Unique augmentation styles applied"
                    icon={<Activity className="h-4 w-4 text-muted-foreground" />}
                    isLoading={isLoading}
                  />
                  <StatsCard
                    title="Augmentation Ratio"
                    value={augmentationRatio || '0%'}
                    description="Ratio of augmented to original images"
                    icon={<BarChart3 className="h-4 w-4 text-muted-foreground" />}
                    isLoading={isLoading}
                  />
                  <StatsCard
                    title="Total Augmented Images"
                    value={totalAugmentedImages?.toLocaleString() || 0}
                    description="Total AI-generated images"
                    icon={<FileJson className="h-4 w-4 text-muted-foreground" />}
                    isLoading={isLoading}
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
      <CardFooter className="flex justify-between text-sm text-muted-foreground">
        <div>Last updated: {formattedLastUpdated}</div>
        <div>
          {isRefreshing ? 'Refreshing...' : 'Metrics reflect current dataset state'}
        </div>
      </CardFooter>
    </Card>
  )
} 