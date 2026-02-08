import { HomeDashboardProvider, useHomeDashboardContext } from '@/features/home/HomeDashboardContext';
import { GuestHomeView, HomeDashboardView } from '@/features/home/components';
import { HomeTimeControl } from '@/features/home/shared';

function HomeContent() {
  const { activeUser } = useHomeDashboardContext();

  if (!activeUser) {
    return <GuestHomeView />;
  }

  return <HomeDashboardView />;
}

export function HomePage() {
  return (
    <HomeDashboardProvider initialControl={HomeTimeControl.Blitz}>
      <HomeContent />
    </HomeDashboardProvider>
  );
}
