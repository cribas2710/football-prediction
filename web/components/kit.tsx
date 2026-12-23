import { useId } from "react";
import { kitOf } from "@/lib/kits";

const BODY = "M9 4 L13 6.4 L19 6.4 L23 4 L25 7 L25 29 L7 29 L7 7 Z";

export function Kit({ team, size = 24 }: { team: string; size?: number }) {
  const { body, second, sleeve, pattern } = kitOf(team);
  const id = useId();
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden className="shrink-0">
      <clipPath id={id}><path d={BODY} /></clipPath>
      <path d="M9 4 L1 9.5 L4 16.5 L8 14.5 Z M23 4 L31 9.5 L28 16.5 L24 14.5 Z" fill={sleeve} />
      <g clipPath={`url(#${id})`}>
        <rect width="32" height="32" fill={body} />
        {pattern === "stripes" && [10, 17, 24].map((x) => <rect key={x} x={x - 1.8} width="3.6" height="32" fill={second} />)}
        {pattern === "halves" && <rect x="16" width="16" height="32" fill={second} />}
      </g>
      <path d="M9 4 L1 9.5 L4 16.5 L7 15 L7 29 L25 29 L25 15 L28 16.5 L31 9.5 L23 4 L19 6.4 L13 6.4 Z" fill="none" stroke="#fff" strokeOpacity=".28" />
      <path d="M13 6.4 L16 9.6 L19 6.4" fill="none" stroke={pattern === "plain" ? second : "#fff"} strokeWidth="1.6" />
    </svg>
  );
}
