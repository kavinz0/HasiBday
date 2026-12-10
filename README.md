# Hasini's 13th Birthday

Hasini's 13th birthday invitation: React + TypeScript + Vite + Three.js + GSAP, hosted on Vercel.

## Change the details

Everything editable lives in `src/config.ts`: names, dates, address, departure time (`endTime`, `null` until decided), whether guests can bring others, garden messages, sleepover notes, the secret message, and the photo list.

### Add photos

1. Put images in `public/photos/` (JPG or WebP, about 1600px on the long side).
2. List them in `memories` in `src/config.ts`:

```ts
memories: [
  { src: "/photos/first-birthday.jpg", caption: "First birthday", date: "December 2014", ladybug: true },
],
```

The memory wheel appears once there are two or more photos.

### Set the departure time

Set `endTime: "10:00"` (24-hour, Phoenix time). The invitation card and the calendar file update automatically.

## RSVPs

- `POST /api/rsvp` saves each reply as a private JSON file in the project's Vercel Blob store (private access). Nothing is public.
- `/admin` shows the replies after you enter the `ADMIN_KEY` set in the Vercel project's environment variables. You can remove spam or test replies there.
- Stored per reply: name, attending, number of people, optional message, time received. No email, phone or IP.

## Local development

```bash
npm install
npm run dev
```

`npm run dev` has no API, so the form saves replies in your browser (`localStorage`, key `ss-dev-rsvps`) and says "Development mode" on the confirmation. The production site never does this: if saving fails it shows an error and asks the guest to try again.

To run the real API locally, link the project and pull its environment:

```bash
npx vercel link
npx vercel env pull .env.local
npx vercel dev
```

## Privacy

The site is unlisted: `noindex` meta tag, `X-Robots-Tag` header, and `robots.txt` disallowing all crawlers. Anyone with the link can see it, so share the link only with invited families.

## Graphics

The sunflower, ladybug, garden and cake are built procedurally in `src/three/` (no model files). Quality is picked automatically (high, medium, low) from the device; force one with `?quality=low`. Reduced-motion settings are respected.
