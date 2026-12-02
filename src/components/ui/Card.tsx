import React from "react";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
}

export function Card({
  padded = true,
  className = "",
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-white/[0.08] bg-secondary/90 backdrop-blur-sm ${
        padded ? "p-5 sm:p-6" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
