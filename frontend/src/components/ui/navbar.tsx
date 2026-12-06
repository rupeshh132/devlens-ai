import * as React from "react"
import { cn } from "@/lib/utils"

const Navbar = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <header
      ref={ref}
      className={cn(
        "sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur-md supports-[backdrop-filter]:bg-white/95 shrink-0",
        className
      )}
      {...props}
    >
      <div className="flex h-14 w-full items-center justify-between pl-2.5 sm:pl-3.5 pr-4 sm:pr-5">
        {props.children}
      </div>
    </header>
  )
)
Navbar.displayName = "Navbar"

const NavbarBrand = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("mr-4 flex items-center shrink-0", className)}
      {...props}
    />
  )
)
NavbarBrand.displayName = "NavbarBrand"

const NavbarActions = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("flex flex-1 items-center justify-between space-x-2 md:justify-end", className)}
      {...props}
    />
  )
)
NavbarActions.displayName = "NavbarActions"

export { Navbar, NavbarBrand, NavbarActions }
