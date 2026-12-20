# chrispatd.github.io

Personal portfolio of Christian Hendry. Static site built with Astro 5 and Tailwind CSS 4, deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.

## Develop

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # output in dist/
```

## Edit content

All text (projects, experience, skills, metrics) lives in `src/data/profile.ts`.
Screenshots and photos live in `src/assets/` and are converted to AVIF/WebP at build time.
The downloadable CV is `public/cv/Christian-Hendry-CV.pdf` (public version, no phone number).

`scripts/prep-images.mjs` and `scripts/og.mjs` are one-off helpers that produced the processed screenshots, the portrait background, and `public/og.png`.
