import Link from "next/link";
import Image from "next/image";
import clsx from "clsx";

// Transparent PNGs of the brand logo; the light-text version is for dark backgrounds.
const LOGO = { width: 687, height: 141 };

export default function Logo({
  variant = "light",
  className = "h-11 sm:h-12",
}: {
  variant?: "light" | "dark";
  className?: string; // sets the height; the width follows the logo's proportions
}) {
  const dark = variant === "dark";

  return (
    <Link href="/" className="flex shrink-0 items-center">
      <Image
        src={dark ? "/logo-light.png" : "/logo.png"}
        alt="NanoNova Research & Training Centre, Surat"
        width={LOGO.width}
        height={LOGO.height}
        sizes="260px"
        loading="eager"
        className={clsx("w-auto", className)}
      />
    </Link>
  );
}
