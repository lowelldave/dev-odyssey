const PATHS = {
  zoomIn: 'M12 5v14M5 12h14',
  zoomOut: 'M5 12h14',
  world: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5',
  hero: 'M12 21c4.5-5 7-8.3 7-11.5a7 7 0 1 0-14 0C5 12.7 7.5 16 12 21zM12 7.2a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z',
  menu: 'M4 6.5h16M4 12h16M4 17.5h16',
  map: 'M9 4 3.5 6.5v13.5L9 17.5l6 2.5 5.5-2.5V4L15 6.5zM9 4v13.5M15 6.5V20',
} as const;

/** The map's line icons: white (or the text colour) with a dark edge, so they read on sea, grass and snow without a button behind them. */
export default function MapGlyph({ name, size = 18 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg className="map-glyph" width={size} height={size} viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path className="map-glyph-edge" d={PATHS[name]} />
      <path d={PATHS[name]} stroke="currentColor" strokeWidth="2.6" />
    </svg>
  );
}
