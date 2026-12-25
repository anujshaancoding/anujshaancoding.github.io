# Anuj Kumar · Frontend Developer

Interactive Three.js city portfolio and technical writing.

## Run locally

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Run `npm run build` to create the static site in `out/`.

## Update the portfolio

- Edit the experience, skills, and contact details in `data/profile.ts`.
- Replace `public/resume.pdf` to update the downloadable CV.
- Add Markdown posts in `content/blog/`. Posts use `title`, `date`, `excerpt`, `tags`, and `author` in their frontmatter.
- Edit projects and destinations in `components/city/route.ts`, buildings in `model.ts`, and stop interactions in `StopDetails.tsx`.

## Deploy

The GitHub Actions workflow builds and deploys the site to [GitHub Pages](https://anujshaancoding.github.io/) on pushes to `main`. Set `NEXT_PUBLIC_SITE_URL` when deploying to another domain.

The navbar contact form uses the public Formspree ID in `data/profile.ts`. To use a different form, set `NEXT_PUBLIC_FORMSPREE_ID` as a GitHub Actions repository variable for GitHub Pages or in `.env.local` for local testing.
