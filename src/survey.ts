export type SiteId = 'reef' | 'kelp' | 'wreck' | 'trench';

export type Sighting = {
  id: string;
  name: string;
  note: string;
  kind: 'animal' | 'artifact';
  color: string;
  x: number;
  y: number;
};

export type Site = {
  id: SiteId;
  name: string;
  tag: string;
  depth: number;
  accent: string;
  description: string;
  sightings: readonly Sighting[];
};

export const sites: readonly Site[] = [
  {
    id: 'reef', name: 'Afterglow Reef', tag: 'Coral terrace', depth: 12, accent: '#ffac84',
    description: 'The last band of sunlight slides off a table coral, leaving a school of chromis tucked beneath its rim.',
    sightings: [
      { id: 'chromis', name: 'The Blue-Green School', kind: 'animal', color: '#b5ffef', x: 0.42, y: 0.46,
        note: 'One by one the chromis tip into the current to pick drifting plankton, flashing green as they turn.' },
      { id: 'clam', name: 'A Slit of Cobalt', kind: 'animal', color: '#ffdf90', x: 0.56, y: 0.67,
        note: 'A giant clam spreads its blue mantle over the fluted shell lip, giving the algae in its tissues a little more sun.' },
      { id: 'spiral-worm', name: 'Twin Tangerine Spires', kind: 'animal', color: '#fff2d6', x: 0.65, y: 0.57,
        note: 'Two feathery spirals rise from a single worm tube in the coral and sift food from the passing water.' },
    ],
  },
  {
    id: 'kelp', name: 'Kelp Canyon', tag: 'Canopy channel', depth: 21, accent: '#b2e88c',
    description: 'Gas bladders lift the kelp blades into a roof that parts with each swell and lets a stripe of daylight cross the rock.',
    sightings: [
      { id: 'kelpfish', name: 'The Blade That Blinked', kind: 'animal', color: '#ffed99', x: 0.42, y: 0.47,
        note: 'A long amber kelpfish sways nose-down among the blades until a flick of its fin gives it away.' },
      { id: 'urchin', name: 'Violet Drift Catcher', kind: 'animal', color: '#f5bcff', x: 0.56, y: 0.67,
        note: 'A purple urchin passes a scrap of drifting kelp along its tube feet toward the mouth on its underside.' },
      { id: 'top-snail', name: 'The Silver Switchback', kind: 'animal', color: '#aef9ff', x: 0.64, y: 0.57,
        note: 'A kelp top snail has grazed a winding trail through the film of diatoms on a broad blade.' },
    ],
  },
  {
    id: 'wreck', name: 'Lantern Wreck', tag: 'Packet steamer', depth: 58, accent: '#ffc780',
    description: 'Sand fills the steamer to its lowest row of portholes, but the port lantern still sits in its bracket.',
    sightings: [
      { id: 'port-lamp', name: 'The Portside Ruby', kind: 'artifact', color: '#ffaeac', x: 0.43, y: 0.46,
        note: 'A clean chip in the lantern’s ribbed lens shows the red glass that once marked the steamer’s port side.' },
      { id: 'telegraph', name: 'Dead Slow Ahead', kind: 'artifact', color: '#fff2ab', x: 0.55, y: 0.58,
        note: 'On the engine telegraph, a patch of white enamel still carries the order DEAD SLOW in black capitals.' },
      { id: 'fairlead', name: 'The Rope’s Signature', kind: 'artifact', color: '#a8fff0', x: 0.65, y: 0.67,
        note: 'A mooring line wore this smooth groove into the iron fairlead long before the first barnacle settled in it.' },
    ],
  },
  {
    id: 'trench', name: 'Midnight Trench', tag: 'Upper trench wall', depth: 680, accent: '#abacf9',
    description: 'Fine marine snow falls past the wall until a sideways current draws it under a ledge.',
    sightings: [
      { id: 'lanternfish', name: 'A Double Row of Stars', kind: 'animal', color: '#9afaff', x: 0.42, y: 0.46,
        note: 'A lanternfish rolls just far enough to show the paired rows of light organs along its belly.' },
      { id: 'sea-pen', name: 'The Silt Quill', kind: 'animal', color: '#ffc1e6', x: 0.56, y: 0.67,
        note: 'A sea pen stands anchored in a pocket of mud, its fringe of tiny polyps open to the current.' },
      { id: 'crinoid', name: 'Ten Arms to the Tide', kind: 'animal', color: '#ffdf94', x: 0.64, y: 0.58,
        note: 'A feather star grips the ledge with curled cirri and fans its arms across the stream of sinking particles.' },
    ],
  },
];
