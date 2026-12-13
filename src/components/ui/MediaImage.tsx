import Image, { type ImageProps } from "next/image";

export function MediaImage({ alt, ...props }: ImageProps & { src: string }) {
  const canOptimize = props.src.startsWith("/") && !props.src.startsWith("//");
  return <Image {...props} alt={alt} unoptimized={!canOptimize} />;
}
