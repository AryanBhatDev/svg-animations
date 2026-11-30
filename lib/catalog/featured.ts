// Icons that show what a designed motion is: each one moves the way the thing
// it draws is used. Shown above the browser grid with a one-word caption taken
// from its catalog motion (lib/custom/custom-catalog.json). Every name must
// exist in the catalog (tested).
export const featuredIcons = [
  { name: "bell-ring", caption: "Rings" },
  { name: "heart", caption: "Beats" },
  { name: "settings", caption: "Turns" },
  { name: "download", caption: "Drops in" },
  { name: "search", caption: "Scans" },
  { name: "send", caption: "Darts off" },
  { name: "eye", caption: "Blinks" },
  { name: "hourglass", caption: "Flips" },
  { name: "wifi", caption: "Pulses" },
  { name: "flame", caption: "Flickers" },
  { name: "orbit", caption: "Circles" },
  { name: "lock", caption: "Locks" },
] as const satisfies readonly { name: string; caption: string }[];

export const featuredIconNames = featuredIcons.map((icon) => icon.name);
