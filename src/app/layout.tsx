import "./globals.css";
import { SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Toaster } from "@/components/ui/sonner"
import { SettingsProvider } from "@/contexts/SettingsContext"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Satellite Image Preprocessor",
  description: "A tool for preprocessing satellite imagery",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <TooltipProvider>
          <SidebarProvider>
            <SettingsProvider>
              {children}
            </SettingsProvider>
          </SidebarProvider>
        </TooltipProvider>
        <Toaster />
      </body>
    </html>
  )
}



