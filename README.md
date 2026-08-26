# NexChat 💬

A full-featured real-time chat app — 1-to-1 & group messaging, typing/seen/online status, image/video/PDF/audio sharing, voice notes, emoji + GIF picker, reactions, reply, edit, delete-for-everyone, search, browser notifications, dark mode, and PWA support.

Account & safety: email + password signup with email OTP verification, Google login, username, phone number, profile photo/name/bio, online/offline & last-seen with privacy controls (everyone/nobody for last seen, profile photo, about), block/unblock, report user, and change password.

**Stack:** React + Vite + Tailwind CSS (frontend) · Node.js + Express + Socket.io + MongoDB (backend) · Cloudinary (media storage)

---

## 1. Prerequisites

Install these once on your PC before opening the project:

1. **Node.js** (v18 or newer) → https://nodejs.org
2. **VS Code** → https://code.visualstudio.com
3. A **MongoDB** database — easiest option is a free cluster on **MongoDB Atlas** → https://www.mongodb.com/cloud/atlas (or install MongoDB locally)
4. A free **Cloudinary** account (for storing images/videos/PDFs/voice notes) → https://cloudinary.com — after signup, your Dashboard shows `Cloud name`, `API Key`, `API Secret`
5. (Optional, for Google Login) A **Google OAuth Client ID** → https://console.cloud.google.com/apis/credentials → create "OAuth client ID" → type "Web application" → add `http://localhost:5173` under Authorized JavaScript origins

---

## 2. Open the project in VS Code

1. Unzip this folder.
2. Open VS Code → `File > Open Folder` → select the unzipped `NexChat` folder.
3. Open a terminal in VS Code: `Terminal > New Terminal`.
4. Recommended extension (VS Code will prompt you): **Tailwind CSS IntelliSense** — install it so Tailwind classes autocomplete and don't show as "unknown class" warnings. Nothing else is required.

You'll run two terminals side by side — one for the backend, one for the frontend.

---

## 3. Backend setup

```bash
cd backend
npm install
```

Rename `.env.example` to `.env` and fill in your real values:

```
MONGO_URI=your-mongodb-connection-string
JWT_SECRET=any-long-random-string
PORT=5000
CLIENT_URL=http://localhost:5173
GOOGLE_CLIENT_ID=your-google-client-id   (optional)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="NexChat <your-email@gmail.com>"
```

**About `SMTP_*`:** these are used to email the 6-digit OTP code new users must enter to verify their account. For Gmail, you can't use your normal password — go to your Google Account → Security → 2-Step Verification → **App Passwords**, generate one, and use that as `SMTP_PASS`. Any other SMTP provider (Brevo, Mailtrap, SendGrid, etc.) works too — just swap in its host/port/user/pass.

Run it:

```bash
npm run dev
```

You should see `NexChat server running on http://localhost:5000`.

---

## 4. Frontend setup

Open a **second terminal**:

```bash
cd nexchat
npm install
```

Rename `.env.example` to `.env`:

```
VITE_API_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=your-google-client-id   (optional)
VITE_GIPHY_API_KEY=dc6zaTOxFJmzC
```

The GIPHY key above is a public demo key that already works — get your own free key at https://developers.giphy.com if you want higher rate limits.

Run it:

```bash
npm run dev
```

Open **http://localhost:5173** in your browser. Sign up, open the same app in a second browser (or incognito) with a second account, and start chatting — messages, typing, and online status sync instantly.

---

## 5. Building for production

```bash
cd nexchat
npm run build
```

This outputs a `dist/` folder you can deploy to Vercel/Netlify. Deploy `backend/` to Render/Railway and update `VITE_API_URL` and `CLIENT_URL` accordingly.

---

## 6. Feature checklist

| Area | Features |
|---|---|
| Auth | Signup, Login, JWT sessions, Google Sign-In |
| Chat | 1-to-1 chat, group chat, typing indicator, seen ticks, online/offline status |
| Media | Image, video, PDF, audio sharing via Cloudinary |
| Advanced | Voice notes, emoji picker, GIF picker, reactions, reply-to-message, edit message, delete for everyone |
| Search | Search users, search messages inside a chat |
| Notifications | Browser notifications + notification sound |
| Profile | Change display picture, bio, status |
| Other | Dark mode, fully responsive, installable PWA |

## 7. Resume tip

For your resume/portfolio, deploy the backend (Render/Railway free tier) and frontend (Vercel), then link the live demo + a short screen recording. Recruiters rarely clone repos to test them locally.
