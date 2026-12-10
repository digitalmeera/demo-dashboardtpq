import React, { useEffect, useState } from 'react';

interface TpqLogoProps {
  logoDataUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const TpqLogo: React.FC<TpqLogoProps> = ({ logoDataUrl, size = 'md' }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [logoDataUrl]);

  const dim =
    size === 'lg' ? 'w-14 h-14' : size === 'sm' ? 'w-9 h-9' : 'w-11 h-11';

  if (logoDataUrl && !imgError) {
    return (
      <img
        src={logoDataUrl}
        alt="Lambang TPQ Nurul Hikmah"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${dim} rounded-xl object-cover border border-slate-200 bg-white shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${dim} rounded-xl bg-[#0b5d3b] text-white flex items-center justify-center shrink-0 border border-[#094a2f]`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-7 h-7"
      >
        <path
          d="M20 4L24.2 9.8L31.2 8.8L30.2 15.8L36 20L30.2 24.2L31.2 31.2L24.2 30.2L20 36L15.8 30.2L8.8 31.2L9.8 24.2L4 20L9.8 15.8L8.8 8.8L15.8 9.8L20 4Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
          className="opacity-35"
        />
        <path
          d="M11 15.5C14.2 14 17.5 14.5 20 16.8C22.5 14.5 25.8 14 29 15.5V26.5C25.8 25 22.5 25.5 20 27.5C17.5 25.5 14.2 25 11 26.5V15.5Z"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M20 16.8V27.5"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <circle cx="20" cy="11.5" r="1.4" fill="currentColor" />
      </svg>
    </div>
  );
};
