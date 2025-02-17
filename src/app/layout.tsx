import "./globals.css";
import { SidebarProvider } from "@/components/ui/sidebar"
import {
  TooltipProvider
} from "@/components/ui/tooltip"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <TooltipProvider>
          <SidebarProvider>
            {children}
          </SidebarProvider>
        </TooltipProvider>
      </body>
    </html>
  )
}



