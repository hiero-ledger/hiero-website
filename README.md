# Hiero Website

[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/hiero-ledger/hiero-website/badge)](https://scorecard.dev/viewer/?uri=github.com/hiero-ledger/hiero-website)
[![CII Best Practices](https://www.bestpractices.dev/projects/10697/badge)](https://www.bestpractices.dev/projects/10697)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

Source code for [hiero.org](https://hiero.org) — the official website for the Hiero project.

## About

[Hiero](https://hiero.org) is an open-source, vendor-neutral distributed ledger technology project under [Linux Foundation Decentralized Trust](https://www.lfdecentralizedtrust.org/). It powers the [Hedera](https://hedera.com/) public ledger and provides a fair, fast, and secure platform for decentralized applications.

This repository contains the source code, content, and documentation for the Hiero project website.

## Getting Started

### Requirements

- Node.js `24` or newer
- pnpm `10` or newer; it switches itself to the version pinned in `package.json`
- Git

Platform-specific setup help:

- [Linux](docs/setup/linux_setup.md)
- [Windows](docs/setup/windows_setup.md)
- [macOS](docs/setup/Macbook_setup.md)

### Install and Run

```bash
pnpm install
pnpm dev
```

The site will be available at `http://localhost:3000`.

### GitHub token (optional locally, recommended in CI)

Three parts of the build read the GitHub API: the repository star counts, the
organisation stats, and the Issue Explorer at `/issues`, which searches the
`hiero-sdk-*` repositories. Unauthenticated, the search API allows ten requests
a minute per address and answers a burst with a secondary rate limit, so a
build from a shared address can come out with a partial issue board — the page
says so when that happens.

Export a token with no scopes (it only reads public data) to raise the limit:

```bash
export GITHUB_TOKEN="<your personal access token>"
```

Set the same variable in the deployment environment. Nothing fails without it;
the pages fall back to cached data or say that they are incomplete.

### Build and Checks

| Command | Description |
| --- | --- |
| `pnpm lint` | Lint the codebase |
| `pnpm typecheck` | Check types across the project |
| `pnpm test` | Run unit tests |
| `pnpm coverage` | Run unit tests and check the coverage thresholds |
| `pnpm test:e2e` | Run browser tests (needs `pnpm build` first) |
| `pnpm format` | Format source files |
| `pnpm format:check` | Check formatting without changing files |
| `pnpm build` | Build the production app |
| `pnpm start` | Serve the production build locally |
| `pnpm update-snap` | Update test snapshots after intentional UI changes |

## Project Structure

| Path | Purpose |
| --- | --- |
| `src/app` | Route files, layouts, metadata, and page entry points |
| `src/components` | Shared UI components (one folder per component with colocated tests) |
| `src/lib` | Markdown parsing and content-loading helpers |
| `src/data` | Generated or static JSON used by the app |
| `src/scripts` | Local scripts (e.g., `sync-repo-stats.mjs`) |
| `content/posts` | Blog post markdown files |
| `public` | Static images and assets |
| `docs` | Contributor and developer documentation |

For a detailed breakdown of routes, content model, and constraints, see the [Repository Overview](docs/01-repo-overview.md).

## Documentation

Detailed documentation lives in the [`docs/`](docs/) directory. Below is a guided index organized by audience.

### For New Contributors

| Guide | Description |
| --- | --- |
| [Testing and Quality Checks](docs/06-testing-and-quality-checks.md) | Pre-PR validation: format, lint, test, and build |
| [Discord Guide](docs/discord.md) | Joining the community chat |

### For Developers

| Guide | Description |
| --- | --- |
| [Repository Overview](docs/01-repo-overview.md) | Architecture, directories, and route model |
| [Content Folder Guide](docs/02-content-folder.md) | How content is organized and loaded |
| [Adding Pages](docs/03-adding-pages.md) | Creating new routes and markdown-backed pages |
| [Components Guide](docs/04-components.md) | Component layout, imports, and testing conventions |
| [Testing and Quality Checks](docs/06-testing-and-quality-checks.md) | Linting, testing, and CI expectations |

### For Content Authors

| Guide | Description |
| --- | --- |
| [Blog Writing Guide](docs/blogs.md) | Templates, front matter reference, and publishing workflow |

## Contributing

We welcome contributions of all kinds — code, documentation, and blog posts.

1. **Find an issue**: Browse [unassigned open issues](https://github.com/hiero-ledger/hiero-website/issues?q=is%3Aissue%20state%3Aopen%20no%3Aassignee) and comment `/assign` to claim one.
2. **Set up your environment**: Follow the [Getting Started](#getting-started) section above.
3. **Read the docs**: Start with the [Repository Overview](docs/01-repo-overview.md), then run the [Testing and Quality Checks](docs/06-testing-and-quality-checks.md) before opening a PR.
4. **Sign your commits**: All commits must be DCO and GPG signed.

New to the project? Start with a [Good First Issue](https://github.com/hiero-ledger/hiero-website/issues?q=is%3Aissue%20state%3Aopen%20label%3A%22good+first+issue%22%20no%3Aassignee).

## Community

- **Discord**: Join us on [Discord](https://discord.gg/hiero) — see the [Discord Guide](docs/discord.md) for details.
- **Community Calls**: Browse meeting schedules and recordings on the [LFX Calendar](https://zoom-lfx.platform.linuxfoundation.org/meetings/hiero?view=week).
- **Discussions**: Use [GitHub Discussions](https://github.com/hiero-ledger/hiero-website/discussions) for questions and ideas.

## Code of Conduct

Hiero uses the Linux Foundation Decentralised Trust [Code of Conduct](https://www.lfdecentralizedtrust.org/code-of-conduct).

## License

This project is licensed under the [MIT License](LICENSE).
