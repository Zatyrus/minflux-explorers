# MINFLUX Explorers

Interactive tools to explore different stages of a MINFLUX measurement. Start with photon counts to see how a position is estimated, experiment with the excitation geometry to study localization precision, or follow a diffusing particle to see which tracks survive an acquisition sequence.

## Choose an explorer

<!-- explorers:start -->
| Explorer | What you can investigate | Live app | Repository |
| --- | --- | --- | --- |
| MINFLUX Multinomial Explorer | How do photon counts across exposures affect a fitted emitter position, its bias and its spread? | [Open app](https://zatyrus.github.io/minflux-multinomial-explorer/) | [`minflux-multinomial-explorer`](https://github.com/Zatyrus/minflux-multinomial-explorer) |
| MINFLUX TCP Geometry Explorer | Where does a target coordinate pattern give precise or direction-dependent localization, and how closely do simulated fits approach the bound? | [Open app](https://zatyrus.github.io/minflux-tcp-geometry-explorer/) | [`minflux-tcp-geometry-explorer`](https://github.com/Zatyrus/minflux-tcp-geometry-explorer) |
| MINFLUX Tracking Window Explorer | How do photon thresholds, diffusion and repeated tracking updates change which particles remain observable? | [Open app](https://zatyrus.github.io/minflux-tracking-window-explorer/) | [`minflux-tracking-window-explorer`](https://github.com/Zatyrus/minflux-tracking-window-explorer) |
<!-- explorers:end -->

**Open app** takes you to the running explorer. **Repository** takes you to its source, release downloads and issue tracker. A plain repository name is a suggested slug. A link appears when the maintainer records a published address.

![Example plots showing finite-photon position estimates, a spatial precision bound and retention probability as diffusion increases.](assets/explorer-figures.png)

The plots are drawn from exports of the three explorers at v0.1.1. The first shows 320 position estimates from trials with 70 detected photons each. The second maps the mean Cramér–Rao bound in nanometres for one pattern at 100 photons. The third compares the probability of passing the scout step with the probability of passing every required update. Each plot uses the settings of its own experiment.

## Use an explorer

- **In the browser**, follow the app link, then open the explorer from its landing page. Its offline user guide covers the controls. Its scientific walkthrough explains the model and equations.
- **Offline**, download and extract the individual explorer project, keep its folders together and open its `start.html` in a browser with JavaScript enabled.
- **When sharing a result**, record the explorer name, version or Git commit, input settings and random seed where relevant. Keep the exported figure or data with the record. Follow the citation guidance in that explorer’s repository.
- **For questions or issues**, use the individual repository for scientific behavior, numerical results and app controls. Use this hub for broken directory links or requests to list another explorer.

## Maintain the directory

Edit the table under **Choose an explorer** in this README. The same rows generate the public GitHub Pages directory. A new explorer needs one row with a title, a plain-text scientific question, an app link and a repository link. Use `Pending` when an address is unavailable. Each app can publish its next release independently.

The [illustrated setup guide](docs/SETUP.md) covers creating the repository, connecting existing explorers, enabling Pages and adding a fourth entry. The [repository names and descriptions](docs/REPOSITORY_OPTIONS.md) give three choices for each GitHub field.

## Preview and test locally

Use Node.js 24. Both commands use the Node standard library.

```sh
node --test tests/hub.test.mjs
node tools/hub.mjs build
```

Open `_site/index.html` directly in a browser. On GitHub, the included workflow tests and builds pull requests targeting `main`. A passing push to `main` also publishes the directory when Pages is enabled. The website uses ordinary HTML, CSS and relative asset paths, so it works under a repository-specific Pages URL.

## License and credits

The hub code and original material are provided under the [Apache License 2.0](LICENSE). The GitHub interface screenshots in the setup guide carry a separate attribution license. Scientific figure provenance and screenshot credits are listed in [Third-party notices and figure credits](THIRD_PARTY_NOTICES.md). Each linked explorer carries its own license.
