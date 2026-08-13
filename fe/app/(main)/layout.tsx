import { ProtectedRoute } from '../../components/ProtectedRoute';
import { Sidebar as AppSidebar } from '../../components/layout/Sidebar';
import { Header } from '../../components/layout/Header';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <SidebarProvider defaultOpen={true}>
        <div className="flex h-screen w-full bg-background text-foreground overflow-hidden font-sans">
          <AppSidebar />

          <SidebarInset className="flex-1 flex flex-col relative overflow-hidden bg-transparent">
            <Header />

            <div className="flex-1 overflow-y-auto overflow-x-hidden p-8 relative scroll-smooth">
              {/* Subtle background glow */}


              <div className="relative z-10 h-full max-w-7xl mx-auto">
                {children}
              </div>
            </div>
          </SidebarInset>
        </div>
      </SidebarProvider >
    </ProtectedRoute >
  );
}
