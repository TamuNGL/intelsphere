"use client"
import { useSettingsContext } from "@/contexts/SettingsContext";

export default function useSettings() {
  // Use the settings context which handles both state and localStorage
  const settings = useSettingsContext();
  
  return settings;
}
