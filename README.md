# Living Fishtank

[Open the aquarium](https://constantfold.github.io/advent-of-slop-01-living-fishtank/) · [Advent of AI Slop, Day 1](https://advent-of-slop.quesma.com/day/1/)

Draw a fish with a mouse, pen, or finger, then release it and take it with you between Afterglow Reef, Kelp Canyon, Lantern Wreck, and Midnight Trench. Use **Sonar** to scan all 12 contacts and fill in the **Dive log**. Discoveries stay in this browser when you reload.

Each site has its own landscape, optional soundscape, and signature animal: a sea turtle, a ray, an octopus, or an anglerfish. Tap the water to start a current, choose **Night dive** for different lighting, or close the drawing dock for a clearer view. The tank starts paused if your system prefers reduced motion, and sound is off until you enable it.

The aquarium runs entirely in the browser. Drawings and fish are not saved when you reload.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
```

The included GitHub Actions workflow publishes `main` to GitHub Pages.
