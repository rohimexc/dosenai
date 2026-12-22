import {
  FileSpreadsheet,
  CalendarDays,
  BookOpen,
  ScrollText,
  Presentation,
  FileText,
  ClipboardCheck,
  HelpCircle,
  GitBranch,
  MessageSquareText,
  Award,
  Microscope,
  Users,
  Sparkles,
  Table2,
  BarChart3,
  Newspaper,
  Reply,
  GraduationCap,
  TrendingUp,
} from 'lucide-react';

const ICON_MAP = {
  FileSpreadsheet,
  CalendarDays,
  BookOpen,
  ScrollText,
  Presentation,
  FileText,
  ClipboardCheck,
  HelpCircle,
  GitBranch,
  MessageSquareText,
  Award,
  Microscope,
  Users,
  Sparkles,
  Table2,
  BarChart3,
  Newspaper,
  Reply,
  GraduationCap,
  TrendingUp,
} as const;

export function ToolIcon({ name, className = 'w-4 h-4' }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name as keyof typeof ICON_MAP] || Sparkles;
  return <Icon className={className} />;
}
