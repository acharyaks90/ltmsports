"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

const FALLBACK_SRC = "/product-placeholder.svg";

type ProductImageProps = Omit<ImageProps, "src" | "onError"> & { src: string };

// Swaps in a local placeholder if the catalog image URL fails to load.
export function ProductImage({ src, alt, ...props }: ProductImageProps) {
  const [imgSrc, setImgSrc] = useState(src);

  return (
    <Image
      {...props}
      src={imgSrc}
      alt={alt}
      onError={() => {
        if (imgSrc !== FALLBACK_SRC) {
          setImgSrc(FALLBACK_SRC);
        }
      }}
    />
  );
}
