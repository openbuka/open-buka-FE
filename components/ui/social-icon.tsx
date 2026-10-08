// Lucide no longer ships brand logos; keep these small monochrome marks local.
export function SocialIcon({
  id,
}: {
  id: "instagram" | "tiktok" | "facebook" | "x" | "whatsapp" | "telegram";
}) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {id === "whatsapp" && (
        <>
          <path
            d="M20.5 11.6a8.5 8.5 0 0 1-12.6 7.5L3 20.5l1.4-4.7a8.5 8.5 0 1 1 16.1-4.2Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M8.3 6.9c-.4 0-1.3.6-1.3 1.7 0 2.7 4.1 6.8 6.9 6.8 1.1 0 1.9-.8 1.9-1.4 0-.3-.1-.4-.4-.6l-1.6-.8c-.3-.1-.5-.1-.7.2l-.6.7c-.2.2-.4.2-.7.1a8.3 8.3 0 0 1-3.1-3c-.2-.3-.2-.5 0-.7l.5-.6c.2-.2.3-.4.2-.7l-.7-1.4c-.1-.3-.2-.3-.4-.3Z" />
        </>
      )}
      {id === "telegram" && (
        <path
          d="m21.5 3.3-3.4 17c-.3 1.2-1 1.4-2 .8l-5.2-3.9-2.5 2.4c-.3.3-.6.5-1.1.5l.4-5.3L17.3 6c.4-.4-.1-.6-.6-.3L4.9 13.1l-5-1.6c-1.1-.3-1.1-1.1.2-1.6L20 2.3c.9-.3 1.7.2 1.5 1Z"
          transform="translate(2 1) scale(.85)"
        />
      )}
      {id === "instagram" && (
        <>
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <circle
            cx="12"
            cy="12"
            r="4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <circle cx="17.5" cy="6.5" r="1.1" />
        </>
      )}
      {id === "tiktok" && (
        <path d="M16.6 2c.3 2.6 1.8 4.2 4.4 4.4v3.3a10.2 10.2 0 0 1-4.4-1.3v7.1a6.5 6.5 0 1 1-6.5-6.5h.9v3.4a3.1 3.1 0 1 0 2.2 3V2h3.4Z" />
      )}
      {id === "facebook" && (
        <path d="M14 22v-9h3l.5-3.5H14V7.3c0-1 .3-1.8 1.8-1.8h1.9V2.3c-.3-.1-1.5-.3-2.8-.3-2.8 0-4.7 1.7-4.7 4.9v2.6H7V13h3.2v9H14Z" />
      )}
      {id === "x" && (
        <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.5 22H2.3l8.2-9.4L.8 2h6.4l5.6 8.4L18.9 2Zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20Z" />
      )}
    </svg>
  );
}
