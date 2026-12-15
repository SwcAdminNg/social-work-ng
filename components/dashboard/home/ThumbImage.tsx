"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * A course picture, loaded straight from where it is stored. Sending it through
 * the image optimiser breaks every picture whenever the storage address changes.
 * If it can't load, it removes itself and the placeholder behind it shows.
 */
export function ThumbImage({ src, sizes }: { src: string; sizes: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <Image
      // The picture can fail before React attaches onError, so check once on mount too.
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setFailed(true);
      }}
      src={src}
      alt=""
      fill
      unoptimized
      sizes={sizes}
      className="sw-zoom object-cover"
      onError={() => setFailed(true)}
    />
  );
}
