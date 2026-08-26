import { useEffect, useRef } from "react";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// Renders Google's official Sign-In button and hands the resulting
// credential (ID token) up to the parent via onCredential.
const GoogleAuthButton = ({ onCredential }) => {
  const btnRef = useRef(null);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID.includes("your_google_client_id")) return;

    const init = () => {
      if (!window.google || !btnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => onCredential(response.credential),
      });
      window.google.accounts.id.renderButton(btnRef.current, {
        theme: "filled_black",
        size: "large",
        shape: "pill",
        width: 320,
      });
    };

    if (window.google) {
      init();
    } else {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = init;
      document.body.appendChild(script);
    }
  }, [onCredential]);

  if (!GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID.includes("your_google_client_id")) {
    return (
      <div className="text-xs text-mist-500 text-center border border-dashed border-base-700 rounded-xl py-3 px-4">
        Add VITE_GOOGLE_CLIENT_ID in nexchat/.env to enable Google Sign-In
      </div>
    );
  }

  return <div ref={btnRef} className="flex justify-center" />;
};

export default GoogleAuthButton;
