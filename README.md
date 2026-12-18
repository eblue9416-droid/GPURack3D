# [GPURack3D](https://gpurack3d.com/)

**[Visit gpurack3d.com →](https://gpurack3d.com/)**

Walk through a simulated 1,152-GPU data center in your browser. Inspect compute trays, trace fiber connections and see how power and cooling shape an 18-rack cluster.

[![The cold aisle between two rows of Rubin NVL8 compute racks](products/nvidia/dgx-rubin-nvl8/images/aisle.jpg)](https://gpurack3d.com/)

## Take the tour

Start on the [homepage](https://gpurack3d.com/) and choose **Guided tour**. The first stop takes you between two rows of nine racks. At rack R05, inspect an eight-GPU tray. Each rack holds eight trays, bringing the total to 64 GPUs per rack.

| [Inspect the compute tray](https://gpurack3d.com/rubin?tour=tray) | [Visit the monitoring wall](https://gpurack3d.com/rubin?tour=wall) |
| --- | --- |
| [![Compute trays and front-panel fiber connections](products/nvidia/dgx-rubin-nvl8/images/tray.jpg)](https://gpurack3d.com/rubin?tour=tray) | [![Simulated telemetry on the monitoring wall](products/nvidia/dgx-rubin-nvl8/images/wall.jpg)](https://gpurack3d.com/rubin?tour=wall) |
| Follow the cables from the front panel. | Compare simulated power, temperature and GPU utilization. |

The [lab catalog](https://gpurack3d.com/#labs) marks interactive rooms as **Available**. Explore Rubin NVL8 and DGX Spark now. The other ten entries preview planned labs.

## [Visit the DGX Spark office](https://gpurack3d.com/spark)

[![Eight Spark systems and a management workstation in the 3D office](products/nvidia/dgx-spark/images/spark.jpg)](https://gpurack3d.com/spark)

Press **Enter** to walk around. Aim at a device and press **E** to inspect it, or sit down at the Ubuntu workstation to read the setup guides. Press **V** to configure 1–8 nodes, trace the cables and estimate inference memory. The models, cable routes and cluster status are educational simulations.

## Explore freely

Open the [3D room](https://gpurack3d.com/rubin) and press **Enter** to start.

| Control | Action |
| --- | --- |
| W A S D | Walk |
| Mouse | Look around |
| V | Toggle drag mode |
| E | Pull out a tray or use the monitoring console |
| F | Toggle the rack identification light |
| R | Simulate or clear a rack fault |
| Esc | Pause |

## Engineering tools

- [Compare hardware](https://gpurack3d.com/specs) across Rubin NVL8, GB200 NVL72 and HGX H200 configurations.
- [Estimate power and cost](https://gpurack3d.com/calculator) for different cluster sizes and electricity rates.
- [Estimate GPU memory](https://gpurack3d.com/vram) for a model, precision and context length.

## Run locally

From the repository root, run the following command with Node.js 20 or later.

```sh
node scripts/preview.cjs
```

Open the URL printed in the terminal. The 3D room requires WebGL 2 and an internet connection to load Three.js from jsDelivr. Press Ctrl+C to stop the server.

GPURack3D is an independent educational project and is not affiliated with NVIDIA. Telemetry is simulated and calculator results are estimates.

[Homepage](https://gpurack3d.com/) · [Changelog](https://gpurack3d.com/changelog)

## Contributor checks

Install [Gitleaks](https://github.com/gitleaks/gitleaks) 8.30.1 or later. Enable the repository hooks once per clone after reviewing them. If you already use custom hooks, integrate the checks with your existing setup.

```sh
git config --local core.hooksPath .githooks
./scripts/deploy.sh check
```

The hooks scan staged changes before a commit and outgoing commit history before a push. Local previews and package checks need no Cloudflare account. Publishing requires an explicit `CLOUDFLARE_PAGES_PROJECT` environment variable. Keep deployment settings and credentials outside this repository.

## Project layout

| Directory | Contents |
| --- | --- |
| `products/<vendor>/<model>/` | One product.json per model. Interactive labs also own their page, scene code, images and textures. |
| `src/pages/` | Homepage, comparison, changelog and informational pages |
| `src/tools/` | Power and VRAM calculators |
| `assets/images/` | Shared social preview image |
| `locales/` | Homepage translations |
| `public/` | Sitemap and crawler files |
| `scripts/` | Build, preview, revision and deployment commands |
| `releases/` | Revision checksums |
| `dist/` | Generated output, excluded from Git |

To list a planned product, copy a planned model directory, edit its metadata and add the corresponding translations. Run `node scripts/build.cjs` to regenerate the site. Keep the public route and asset filenames stable when moving source files.
