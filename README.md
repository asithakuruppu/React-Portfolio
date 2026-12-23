# kuruppu.xyz

Personal site of Shamil Asitha Kuruppu. Plain HTML, CSS and JavaScript; no build step.

- `public/` is the site. AWS Amplify serves it as is when `master` is pushed (`amplify.yml`).
- `public/map-data.js` is generated from a public [Sri Lanka Facts](https://github.com/asithakuruppu/srilankafacts) release by `tools/build_map.py`; the command is at the top of that file.
- Preview: `python3 -m http.server 4173 --directory public`

Built on [The Monospace Web](https://github.com/owickstrom/the-monospace-web) by Oskar Wickström (MIT, `public/vendor/`). JetBrains Mono is under the SIL Open Font License (`public/fonts/OFL.txt`).
Census figures: Department of Census and Statistics, Sri Lanka, Census of Population and Housing 2024 (provisional), non-commercial use only.
