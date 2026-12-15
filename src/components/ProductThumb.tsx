"use client";

import { useState } from "react";

const GRADIENTS = [
  "#d9d5c8, #b9b3a0",
  "#f0dcb8, #dcb877",
  "#d8c9e6, #b79fd0",
  "#cfe3d6, #a8c9b3",
  "#f3b6c4, #d9647f",
  "#c9d9ec, #7f9fc6",
  "#f5e6d8, #d9b896",
  "#d6ecef, #88c2ca",
  "#e4dcf2, #a99bd2",
];

const SIZES = {
  lg: "h-[68px] w-[54px] rounded-[10px_10px_20px_20px]",
  md: "h-[54px] w-11 rounded-[8px_8px_16px_16px]",
};

/** Product photo when the catalogue has one, otherwise a tinted bottle shape. */
export default function ProductThumb({
  barcode,
  imageUrl,
  size,
}: {
  barcode: string;
  imageUrl: string | null;
  size: keyof typeof SIZES;
}) {
  const [failed, setFailed] = useState(false);
  const sum = [...barcode].reduce((total, ch) => total + ch.charCodeAt(0), 0);
  const gradient = `linear-gradient(160deg, ${GRADIENTS[sum % GRADIENTS.length]})`;

  if (imageUrl && !failed) {
    return (
      <span className={`block shrink-0 overflow-hidden border border-line bg-white ${SIZES[size]}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }
  return <span aria-hidden="true" className={`block shrink-0 ${SIZES[size]}`} style={{ background: gradient }} />;
}
