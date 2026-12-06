import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const skeletonVariants = cva("preplens-skeleton rounded-lg", {
  variants: {
    variant: {
      default: "",
      text: "h-4 w-full",
      avatar: "h-10 w-10 rounded-full",
      card: "h-32 w-full rounded-2xl",
      tableRow: "h-12 w-full rounded-none border-b border-border",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export interface SkeletonProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof skeletonVariants> {}

function Skeleton({ className, variant, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(skeletonVariants({ variant, className }))}
      {...props}
    />
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export { Skeleton, skeletonVariants };
