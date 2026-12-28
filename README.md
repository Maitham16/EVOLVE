# EVOLVE

Release a population of tiny foragers on a 3D island, inspect the nine numbers that control each creature and watch what happens when safe and harmful fruit swap roles. Everything runs locally. No accounts, model downloads, servers, trackers or network requests.

## Open the lab

Download the [complete project](https://github.com/Maitham16/EVOLVE/archive/refs/heads/main.zip), extract it and open `index.html` in a browser with WebGL 2. Use a current version of Chrome or Safari. The [starter](https://github.com/Maitham16/EVOLVE/archive/refs/tags/starter.zip) supplies the visual interface and local rendering library for the companion coding film. Only the complete project contains the simulation.

- Start with **Play** or step through one move at a time with the right arrow. Drag to orbit, scroll to zoom, and tap a shell to inspect it. Use 1, 2 and 3 for Meadow, Island and Follow. The ring marks the selected slot. The outer circle shows sight range. A line marks the last target if it is still available.
- **New experiment** sets the population, seed, mutation probability, parent rule and food switch. The initial meadow has 160 creatures. The film experiment uses **512**, seed **73**, **10%** mutation per gene, survivor selection and a switch after generation **1,500**.
- **Jump to** finishes a chosen generation. To go back, EVOLVE runs the same seed from scratch. **3,000** jumps to the final census. The fast path skips intermediate drawings and still runs every move.
- **Compare** keeps the recorded history and reruns the same number of generations with the other parent rule. Bright green marks selection, violet marks the lottery, and the amber line marks the switch. The chart uses a short trailing average (one horizontal pixel of history). Hover for exact values. **Export CSV** saves all available raw rows, including the comparison. Reset, starting a new experiment or reloading discards the current history. There is no cloud save.

## What evolves

Each generation starts with a fixed number of births, randomized positions and nine inherited values in [−1, 1]. Stride, sight and reach shape the body. A small nonlinear controller uses bias, color sensitivity, hunger, turn, throttle and drift. It sees the nearest fruit within a circle, its color, relative direction and current energy. It never receives the safe color as an input. Shell pigment visualizes color response and hunger weight. A tail reflects stride, feelers reflect sight, and width reflects reach. Shells can pass through each other. Fruit can be taken only once per refill.

The 24 × 24 grid holds one possible fruit per cell. Each generation has 48 moves with a refill after move 24. A creature starts with nine energy. Moving costs 0.174 + 0.4 × pace² + 0.014 × sight + 0.06 × reach. A safe bite gives eight energy and a harmful one takes five. The starting slot rotates for fairness. At zero energy the creature stops. The controller does not train during a lifetime.

For each birth, sample two survivors with replacement and copy the higher-energy parent. Independently mutate each value with the chosen probability, adding a bounded random change. With the lottery rule the first draw from **all** births becomes the parent regardless of survival. Mutation remains enabled. Selection stops at extinction. Both runs share initial genes and the same sequence of birth positions and food layouts. A family is a single founding ancestor, counted at birth. One family can contain many genetically different descendants. The inspector follows a slot across births, not a persistent individual.

## Reproduce the experiment

With a recent Node.js release, run these from the extracted full source folder. No package installation is needed.

```sh
node --test tests.cjs
node check.js
node check.js 100
node check.js 3000
node check.js 3000 lottery
```

The no-argument test empties the initial grid and disables bite reach to isolate the starvation case even after the refill. For a full time series use the browser export or call `Life.run(Life.world(), 3000).rows` with `const Life = require('./life.js')` in Node.

| Generation | Survivors / 512 | Safe bites | Teal | Amber |
| --- | ---: | ---: | ---: | ---: |
| 1 | 209 | 57% | 509 | 386 |
| 1,500 | 301 | 86% | 473 | 76 |
| 1,501 | 45 | 14% | 448 | 70 |
| 3,000 | 306 | 81% | 123 | 531 |
| 3,000 lottery | 224 | 57% | 394 | 524 |

Safe bites are a share of all meals. Survival is a share of births. Steering is the population mean of the color weight times the turning weight. Mean traits cover all births. In the CSV, `gold` means amber, `safe` is +1 for teal and −1 for amber, and `accuracy` is the safe bite share (zero in a census with no bites). Slot and family numbers in the interface start at one.

These are results from one deterministic model, not a biological forecast. Different seeds, math libraries or rule changes can change individual trajectories. Try setting mutation to zero or leaving the food switch off.

## Source and credits

`life.js` contains the simulation, `habitat.js` the instanced 3D scene, `studio.js` the controls and measurements, and `check.js` the terminal experiment. The interface lives in `index.html` and `style.css`. EVOLVE is MIT licensed. The local browser bundle contains selected exports from [Three.js](https://threejs.org/) 0.187.0 under the [Three.js MIT license](assets/THREE-LICENSE.txt).
