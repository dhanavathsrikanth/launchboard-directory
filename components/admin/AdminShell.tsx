'use client';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Bell, ChevronsUpDown, CircleHelp, ClipboardCheck, Globe, LayoutDashboard, LogOut, Mail, Rocket, Search, PanelLeftClose, PanelLeftOpen, Send, X } from 'lucide-react';
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail, SidebarSeparator, SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { signOutAction } from '@/lib/actions/auth';

type AdminShellProps = { children: React.ReactNode; name: string; email: string; image: string | null; pending: number; unread: number };
const navigation = [
  { href: '/admin', label: 'Overview', description: 'Your directory at a glance', icon: LayoutDashboard, group: 'Workspace' },
  { href: '/admin/products', label: 'Submissions', description: 'Review and manage products', icon: ClipboardCheck, group: 'Workspace' },
  { href: '/admin/requests', label: 'Directory requests', description: 'Fulfill placement campaigns', icon: Globe, group: 'Workspace' },
  { href: '/admin/notifications', label: 'Notifications', description: 'New submissions and updates', icon: Bell, group: 'Activity' },
  { href: '/admin/newsletter', label: 'Newsletters', description: 'Curated daily and weekly digests', icon: Send, group: 'Activity' },
  { href: '/admin/email', label: 'Email delivery', description: 'Message queue and delivery log', icon: Mail, group: 'Activity' },
];
function WorkspaceSidebar({ name, email, image, pending, unread }: Omit<AdminShellProps, 'children'>) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile, toggleSidebar, state } = useSidebar();
  const closeOnMobile = () => { if (isMobile) setOpenMobile(false); };
  const collapsed = !isMobile && state === 'collapsed';
  return <Sidebar collapsible="icon" className="admin-navigation border-r border-border">
    <div className="admin-sidebar-layout">
      <SidebarHeader className="admin-sidebar-header">
        <Link href="/admin" className="admin-sidebar-brand" aria-label="Launchboard admin home" onClick={closeOnMobile}>
          <span className="admin-sidebar-logo"><Rocket className="size-4" strokeWidth={1.7}/></span>
          <span className="admin-sidebar-brand-copy"><span>Launchboard</span><span>Admin workspace</span></span>
        </Link>
        <Button variant="ghost" size="icon-sm" className="admin-sidebar-collapse" onClick={()=>isMobile?setOpenMobile(false):toggleSidebar()} aria-label={isMobile?'Close navigation':'Collapse navigation'}>{isMobile?<X className="size-4"/>:<PanelLeftClose className="size-4"/>}</Button>
      </SidebarHeader>
      {collapsed && <Button variant="ghost" size="icon-sm" className="admin-sidebar-expand" onClick={toggleSidebar} aria-label="Expand navigation"><PanelLeftOpen className="size-4"/></Button>}
      <SidebarContent className="admin-sidebar-content">
        <nav aria-label="Admin navigation" className="admin-sidebar-nav">
          {['Workspace', 'Activity'].map(group=><SidebarGroup key={group} className="admin-sidebar-group">
            <SidebarGroupLabel className="admin-sidebar-label">{group}</SidebarGroupLabel>
            <SidebarGroupContent><SidebarMenu className="gap-1">{navigation.filter(item=>item.group===group).map(item=>{
              const active=item.href==='/admin'?pathname==='/admin':pathname.startsWith(item.href);
              const count=item.href==='/admin/products'?pending:item.href==='/admin/notifications'?unread:0;
              return <SidebarMenuItem key={item.href}>
                <SidebarMenuButton asChild isActive={active} tooltip={count?`${item.label} · ${count} ${item.href==='/admin/products'?'awaiting review':'unread'}`:item.label} className="admin-sidebar-link">
                  <Link href={item.href} aria-label={count?`${item.label}, ${count} ${item.href==='/admin/products'?'awaiting review':'unread'}`:item.label} aria-current={active?'page':undefined} onClick={closeOnMobile}>
                    <item.icon strokeWidth={1.7}/><span className="admin-sidebar-link-label">{item.label}</span>
                    {count>0&&<span className="admin-sidebar-count" aria-hidden="true">{count>99?'99+':count}</span>}
                    {count>0&&<span className="admin-sidebar-rail-dot" aria-hidden="true"/>}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>;
            })}</SidebarMenu></SidebarGroupContent>
          </SidebarGroup>)}
        </nav>
        <div className="admin-sidebar-queue">
          <span className={`admin-sidebar-queue-dot ${pending?'has-pending':''}`}/>
          <span>{pending?`${pending} ${pending===1?'product':'products'} awaiting review`:'Review queue is clear'}</span>
          {pending>0&&<Link href="/admin/products?status=pending" onClick={closeOnMobile} aria-label="Open awaiting review queue"><ArrowUpRight className="size-3.5"/></Link>}
        </div>
      </SidebarContent>
      <SidebarFooter className="admin-sidebar-footer">
        <SidebarMenu><SidebarMenuItem><SidebarMenuButton asChild tooltip="View public directory" className="admin-sidebar-link admin-sidebar-site-link"><Link href="/" target="_blank" rel="noopener noreferrer" aria-label="View public directory"><ArrowUpRight strokeWidth={1.7}/><span className="admin-sidebar-link-label">View public directory</span></Link></SidebarMenuButton></SidebarMenuItem></SidebarMenu>
        <SidebarSeparator className="admin-sidebar-divider"/>
        <DropdownMenu><DropdownMenuTrigger asChild><SidebarMenuButton size="lg" tooltip="Your account" className="admin-sidebar-account" aria-label="Open account menu">
          <Avatar className="size-8 shrink-0 rounded-full"><AvatarImage src={image??undefined} alt=""/><AvatarFallback className="bg-slate-200 text-[11px] font-medium">{name.slice(0,2).toUpperCase()}</AvatarFallback></Avatar>
          <span className="admin-sidebar-account-copy"><span>{name}</span><span>Administrator</span></span><ChevronsUpDown className="admin-sidebar-account-chevron size-3.5"/>
        </SidebarMenuButton></DropdownMenuTrigger><DropdownMenuContent side={isMobile?'top':collapsed?'right':'top'} align="start" sideOffset={8} className="w-64 rounded-lg p-1.5">
          <DropdownMenuLabel className="px-2 py-2"><span className="block text-xs font-medium">{name}</span><span className="mt-1 block truncate text-[11px] font-normal text-muted-foreground">{email}</span></DropdownMenuLabel><DropdownMenuSeparator/>
          <DropdownMenuItem asChild><Link href="/dashboard" onClick={closeOnMobile}><LayoutDashboard className="size-4"/>Maker dashboard<ArrowUpRight className="ml-auto size-3.5"/></Link></DropdownMenuItem>
          <DropdownMenuItem asChild><Link href="/" target="_blank" rel="noopener noreferrer"><Rocket className="size-4"/>View Launchboard<ArrowUpRight className="ml-auto size-3.5"/></Link></DropdownMenuItem>
          <DropdownMenuSeparator/><form action={signOutAction}><DropdownMenuItem asChild><button type="submit" className="w-full"><LogOut className="size-4"/>Sign out</button></DropdownMenuItem></form>
        </DropdownMenuContent></DropdownMenu>
      </SidebarFooter>
    </div>
    <SidebarRail/>
  </Sidebar>;
}
export function AdminShell({ children, ...props }: AdminShellProps) {
  const pathname = usePathname();
  const current = pathname.startsWith('/admin/products/') ? 'Submission details' : navigation.find(item => item.href === pathname)?.label ?? 'Admin';
  return <div className="admin-workspace"><a href="#admin-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:p-3">Skip to content</a><SidebarProvider style={{"--sidebar-width":"240px","--sidebar-width-icon":"64px"} as CSSProperties}><WorkspaceSidebar {...props} /><SidebarInset className="min-w-0 bg-[#f7f8fa]"><header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b bg-white/95 px-4 backdrop-blur-sm md:px-8"><SidebarTrigger className="-ml-1 md:hidden" aria-label="Open navigation" /><Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" /><Breadcrumb><BreadcrumbList className="text-xs"><BreadcrumbItem className="hidden sm:block"><BreadcrumbLink asChild><Link href="/admin">Workspace</Link></BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator className="hidden sm:block" />{pathname.startsWith('/admin/products/')&&<BreadcrumbItem className="hidden sm:block"><BreadcrumbLink asChild><Link href="/admin/products">Submissions</Link></BreadcrumbLink></BreadcrumbItem>}{pathname.startsWith('/admin/products/')&&<BreadcrumbSeparator className="hidden sm:block"/>}<BreadcrumbItem><BreadcrumbPage>{current}</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb><form action="/admin/products" className="relative ml-auto hidden w-64 lg:block"><input type="hidden" name="status" value="all" /><Search className="pointer-events-none absolute left-3 top-2.5 size-3.5 text-slate-400" /><Input name="q" aria-label="Search all submissions" placeholder="Search submissions…" className="h-9 border-slate-200 bg-slate-50 pl-9 text-xs shadow-none" maxLength={100} /></form><Button variant="ghost" size="icon" className="relative ml-auto lg:ml-0" asChild><Link href="/admin/notifications" aria-label={props.unread ? `Notifications, ${props.unread} unread` : 'Notifications'}><Bell className="size-4" />{props.unread > 0 && <span className="absolute right-2 top-1.5 size-2 rounded-full border-2 border-white bg-amber-500" />}</Link></Button><Separator orientation="vertical" className="data-[orientation=vertical]:h-5" /><Button variant="ghost" size="sm" className="gap-1.5 text-xs" asChild><Link href="/" target="_blank">View site<ArrowUpRight className="size-3.5" /></Link></Button></header><div id="admin-content" className="mx-auto w-full max-w-[1440px] space-y-7 px-4 py-7 sm:px-6 md:px-8 lg:py-9">{children}</div><footer className="mt-auto flex flex-wrap items-center justify-between gap-2 px-4 py-5 text-[11px] text-slate-400 md:px-8"><span>Launchboard · Admin workspace</span><span className="flex items-center gap-1.5"><CircleHelp className="size-3" />Only approved products appear publicly</span></footer></SidebarInset></SidebarProvider></div>;
}
