// The shop map's style (shop-map.js): OpenMapTiles vector tiles from OpenFreeMap, in black and
// white like the pages: black borders and place names, grey roads, pale water.
const NAME = ["coalesce", ["get", "name:de"], ["get", "name"]];
const LABEL_PAINT = { "text-color": "#000", "text-halo-color": "#fff", "text-halo-width": 2 };
const road = (id, classes, color, minzoom, widths) => ({
  id,
  type: "line",
  source: "openmaptiles",
  "source-layer": "transportation",
  minzoom,
  filter: ["all", ["in", ["get", "class"], ["literal", classes]], ["!=", ["get", "brunnel"], "tunnel"]],
  layout: { "line-cap": "round", "line-join": "round" },
  paint: { "line-color": color, "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], ...widths] },
});
const place = (id, classes, minzoom, font, sizes, extra = {}) => ({
  id,
  type: "symbol",
  source: "openmaptiles",
  "source-layer": "place",
  minzoom,
  filter: ["in", ["get", "class"], ["literal", classes]],
  layout: {
    "text-field": NAME,
    "text-font": [font],
    "text-size": ["interpolate", ["linear"], ["zoom"], ...sizes],
    "text-padding": 4,
    ...extra,
  },
  paint: LABEL_PAINT,
});

export const STYLE = {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    openmaptiles: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
  },
  layers: [
    { id: "background", type: "background", paint: { "background-color": "#fff" } },
    {
      id: "residential",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "landuse",
      filter: ["==", ["get", "class"], "residential"],
      paint: { "fill-color": "#f5f5f5" },
    },
    {
      id: "water",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "water",
      filter: ["!=", ["get", "brunnel"], "tunnel"],
      paint: { "fill-color": "#e4e4e4" },
    },
    {
      id: "waterway",
      type: "line",
      source: "openmaptiles",
      "source-layer": "waterway",
      minzoom: 8,
      filter: ["in", ["get", "class"], ["literal", ["river", "canal"]]],
      paint: { "line-color": "#e4e4e4", "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.5, 14, 3] },
    },
    {
      id: "building",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "building",
      minzoom: 14,
      paint: { "fill-color": "#ececec" },
    },
    road("road-minor", ["minor", "service"], "#e2e2e2", 13, [13, 0.5, 18, 10]),
    road("road-secondary", ["secondary", "tertiary"], "#cfcfcf", 10, [10, 0.5, 18, 12]),
    road("road-primary", ["primary", "trunk"], "#b4b4b4", 8, [8, 0.5, 18, 14]),
    road("road-motorway", ["motorway"], "#8c8c8c", 6, [6, 0.4, 18, 16]),
    {
      id: "railway",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 10,
      filter: ["==", ["get", "class"], "rail"],
      paint: { "line-color": "#b4b4b4", "line-width": 1, "line-dasharray": [2, 2] },
    },
    {
      id: "border-state",
      type: "line",
      source: "openmaptiles",
      "source-layer": "boundary",
      minzoom: 6,
      filter: ["all", ["==", ["get", "admin_level"], 4], ["!=", ["get", "maritime"], 1]],
      paint: { "line-color": "#999", "line-width": 0.75, "line-dasharray": [3, 2] },
    },
    {
      id: "border-country",
      type: "line",
      source: "openmaptiles",
      "source-layer": "boundary",
      filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]],
      paint: {
        "line-color": "#000",
        "line-width": ["interpolate", ["linear"], ["zoom"], 3, 1, 10, 2],
        "line-dasharray": [4, 2],
      },
    },
    {
      id: "water-name",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "water_name",
      layout: { "text-field": NAME, "text-font": ["Noto Sans Italic"], "text-size": 12 },
      paint: { "text-color": "#777" },
    },
    {
      id: "road-name",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "transportation_name",
      minzoom: 14,
      layout: {
        "text-field": NAME,
        "text-font": ["Noto Sans Regular"],
        "text-size": 11,
        "symbol-placement": "line",
      },
      paint: { "text-color": "#555", "text-halo-color": "#fff", "text-halo-width": 1.5 },
    },
    place("place-suburb", ["suburb", "quarter", "neighbourhood"], 12, "Noto Sans Regular", [12, 10, 16, 12], {
      "text-transform": "uppercase",
      "text-letter-spacing": 0.15,
    }),
    place("place-village", ["village", "hamlet"], 11, "Noto Sans Regular", [11, 11, 16, 13]),
    place("place-town", ["town"], 8, "Noto Sans Regular", [8, 11, 14, 15]),
    place("place-city", ["city"], 0, "Noto Sans Bold", [4, 10, 12, 18], {
      "text-transform": "uppercase",
      "text-letter-spacing": 0.08,
    }),
    {
      ...place("place-country", ["country"], 0, "Noto Sans Bold", [3, 11, 7, 15], {
        "text-transform": "uppercase",
        "text-letter-spacing": 0.3,
      }),
      maxzoom: 7,
    },
  ],
};
