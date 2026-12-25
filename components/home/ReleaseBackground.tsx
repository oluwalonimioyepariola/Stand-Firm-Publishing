"use client";

import Image from "next/image";
import styles from "./ReleaseBackground.module.css";

export function ReleaseBackground({ src }: { src: string | null }) {
  if (!src) return null;
  return (
    <div aria-hidden="true" className={styles.art} data-release-background="">
      <Image
        key={src}
        src={src}
        alt=""
        fill
        loading="eager"
        unoptimized
        onLoad={({ currentTarget }) => {
          currentTarget.dataset.loaded = "true";
        }}
        onError={({ currentTarget }) => {
          delete currentTarget.dataset.loaded;
        }}
      />
    </div>
  );
}
