import Image, { type ImageProps } from "next/image";
import { CLOUDINARY_CLOUD_NAME } from "@/constants/cloudinary";

export function MediaImage({ alt, ...props }: ImageProps & { src: string }) {
  // Imported assets from other hosts still render directly in the browser.
  const canOptimize = props.src.startsWith("/") && !props.src.startsWith("//")
    || props.src.startsWith(`https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/`)
    || props.src.startsWith("https://images.unsplash.com/");
  return <Image {...props} alt={alt} unoptimized={!canOptimize} />;
}
