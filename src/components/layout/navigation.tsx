import {
  HomeIcon,
  MagnifyingGlassIcon,
  PuzzlePieceIcon,
} from '@heroicons/react/24/outline';
import type { ReactNode } from 'react';

export interface NavItem {
  label: string;
  to: string;
  match: (pathname: string) => boolean;
  icon: ReactNode;
}

export interface ViewMeta {
  title: string;
  subtitle: string;
  breadcrumbs: string[];
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: 'Home',
    to: '/',
    match: (pathname) => pathname === '/',
    icon: <HomeIcon className="h-5 w-5" />,
  },
  {
    label: 'Analyze Games',
    to: '/games',
    match: (pathname) => pathname === '/games',
    icon: <MagnifyingGlassIcon className="h-5 w-5" />,
  },
  {
    label: 'Solve Puzzles',
    to: '/train',
    match: (pathname) => pathname === '/train',
    icon: <PuzzlePieceIcon className="h-5 w-5" />,
  },
];

export function getViewMeta(pathname: string): ViewMeta {
  if (pathname === '/') {
    return {
      title: 'Dashboard',
      subtitle: 'Import your games, run local analysis, and turn blunders into training reps.',
      breadcrumbs: ['Home', 'Dashboard'],
    };
  }

  if (pathname === '/games') {
    return {
      title: 'Game Database',
      subtitle: 'Filter your recent games and jump straight into replay + analysis.',
      breadcrumbs: ['Analyze Games'],
    };
  }

  if (pathname.startsWith('/game/')) {
    return {
      title: 'Replay & Analysis',
      subtitle: 'Scrub the timeline, inspect eval swings, and generate tactical drills.',
      breadcrumbs: ['Analyze Games', 'Replay & Analysis'],
    };
  }

  if (pathname === '/settings') {
    return {
      title: 'Settings',
      subtitle: 'Manage local preferences for this device.',
      breadcrumbs: ['Settings', 'Preferences'],
    };
  }

  return {
    title: 'Training Arena',
    subtitle: 'Solve best-move positions sourced from your own mistakes.',
    breadcrumbs: ['Solve Puzzles', 'Training Arena'],
  };
}
