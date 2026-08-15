import { ProtectedRoute } from '../../components/auth/ProtectedRoute';
import { MainLayoutClient } from '../../components/layout/DefaultLayout';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <MainLayoutClient>
        {children}
      </MainLayoutClient>
    </ProtectedRoute>
  );
}
