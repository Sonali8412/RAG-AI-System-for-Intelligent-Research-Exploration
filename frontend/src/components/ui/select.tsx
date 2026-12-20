import * as React from "react";

import { cn } from "@/lib/utils";

const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "rounded border border-outline bg-surface-container-lowest px-3 py-2 text-body-sm text-on-surface focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/20",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";

export { Select };
