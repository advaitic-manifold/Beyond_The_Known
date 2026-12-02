# Deploy checklist

## Before the first push

- [ ] Repository created, public if you are on a free account
- [ ] **Settings → Pages → Source** set to **GitHub Actions**
- [ ] `.github/workflows/deploy.yml` and `public/.nojekyll` are included
- [ ] Branch is `main`
- [ ] Recommended: run `npm install`, `npm run check`, `npm test` and `npm run build` locally,
      then commit `package-lock.json`

## First deployment

- [ ] Both jobs in the **Actions** tab are green
- [ ] The home page loads with its styles; links to CV, Publications, Cosmic Sentinel and a
      project page work, including after a reload
- [ ] The 3D sky appears and the camera travels as you scroll
- [ ] Galaxies, planetary systems and other structures are framed sensibly beside the text,
      and text stays easy to read over them
- [ ] Observatory mode: orbit, zoom, change station, select an object, leave
- [ ] The 3D views for projects, architecture and latent space appear
- [ ] Ctrl/Cmd + K works
- [ ] **Display → 3D off** leaves a complete, readable site
- [ ] Browser console shows no errors
- [ ] Repeat on a phone, and in Safari and Firefox

## Before sharing the address

- [ ] You are happy for the email address and school results to be public
- [ ] Paper statuses are current, and co-authors are content with what the site says
- [ ] The two demonstration links and **Download PDF** work
- [ ] Email and links are correct
- [ ] Every claim and publication is accurate
- [ ] Lighthouse or a similar audit run on the live site

## Rolling back

Revert the commit and push (`git revert <commit>`). The workflow redeploys the earlier
content.

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| No workflow in the Actions tab | `.github` was not uploaded, or the branch is not `main` |
| "Read the Pages URL" or deploy fails with "not found" | Pages source is not set to GitHub Actions. Set it, then re-run the workflow |
| "Run tests" fails | A content cross reference is broken; the message names it. See [CONTENT.md](CONTENT.md) |
| "Install dependencies" fails after you added a lock file | `package.json` and `package-lock.json` disagree. Run `npm install` and commit both |
| "Build the static site" fails | Read the first error in the log; it names the file and line |
| Page has no styles | The base path is stale, for example after renaming the repository. Re-run the workflow |
| No 3D sky, page otherwise fine | Check **Display** is not set to 3D off, then check the browser console |
| Custom domain | Set it under **Settings → Pages**, then re-run the workflow |
