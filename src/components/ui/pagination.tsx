// components/ui/pagination.tsx

import * as React from "react"
import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button, ButtonProps, buttonVariants } from "@/components/ui/button"

interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  className?: string
}

const Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
  className,
  ...props
}: PaginationProps & React.ComponentProps<"nav">) => {
  const pageNumbers = []

  // Limit the number of page buttons displayed
  const maxPageButtons = 5
  let startPage = Math.max(currentPage - Math.floor(maxPageButtons / 2), 1)
  let endPage = startPage + maxPageButtons - 1

  if (endPage > totalPages) {
    endPage = totalPages
    startPage = Math.max(endPage - maxPageButtons + 1, 1)
  }

  for (let i = startPage; i <= endPage; i++) {
    pageNumbers.push(i)
  }

  return (
    <nav
      role="navigation"
      aria-label="pagination"
      className={cn("flex items-center justify-center space-x-1", className)}
      {...props}
    >
      <PaginationPrevious
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
      />
      {startPage > 1 && (
        <>
          <PaginationLink
            onClick={() => onPageChange(1)}
          >
            1
          </PaginationLink>
          {startPage > 2 && <PaginationEllipsis />}
        </>
      )}
      {pageNumbers.map((number) => (
        <PaginationLink
          key={number}
          isActive={number === currentPage}
          onClick={() => onPageChange(number)}
        >
          {number}
        </PaginationLink>
      ))}
      {endPage < totalPages && (
        <>
          {endPage < totalPages - 1 && <PaginationEllipsis />}
          <PaginationLink
            onClick={() => onPageChange(totalPages)}
          >
            {totalPages}
          </PaginationLink>
        </>
      )}
      <PaginationNext
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
      />
    </nav>
  )
}
Pagination.displayName = "Pagination"

const PaginationEllipsis = () => (
  <span
    aria-hidden
    className="flex h-9 w-9 items-center justify-center"
  >
    <MoreHorizontal className="h-4 w-4" />
    <span className="sr-only">More pages</span>
  </span>
)
PaginationEllipsis.displayName = "PaginationEllipsis"

const PaginationLink = ({
  className,
  isActive,
  size = "icon",
  ...props
}: PaginationLinkProps) => (
  <Button
    aria-current={isActive ? "page" : undefined}
    variant={isActive ? "default" : "outline"}
    size={size}
    className={cn(className)}
    {...props}
  />
)
PaginationLink.displayName = "PaginationLink"

const PaginationPrevious = ({
  className,
  ...props
}: ButtonProps) => (
  <Button
    aria-label="Go to previous page"
    size="default"
    variant="outline"
    className={cn("gap-1 pl-2.5", className)}
    {...props}
  >
    <ChevronLeft className="h-4 w-4" />
    <span>Previous</span>
  </Button>
)
PaginationPrevious.displayName = "PaginationPrevious"

const PaginationNext = ({
  className,
  ...props
}: ButtonProps) => (
  <Button
    aria-label="Go to next page"
    size="default"
    variant="outline"
    className={cn("gap-1 pr-2.5", className)}
    {...props}
  >
    <span>Next</span>
    <ChevronRight className="h-4 w-4" />
  </Button>
)
PaginationNext.displayName = "PaginationNext"

type PaginationLinkProps = {
  isActive?: boolean
} & ButtonProps

export {
  Pagination,
  PaginationEllipsis,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
}