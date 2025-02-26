import "./globals.css";
import { SidebarProvider } from "@/components/ui/sidebar"
import {
  TooltipProvider
} from "@/components/ui/tooltip"
import { Toaster } from "@/components/ui/sonner"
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
            {children}
          </SidebarProvider>
        </TooltipProvider>
        <Toaster />
      </body>
    </html>
  )
}



