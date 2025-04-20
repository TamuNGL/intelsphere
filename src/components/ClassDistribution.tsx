"use client"

import { TrendingUp, FileJson } from "lucide-react"
import { Bar, BarChart, CartesianGrid, LabelList, XAxis } from "recharts"
import { useState, useEffect, useRef, useCallback } from "react"
import useSettings from "@/hooks/useSettings"
import useGeojson from '@/hooks/useGeojson';
import axios from 'axios';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"

export const ClassDistribution = ({ selectedGeojsonFilename }: { selectedGeojsonFilename: string | null }) => {
  const [chartData, setChartData] = useState<Array<{ type_id: string; count: number }>>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const { geojsonFilesList, fetchGeojsonFilesList, isLoadingGeojsonFiles } = useGeojson();
  const [localSelectedFile, setLocalSelectedFile] = useState<string | null>(selectedGeojsonFilename);
  const { apiBaseUrl } = useSettings();
  
  // Use refs to track if we've already made the initial API calls
  const initialFetchDone = useRef<boolean>(false);

  // Fetch geojson files list only once on component mount
  useEffect(() => {
    if (!initialFetchDone.current && geojsonFilesList.length === 0 && !isLoadingGeojsonFiles) {
      initialFetchDone.current = true;
      fetchGeojsonFilesList();
    }
  }, [fetchGeojsonFilesList, geojsonFilesList.length, isLoadingGeojsonFiles]);

  // Update local state when prop changes
  useEffect(() => {
    if (selectedGeojsonFilename && selectedGeojsonFilename !== localSelectedFile) {
      setLocalSelectedFile(selectedGeojsonFilename);
    }
  }, [selectedGeojsonFilename]);

  // Load chart data when a file is selected
  const loadChartData = useCallback(async (filename: string | null) => {
    if (!filename) {
      setChartData([]);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const response = await axios.get(`${apiBaseUrl}/static/geojson/${filename}`);
      const data = response.data;
      
      if (data && data.features) {
        const counts: { [key: string]: number } = {};
        data.features.forEach((f: any) => {
          const tid = f.properties?.type_id;
          if (tid != null) {
            const key = String(tid);
            counts[key] = (counts[key] || 0) + 1;
          }
        });
        
        const aggregated = Object.keys(counts).map(key => ({ 
          type_id: key, 
          count: counts[key] 
        }));
        
        // Sort by count in descending order
        aggregated.sort((a, b) => b.count - a.count);
        setChartData(aggregated);
      } else {
        // If no features found, set empty chart data
        setChartData([]);
        setError("No features found in the selected GeoJSON file");
      }
    } catch (err) {
      console.error("Error loading GeoJSON:", err);
      setChartData([]);
      setError("Failed to load GeoJSON data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Only call loadChartData when localSelectedFile changes
  useEffect(() => {
    if (localSelectedFile) {
      loadChartData(localSelectedFile);
    }
  }, [localSelectedFile, loadChartData]);

  const chartConfig = {
    count: {
      label: "Count",
      color: "hsl(var(--chart-1))",
    },
  } satisfies ChartConfig;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col space-y-3">
          <CardTitle>Class Distribution</CardTitle>
          <div className="flex items-center space-x-2">
            <FileJson className="h-4 w-4 opacity-70" />
            <Select 
              value={localSelectedFile || ""}
              onValueChange={(value) => value && setLocalSelectedFile(value)}
            >
              <SelectTrigger className="w-[240px]">
                <SelectValue placeholder="Select GeoJSON file" />
              </SelectTrigger>
              <SelectContent>
                {geojsonFilesList.length === 0 ? (
                  <SelectItem value="none" disabled>No GeoJSON files available</SelectItem>
                ) : (
                  geojsonFilesList.map((filename) => (
                    <SelectItem key={filename} value={filename}>{filename}</SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            <Button 
              variant="ghost" 
              size="sm" 
              className="ml-2"
              disabled={isLoadingGeojsonFiles} 
              onClick={() => {
                if (!isLoadingGeojsonFiles) {
                  fetchGeojsonFilesList();
                }
              }}
            >
              {isLoadingGeojsonFiles ? 'Loading...' : 'Refresh list'}
            </Button>
          </div>
          <CardDescription>
            {localSelectedFile ? "Type distribution in selected GeoJSON file" : "Select a GeoJSON file to display data"}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {chartData.length > 0 ? (
          <ChartContainer config={chartConfig} className="h-[40vh] w-full">
            <BarChart data={chartData} margin={{ top: 20, right: 30, left: 30, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="type_id" tickLine={false} tickMargin={10} axisLine={false} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
              <Bar dataKey="count" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]}>
                <LabelList dataKey="count" position="top" offset={12} className="fill-foreground" fontSize={12} />
              </Bar>
            </BarChart>
          </ChartContainer>
        ) : (
          <div className="flex flex-col items-center justify-center h-[40vh] w-full">
            {isLoading ? (
              <p className="text-muted-foreground">Loading data...</p>
            ) : error ? (
              <p className="text-red-500">{error}</p>
            ) : localSelectedFile ? (
              <p className="text-muted-foreground">No data available in this file</p>
            ) : (
              <p className="text-muted-foreground">Select a GeoJSON file to view class distribution</p>
            )}
          </div>
        )}
      </CardContent>
      <CardFooter className="flex-col items-start gap-2 text-sm">
        <div className="leading-none text-muted-foreground">
          Showing frequency of type_ids found in the selected GeoJSON file
        </div>
      </CardFooter>
    </Card>
  );
}
