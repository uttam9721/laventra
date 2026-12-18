import { useState } from 'react';

const fallbackImage = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 520"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f8dce9"/><stop offset="1" stop-color="#e8bfd2"/></linearGradient></defs><rect width="400" height="520" fill="url(#g)"/><circle cx="200" cy="170" r="78" fill="#fff" fill-opacity=".82"/><path d="M58 490c7-116 67-178 142-178s135 62 142 178" fill="#fff" fill-opacity=".82"/></svg>`)}`;

export default function ProfileImage({ src, alt = 'Profile photo', ...props }) {
  const [failedSource, setFailedSource] = useState(null);
  const imageSrc = src && src !== failedSource ? src : fallbackImage;

  return (
    <img
      {...props}
      src={imageSrc}
      alt={alt}
      onError={() => setFailedSource(src || fallbackImage)}
    />
  );
}
