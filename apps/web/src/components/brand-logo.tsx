import Image from "next/image";

import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  height?: number;
}

/** USDC lockup from dcim-ico-qn (`public/brand/usdc-logo-light.png`, 900×300). */
export const BrandLogo = ({ className, height = 48 }: BrandLogoProps) => {
  const width = Math.round(height * 3);

  return (
    <Image
      src="/brand/usdc-logo-light.png"
      alt="USDC"
      width={width}
      height={height}
      className={cn("object-contain object-left", className)}
      priority
    />
  );
};
