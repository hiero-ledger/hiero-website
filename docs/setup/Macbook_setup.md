# Macbook Setup

Step 1: Install Dependencies

Open your Terminal and run the following commands:

# Install Node.js and pnpm (if not already installed)

```
brew install node
npm install -g pnpm
```

The site needs Node.js `24` or newer. pnpm switches itself to the version
pinned in `package.json`.

Step 2: Clone the Repository

Clone your fork of the project to your local machine:

```
git clone https://github.com/hiero-ledger/hiero-website
cd hiero-website
```

Step 3: Install Node Packages

The project uses pnpm to manage dependencies.

```
pnpm install
```

Step 4: Local Development

To start the Next.js development server with hot module reloading:

```
pnpm dev
```
Access the site: Once the command is running, open your browser to http://localhost:3000/

`pnpm dev` serves the data committed in `src/data/`. `pnpm build` first runs
`pnpm sync:data`, which fetches repository statistics from the GitHub API.
Anonymous requests are rate-limited, and when the limit is hit the sync quietly
falls back to those committed files. To keep the numbers fresh during repeated
local builds, export a GitHub token first:

```
# Replace the placeholder below with your own personal access token.
export GITHUB_TOKEN="<your personal access token>"
```

Step 5: Building for Production

To generate the production-ready application build:

```
pnpm build
```
