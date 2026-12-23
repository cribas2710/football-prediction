import type { ReactNode } from "react";

const icon = (children: ReactNode, fill = "none") =>
  function Icon({ size = 18, className = "" }: { size?: number; className?: string }) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className={`shrink-0 ${className}`}
        fill={fill} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
    );
  };

export const SearchIcon = icon(<><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>);
export const BellIcon = icon(<><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7 2.5 8h-17C3.5 16 6 15 6 9Z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></>);
export const ChevronDown = icon(<path d="m6 9 6 6 6-6" />);
export const ChevronLeft = icon(<path d="m15 6-6 6 6 6" />);
export const ChevronRight = icon(<path d="m9 6 6 6-6 6" />);
export const CalendarIcon = icon(<><rect x="4" y="5" width="16" height="16" rx="2" /><path d="M8 3v4M16 3v4M4 10h16" /></>);
export const PercentIcon = icon(<><path d="M18 6 6 18" /><circle cx="7.5" cy="7.5" r="2.2" /><circle cx="16.5" cy="16.5" r="2.2" /></>);
export const CoinIcon = icon(<><circle cx="12" cy="12" r="8.5" /><path d="M14.5 9.2c-.6-.8-1.5-1.2-2.5-1.2-1.4 0-2.5.8-2.5 2s1.1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-1.900-.4-2.5-1.2M12 6.5V8M12 16v1.5" /></>);
export const FlameIcon = icon(<path d="M12 3c.5 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.2 1.2-3.7 2.5-5 .3 1.5 1 2.3 1.8 2.5C11.5 9 10.5 6 12 3Z" />);
export const UpDownIcon = icon(<path d="M8 20V5M4.5 8.5 8 5l3.5 3.5M16 4v15M12.5 15.5 16 19l3.5-3.5" />);
export const SwapIcon = icon(<path d="M4 8.5h15M15.5 5 19 8.5 15.5 12M20 16H5M8.5 12.5 5 16l3.5 3.5" />);
export const ListIcon = icon(<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />);
export const BoltIcon = icon(<path d="M13 3 5 13.5h6L10.5 21 19 10.5h-6.5Z" />);
export const RepeatIcon = icon(<path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4" />);
export const DownloadIcon = icon(<path d="M12 4v11m-4-4 4 4 4-4M5 20h14" />);
export const PlusIcon = icon(<path d="M12 5v14M5 12h14" />);
export const WarnIcon = icon(<path d="M12 4 2.8 20h18.4ZM12 10v4M12 17h.01" />);
export const StarIcon = ({ on, size = 19 }: { on: boolean; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
    <path d="m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3.1L6.4 20l1.2-6.2L3 9.5l6.3-.8Z" />
  </svg>
);
export const BallIcon = ({ size = 16 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="shrink-0">
    <circle cx="12" cy="12" r="10" fill="#f1f5f9" /><path d="m12 7 4.7 3.4-1.8 5.6H9.1l-1.8-5.6ZM12 2v5M21.5 9.5l-4.8.9M18 20l-3.1-4M6 20l3.1-4M2.5 9.5l4.8.9" fill="#0c1222" stroke="#0c1222" strokeWidth="1.4" />
  </svg>
);
export const CardIcon = ({ size = 14 }: { size?: number }) => (
  <svg viewBox="0 0 10 14" width={size * 0.72} height={size} aria-hidden className="shrink-0"><rect width="10" height="14" rx="1.5" fill="#facc15" /></svg>
);
