import { useEffect, useState } from "react"
import { Link, Outlet, useLocation } from "react-router-dom"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { Navbar, NavbarBrand, NavbarActions } from "@/components/ui/navbar"
import { ErrorBoundary } from "@/components/layout/ErrorBoundary"
import { ContentArea } from "@/components/layout/ContentArea"
import { Home, Settings, FolderGit2, LogOut, User, FileText, Map, Mic, GraduationCap, Award, Crown, MoreHorizontal, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Logo } from "@/components/ui/logo"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"

const navItems = [
  { title: "Dashboard", icon: Home, url: "/dashboard" },
  { title: "Repositories", icon: FolderGit2, url: "/repositories" },
  { title: "Resume Upload", icon: FileText, url: "/resume" },
  { title: "Skill Gap", textLabel: "GAP", url: "/skill-gap" },
  { title: "Dynamic Roadmap", icon: Map, url: "/roadmap" },
  { title: "Mock Interview", icon: Mic, url: "/interview" },
  { title: "Academy", icon: GraduationCap, url: "/courses" },
  { title: "My Certificates", icon: Award, url: "/certificates" },
  { title: "Settings", icon: Settings, url: "/settings" },
]

export function DashboardLayout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const [moreOpen, setMoreOpen] = useState(false)

  useEffect(() => {
    setMoreOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const path = location.pathname;
    let title = 'PrepLens';

    if (path.includes('/dashboard')) {
      title = 'Developer Dashboard | PrepLens';
    } else if (path.includes('/repositories') || path.includes('/repo/')) {
      title = 'GitHub Code Analysis & Repositories | PrepLens';
    } else if (path.includes('/resume')) {
      title = 'AI Resume Analyzer | PrepLens';
    } else if (path.includes('/skill-gap')) {
      title = 'Skill Gap & Readiness Analysis | PrepLens';
    } else if (path.includes('/roadmap')) {
      title = 'Dynamic Developer Roadmap | PrepLens';
    } else if (path.includes('/interview')) {
      title = 'AI Technical Mock Interview | PrepLens';
    } else if (path.includes('/courses')) {
      title = 'Developer Academy & Courses | PrepLens';
    } else if (path.includes('/certificates')) {
      title = 'My Certificates | PrepLens';
    } else if (path.includes('/settings')) {
      title = 'Account Settings | PrepLens';
    } else {
      title = 'PrepLens — AI Platform for Developers';
    }

    document.title = title;
  }, [location.pathname]);
  
  return (
    <ErrorBoundary>
      <div className="flex h-[100dvh] w-full bg-background relative overflow-hidden">
        
        <div className="flex flex-1 flex-col min-w-0 min-h-0">
          <Navbar>
            <NavbarBrand>
              <Logo size="md" hideTextOnMobile={true} />
            </NavbarBrand>
            <NavbarActions>
              <Link
                to="/dev-pricing"
                className="hidden sm:inline-flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-bold px-3.5 py-1.5 rounded-full shadow-sm hover:shadow-md hover:scale-105 transition-all mr-2"
              >
                <Crown className="w-3.5 h-3.5" />
                Dev Pro
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 rounded-full hover:bg-muted">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-navy/5 text-brand-navy border border-brand-navy/10">
                      <User className="h-4 w-4" />
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-bold text-brand-navy">My Account</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {user?.role === 'ADMIN' && (
                    <DropdownMenuItem asChild>
                      <Link to="/admin/courses" className="cursor-pointer w-full flex items-center py-2 text-primary">
                        <Settings className="mr-3 h-4 w-4" />
                        <span className="font-medium">Admin Panel</span>
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild>
                    <Link to="/profile" className="cursor-pointer w-full flex items-center py-2">
                      <User className="mr-3 h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">Profile</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => logout()} className="py-2 text-red-600 focus:bg-red-50 focus:text-red-700">
                    <LogOut className="mr-3 h-4 w-4" />
                    <span className="font-medium">Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </NavbarActions>
          </Navbar>
          
          <ContentArea scrollable className="px-3 sm:px-4 py-4 sm:py-5">
            <div className="w-full pb-28">
              <Outlet />
            </div>
          </ContentArea>
        </div>

        {/* Phone More Drawer (< 640px) */}
        {moreOpen && (
          <div className="fixed inset-0 z-50 sm:hidden">
            <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setMoreOpen(false)} />
            <div className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-border bg-white p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl max-h-[82dvh] overflow-y-auto space-y-3 animate-in slide-in-from-bottom-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <span className="text-sm font-extrabold text-[#16325C]">Developer Suite</span>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:bg-slate-100"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { title: "Skill Gap", url: "/skill-gap", textLabel: "GAP" },
                  { title: "Roadmap", url: "/roadmap", icon: Map },
                  { title: "Mock Interview", url: "/interview", icon: Mic },
                  { title: "Certificates", url: "/certificates", icon: Award },
                  { title: "Settings", url: "/settings", icon: Settings },
                  { title: "Dev Pro", url: "/dev-pricing", icon: Crown },
                ].map((item) => (
                  <Link
                    key={item.url}
                    to={item.url}
                    onClick={() => setMoreOpen(false)}
                    className="flex items-center gap-2.5 min-h-[44px] px-3 py-2.5 rounded-xl border border-border bg-[#F7F6F2] text-xs font-bold text-[#16325C]"
                  >
                    {item.icon ? <item.icon className="w-4 h-4 text-brand-coral shrink-0" /> : <span className="text-[10px] font-black text-brand-coral">{item.textLabel}</span>}
                    <span className="truncate">{item.title}</span>
                  </Link>
                ))}
              </div>
              {user?.role === 'ADMIN' && (
                <Link
                  to="/admin/courses"
                  onClick={() => setMoreOpen(false)}
                  className="w-full flex items-center justify-center gap-2 min-h-[44px] rounded-xl border border-brand-coral/30 bg-brand-coral/10 text-xs font-bold text-brand-coral"
                >
                  <Settings className="w-4 h-4" />
                  <span>Admin Panel</span>
                </Link>
              )}
              <div className="flex items-center gap-2 pt-1">
                <Link
                  to="/profile"
                  onClick={() => setMoreOpen(false)}
                  className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl bg-[#16325C] text-white text-xs font-bold"
                >
                  <User className="w-4 h-4" />
                  <span>My Profile</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false)
                    logout()
                  }}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-bold"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Native-App Bottom Tab Bar (Phone < 640px) */}
        <nav
          aria-label="Developer mobile navigation"
          className="fixed bottom-0 inset-x-0 z-40 flex sm:hidden items-center justify-around border-t border-border bg-white/95 backdrop-blur-md px-1 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] shadow-[0_-4px_18px_rgba(22,50,92,0.08)]"
        >
          {[
            { title: "Home", icon: Home, url: "/dashboard" },
            { title: "Repos", icon: FolderGit2, url: "/repositories" },
            { title: "Resume", icon: FileText, url: "/resume" },
            { title: "Academy", icon: GraduationCap, url: "/courses" },
          ].map((tab) => {
            const isActive = location.pathname === tab.url || location.pathname.startsWith(`${tab.url}/`)
            return (
              <Link
                key={tab.url}
                to={tab.url}
                className={cn(
                  "flex flex-1 flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl px-1 py-1 text-[10px] font-bold transition-colors",
                  isActive ? "text-[#16325C] bg-[#FFE9E5]" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <tab.icon className={cn("w-4 h-4 shrink-0", isActive && "text-brand-coral")} />
                <span className="truncate">{tab.title}</span>
              </Link>
            )
          })}
          <button
            type="button"
            onClick={() => setMoreOpen((prev) => !prev)}
            className={cn(
              "flex flex-1 flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl px-1 py-1 text-[10px] font-bold transition-colors",
              moreOpen ? "text-[#16325C] bg-[#FFE9E5]" : "text-muted-foreground hover:text-foreground"
            )}
            aria-label="Open more developer tools"
          >
            <MoreHorizontal className="w-4 h-4 shrink-0" />
            <span>More</span>
          </button>
        </nav>

        {/* Mac-Style Bottom Dock (Tablet & Desktop >= 640px) */}
        <div className="hidden sm:block fixed bottom-3 left-1/2 -translate-x-1/2 z-50 max-w-[95vw] overflow-x-auto no-scrollbar">
          <div className="flex items-end gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 bg-background/90 backdrop-blur-xl border border-border shadow-[0_16px_40px_-12px_rgba(0,0,0,0.12)] rounded-2xl">
            <TooltipProvider delayDuration={0}>
              {navItems.map((item) => {
                const isActive = location.pathname === item.url || location.pathname.startsWith(`${item.url}/`)
                
                return (
                  <Tooltip key={item.title}>
                    <TooltipTrigger asChild>
                      <Link to={item.url} className="relative block shrink-0">
                        <motion.div
                          whileHover={{ scale: 1.18, y: -6 }}
                          whileTap={{ scale: 0.95 }}
                          transition={{ type: "spring", stiffness: 400, damping: 25 }}
                          className={cn(
                            "relative flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-xl transition-all duration-300",
                            isActive 
                              ? "bg-brand-coral text-white shadow-md shadow-brand-coral/35" 
                              : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground hover:shadow-sm"
                          )}
                        >
                          {item.icon ? (
                            <item.icon className="w-5 h-5" strokeWidth={2} />
                          ) : (
                            <span className="text-[11px] font-black tracking-widest">{item.textLabel}</span>
                          )}
                        </motion.div>
                        {isActive && (
                          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-brand-coral" />
                        )}
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent side="top" sideOffset={16} className="font-semibold px-3 py-1.5 rounded-lg text-xs shadow-xl border-border/50">
                      {item.title}
                    </TooltipContent>
                  </Tooltip>
                )
              })}
            </TooltipProvider>
          </div>
        </div>

      </div>
    </ErrorBoundary>
  )
}
