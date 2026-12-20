import React from "react";

interface RaiseLogoProps {
  className?: string;
  variant?: "default" | "auth";
}

export function RaiseLogo({
  className = "h-8 w-8 shrink-0 shadow-sm",
  variant = "default",
}: RaiseLogoProps) {
  const gradId = variant === "auth" ? "raiseLogoGradAuth" : "raiseLogoGrad";
  const startStop = variant === "auth" ? "#1E3A8A" : "#172554";
  const endStop = variant === "auth" ? "#3B82F6" : "#2563EB";
  const starColor = variant === "auth" ? "#C4B5FD" : "#A78BFA";

  return (
    <svg
      className={className}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="0"
          y1="0"
          x2="36"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={startStop} />
          <stop offset="100%" stopColor={endStop} />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="9" fill={`url(#${gradId})`} />
      <path
        d="M9 24.5V13.5C9 12.6716 9.67157 12 10.5 12H16.5C17.3284 12 18 12.6716 18 13.5V26C16.8 24.9 14.9 24.5 10.5 24.5H9Z"
        fill="#FFFFFF"
        fillOpacity="0.95"
      />
      <path
        d="M27 24.5V13.5C27 12.6716 26.3284 12 25.5 12H19.5C18.6716 12 18 12.6716 18 13.5V26C19.2 24.9 21.1 24.5 25.5 24.5H27Z"
        fill="#DBEAFE"
      />
      <path
        d="M18 5.5L19.45 9.05L23 10.5L19.45 11.95L18 15.5L16.55 11.95L13 10.5L16.55 9.05L18 5.5Z"
        fill={starColor}
      />
      <circle cx="18" cy="10.5" r="1.4" fill="#FFFFFF" />
    </svg>
  );
}
