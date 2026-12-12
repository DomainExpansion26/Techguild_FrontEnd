import { useEffect, useState } from "react";

const IMAGE_SRC_PATTERN = /^(https?:\/\/|data:image\/|blob:|\/)/i;

/** Renders circular user avatar image when value is a URL/path, otherwise 1-2 char fallback initials. */
export default function AvatarContent({ value, fallbackName = "User" }) {
  const [imgFailed, setImgFailed] = useState(false);
  const str = typeof value === "string" ? value.trim() : "";
  const isImageSrc = IMAGE_SRC_PATTERN.test(str);

  useEffect(() => {
    setImgFailed(false);
  }, [str]);

  const fallbackInitial =
    String(fallbackName || "U")
      .trim()
      .charAt(0)
      .toUpperCase() || "U";

  if (isImageSrc && !imgFailed) {
    return (
      <img
        src={str}
        alt={fallbackName || "User avatar"}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          borderRadius: "50%",
          display: "block",
        }}
        onError={() => setImgFailed(true)}
      />
    );
  }

  if (str && !isImageSrc) {
    return str.slice(0, 2).toUpperCase();
  }

  return fallbackInitial;
}
