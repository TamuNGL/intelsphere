"use client"
import React from 'react';
import { Image as ImageIcon, Layers, Zap, ScanEye, HelpCircle, User, Sun, Moon, DatabaseZap, Eye, Map, ChartBar, Scale3d } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toggleSidebarExternally } from "@/components/ui/sidebarControl";

interface NavigationSidebarProps {
  isDarkMode: boolean;
  toggleTheme: () => void;
  setActiveTab: (value: "database" | "map" | "visualization" | "augmentation" | "diffusion") => void;
  activeTab: "database" | "map" | "visualization" | "augmentation" | "diffusion";
}

export default function NavigationSidebar({
  isDarkMode,
  toggleTheme,
  setActiveTab,
  activeTab,
}: NavigationSidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-20 flex h-full w-14 flex-col border-r bg-background/80 backdrop-blur-sm">
      <div className="border-b p-2">
        <Button variant="outline" size="icon" aria-label="Home">
          <Eye className="h-5 w-5" />
        </Button>
      </div>
      <nav className="grid gap-1 p-2">
      <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={`rounded-lg ${activeTab === "database" ? "bg-muted" : ""}`}
              aria-label="Database"
              onClick={() => {
                if (activeTab === "augmentation") toggleSidebarExternally();
                setActiveTab("database");
              }}
            >
              <DatabaseZap className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={5}>
            Database
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={`rounded-lg ${activeTab === "augmentation" ? "bg-muted" : ""}`}
              aria-label="Augmentation"
              onClick={() => { setActiveTab("augmentation"); toggleSidebarExternally(); }}
            >
              <Scale3d className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={5}>
            Augmentation
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={`rounded-lg ${activeTab === "diffusion" ? "bg-muted" : ""}`}
              aria-label="Diffusion-based Augmentation"
              onClick={() => { setActiveTab("diffusion"); toggleSidebarExternally(); }}
            >
              <Layers className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={5}>
          Diffusion-based Augmentation
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={`rounded-lg ${activeTab === "visualization" ? "bg-muted" : ""}`}
              aria-label="Visualization"
              onClick={() => {
                if (activeTab === "augmentation") toggleSidebarExternally();
                setActiveTab("visualization");
              }}
            >
              <ChartBar className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={5}>
            Visualization
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={`rounded-lg ${activeTab === "map" ? "bg-muted" : ""}`}
              aria-label="Map"
              onClick={() => {
                if (activeTab === "augmentation") toggleSidebarExternally();
                setActiveTab("map");
              }}
            >
              <Map className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={5}>
            Map
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-lg opacity-40 cursor-not-allowed"
              aria-label="CV Model"
              disabled
            >
              <Zap className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={5}>
            CV Model
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-lg opacity-40 cursor-not-allowed"
              aria-label="Classification"
              disabled
            >
              <ScanEye className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={5}>
            Classification
          </TooltipContent>
        </Tooltip>
      </nav>
      <nav className="mt-auto grid gap-1 p-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="mt-auto rounded-lg"
              aria-label="Help"
            >
              <HelpCircle className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={5}>
            Help
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="mt-auto rounded-lg opacity-40 cursor-not-allowed"
              aria-label="Account"
              disabled
            >
              <User className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={5}>
            Account
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="mt-auto rounded-lg"
              aria-label="Toggle Theme"
              onClick={toggleTheme}
            >
              {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={5}>
            Toggle Theme
          </TooltipContent>
        </Tooltip>
      </nav>
    </aside>
  )
}
