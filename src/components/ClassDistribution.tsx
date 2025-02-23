"use client"

import { TrendingUp } from "lucide-react"
import { Bar, BarChart, CartesianGrid, LabelList, XAxis } from "recharts"
import { useState, useEffect } from "react"
import { API_BASE_URL } from "../constants"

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

export const ClassDistribution = ({ selectedGeojsonFilename }: { selectedGeojsonFilename: string | null }) => {
  const [chartData, setChartData] = useState<Array<{ type_id: string; count: number }>>([]);

  useEffect(() => {
    if (selectedGeojsonFilename) {
      fetch(`${API_BASE_URL}/static/geojson/${selectedGeojsonFilename}`)
        .then(res => res.json())
        .then((data) => {
          if (data && data.features) {
            const counts: { [key: string]: number } = {};
            data.features.forEach((f: any) => {
              const tid = f.properties?.type_id;
              if (tid != null) {
                const key = String(tid);
                counts[key] = (counts[key] || 0) + 1;
              }
            });
            const aggregated = Object.keys(counts).map(key => ({ type_id: key, count: counts[key] }));
            aggregated.sort((a, b) => b.count - a.count); // Graph sorted by count in descending order
            setChartData(aggregated);
          } else {
            setChartData([]);
          }
        })
        .catch(err => {
          console.error("Error loading GeoJSON:", err);
          setChartData([]);
        });
    } else {
      setChartData([]);
    }
  }, [selectedGeojsonFilename]);

  const chartConfig = {
    count: {
      label: "Count",
      color: "hsl(var(--chart-1))",
    },
  } satisfies ChartConfig;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Class Distribution</CardTitle>
        <CardDescription>
          {selectedGeojsonFilename ? "Type distribution in selected GeoJSON file" : "Select a GeoJSON file to display data"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[40vh] w-full">
          <BarChart data={chartData} margin={{ top: 20 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="type_id" tickLine={false} tickMargin={10} axisLine={false} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
            <Bar dataKey="count" fill="var(--color-count)" radius={8}>
              <LabelList position="top" offset={12} className="fill-foreground" fontSize={12} />
            </Bar>
          </BarChart>
        </ChartContainer>
      </CardContent>
      <CardFooter className="flex-col items-start gap-2 text-sm">
        {/* <div className="flex gap-2 font-medium leading-none">
          Trending up by 5.2% this month <TrendingUp className="h-4 w-4" />
        </div> */}
        <div className="leading-none text-muted-foreground">
          Showing frequency of type_ids found in the selected GeoJSON file
        </div>
      </CardFooter>
    </Card>
  );
}
