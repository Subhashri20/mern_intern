import { cn } from "cn";

function Input({ className, ...props }) {
  return (
    <input
      data-slot="input"
      className={cn(
        "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        className
      )}
      {...props}
    />
  );
}

export { Input };
