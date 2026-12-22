"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

type FallbackImageProps = Omit<ImageProps, "src" | "onError"> & {
  src: string;
  fallbackSrc: string;
};

export function FallbackImage({
  src,
  fallbackSrc,
  alt,
  unoptimized = true,
  ...props
}: FallbackImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const resolvedSrc = !src || failedSrc === src ? fallbackSrc : src;

  return (
    <Image
      {...props}
      src={resolvedSrc}
      alt={alt}
      unoptimized={unoptimized}
      onError={() => {
        if (resolvedSrc !== fallbackSrc) {
          setFailedSrc(src);
        }
      }}
    />
  );
}
