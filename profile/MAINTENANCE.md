# Updating the profile

Edit [config.json](config.json) for the name, biography, tools, projects and contact links. The layout uses up to eight letters for the pixel name, two rows of eight tools, four projects and four links. The short hashes in the biography come from the text of each entry.

The **Profile cards** workflow runs after relevant pushes to `main`, every day at 04:17 UTC, or manually from Actions. It uses GitHub's built-in token and commits changed cards and README text only.

## Local preview

Use Node.js 22 or newer. From the repository root, run the following commands.

```sh
npm ci
node profile/fetch.mjs --gh
npm run build
npm test
npm run preview
```

The optional `--gh` flag uses an existing GitHub CLI login. Alternatively run `npm run fetch` with `GITHUB_TOKEN` set in the environment. Without either, the renderer uses the last local snapshot or marks the three numeric cards as sample data. Open `preview.html` directly or visit the local address printed by the server.

## Portrait

The 40 × 40 grid in [portrait.json](portrait.json) is sufficient to rebuild the header. To change it, save a tightly cropped square photo on a plain light background as `profile/avatar.jpg`, run the build and check both themes. Commit the new grid and generated cards. The source photo stays local.

## Reading the numbers

- The first three towers show yearly GitHub contributions. Stars count original public repositories. The repository count includes public forks. Tower heights use a logarithmic scale.
- The language grid uses file sizes from GitHub, excluding forks and this profile. The largest five languages get their own colors. Rounding distributes exactly 100 squares.
- The calendar uses the signed-out GitHub graph when its dates and totals are complete, otherwise the GraphQL calendar. It can include anonymous activity already visible on the profile. A blank current day preserves the streak through yesterday.

The cards contain a subset of [JetBrains Mono](JetBrains-Mono-LICENSE.txt) and logos from [Simple Icons](https://simpleicons.org/). They need no external fonts, scripts or image services.
