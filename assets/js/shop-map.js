// Puts the shop list (layouts/shortcodes/shop-map.html) on a map: every shop is
// marked with the site's favicon, shops that crowd together merge into one marker
// with a count. Picking a shop in the list flies the map to it; picking a marker
// highlights the shop in the list. The map's box is there from the first paint;
// without WebGL it is hidden again and the list is all there is.
import { STYLE } from "./shop-map-style.js";

(function () {
  const container = document.querySelector(".shop-map");
  const items = Array.from(document.querySelectorAll(".shop[data-lat]"));
  if (!container) return;
  // nothing to put on the map: give its room back to the list
  if (!items.length || !window.maplibregl) {
    container.hidden = true;
    return;
  }

  const ICON = container.dataset.icon;
  const MARKER_HEIGHT = 40; // px, keep in step with .shop-marker in shop-map.css
  const SHOP_ZOOM = 15;

  const shops = items.map((item, id) => ({
    id,
    item,
    lngLat: [Number(item.dataset.lon), Number(item.dataset.lat)],
    city: item.closest(".shop-city").querySelector("h2").textContent,
    name: item.querySelector(".shop-name").textContent,
    street: item.querySelector(".shop-street").textContent,
    locality: item.querySelector(".shop-locality").textContent,
    url: item.querySelector(".shop-url")?.href,
  }));

  const bounds = new maplibregl.LngLatBounds();
  for (const shop of shops) bounds.extend(shop.lngLat);

  let map;
  try {
    map = new maplibregl.Map({
      container,
      style: STYLE,
      bounds,
      fitBoundsOptions: { padding: { top: MARKER_HEIGHT + 24, right: 24, bottom: 24, left: 24 } },
      maxZoom: 18,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      // the page scrolls past the map, so plain scrolling must not zoom it
      cooperativeGestures: true,
      attributionControl: { compact: true },
      locale: {
        "AttributionControl.ToggleAttribution": "Quellenangaben ein-/ausblenden",
        "CooperativeGesturesHandler.WindowsHelpText": "Zum Zoomen Strg + Mausrad benutzen",
        "CooperativeGesturesHandler.MacHelpText": "Zum Zoomen ⌘ + Mausrad benutzen",
        "CooperativeGesturesHandler.MobileHelpText": "Die Karte mit zwei Fingern bewegen",
        "NavigationControl.ZoomIn": "Hineinzoomen",
        "NavigationControl.ZoomOut": "Herauszoomen",
        "Popup.Close": "Schließen",
      },
    });
  } catch (error) {
    // no WebGL: leave the list on its own
    container.hidden = true;
    return;
  }
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

  // --- markers -------------------------------------------------------------

  const markerElement = (label, count) => {
    const element = document.createElement("button");
    element.type = "button";
    element.className = count ? "shop-marker is-cluster" : "shop-marker";
    element.setAttribute("aria-label", label);
    const icon = document.createElement("img");
    icon.src = ICON;
    icon.alt = "";
    icon.width = icon.height = MARKER_HEIGHT;
    element.append(icon);
    if (count) {
      const badge = document.createElement("span");
      badge.className = "shop-marker-count";
      badge.textContent = count;
      element.append(badge);
    }
    return element;
  };

  for (const shop of shops) {
    const element = markerElement(shop.name);
    element.addEventListener("click", () => select(shop, { fromMap: true }));
    shop.marker = new maplibregl.Marker({ element, anchor: "bottom" }).setLngLat(shop.lngLat);
  }

  const clusterMarkers = new Map();
  const clusterMarker = (id, count, lngLat) => {
    if (!clusterMarkers.has(id)) {
      const element = markerElement(`${count} Läden – heranzoomen`, count);
      element.addEventListener("click", async () => {
        const zoom = await map.getSource("shops").getClusterExpansionZoom(id);
        map.easeTo({ center: lngLat, zoom });
      });
      const marker = new maplibregl.Marker({ element, anchor: "bottom" }).setLngLat(lngLat);
      marker.shopIds = new Set();
      map
        .getSource("shops")
        .getClusterLeaves(id, Infinity)
        .then((leaves) => leaves.forEach((leaf) => marker.shopIds.add(leaf.properties.id)));
      clusterMarkers.set(id, marker);
    }
    return clusterMarkers.get(id);
  };

  // The clustering runs in the "shops" source; markers mirror whatever it shows.
  let shown = new Set();
  const syncMarkers = () => {
    const next = new Set();
    for (const feature of map.querySourceFeatures("shops")) {
      const { cluster, cluster_id, point_count, id } = feature.properties;
      next.add(cluster ? clusterMarker(cluster_id, point_count, feature.geometry.coordinates) : shops[id].marker);
    }
    for (const marker of shown) if (!next.has(marker)) marker.remove();
    for (const marker of next) if (!shown.has(marker)) marker.addTo(map);
    shown = next;
  };

  // the marker standing for a shop right now: its own, or the cluster it is merged into
  const markerFor = (shop) =>
    shown.has(shop.marker) ? shop.marker : [...shown].find((marker) => marker.shopIds?.has(shop.id));

  map.on("load", () => {
    map.addSource("shops", {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: shops.map((shop) => ({
          type: "Feature",
          properties: { id: shop.id },
          geometry: { type: "Point", coordinates: shop.lngLat },
        })),
      },
      cluster: true,
      clusterRadius: 36,
      clusterMaxZoom: SHOP_ZOOM - 1,
    });
    // invisible, only there so the source gets clustered for the markers
    map.addLayer({ id: "shops", type: "circle", source: "shops", paint: { "circle-radius": 0, "circle-opacity": 0 } });
    map.on("render", () => {
      if (map.isSourceLoaded("shops")) syncMarkers();
    });
  });

  // --- selection -------------------------------------------------------------

  let selected = null;
  let popup = null;

  // An element with the given properties and children (nodes or text).
  const element = (tag, properties, ...children) => {
    const node = Object.assign(document.createElement(tag), properties);
    node.append(...children);
    return node;
  };

  const popupContent = (shop) => {
    const [lon, lat] = shop.lngLat;
    const route = `https://www.openstreetmap.org/directions?to=${lat}%2C${lon}`;
    const links = element("p", { className: "shop-popup-links" });
    if (shop.url) links.append(element("a", { href: shop.url }, "Website"));
    links.append(element("a", { href: route }, "Route"));
    return element(
      "div",
      { className: "shop-popup" },
      element("p", { className: "shop-popup-city" }, shop.city),
      element("p", { className: "shop-popup-name" }, shop.name),
      element("p", { className: "shop-popup-address" }, shop.street, element("br"), shop.locality),
      links,
    );
  };

  const deselect = () => {
    if (!selected) return;
    selected.item.classList.remove("is-active");
    selected.item.querySelector(".shop-name").removeAttribute("aria-current");
    selected.marker.getElement().classList.remove("is-active");
    selected = null;
  };

  const isSticky = () => getComputedStyle(container).position === "sticky";

  const select = (shop, { fromMap = false } = {}) => {
    popup?.remove(); // its close event deselects the previous shop
    selected = shop;
    shop.item.classList.add("is-active");
    shop.item.querySelector(".shop-name").setAttribute("aria-current", "true");
    shop.marker.getElement().classList.add("is-active");

    popup = new maplibregl.Popup({
      offset: {
        top: [0, 4],
        "top-left": [0, 4],
        "top-right": [0, 4],
        bottom: [0, -MARKER_HEIGHT - 4],
        "bottom-left": [0, -MARKER_HEIGHT - 4],
        "bottom-right": [0, -MARKER_HEIGHT - 4],
        left: [MARKER_HEIGHT / 2, -MARKER_HEIGHT / 2],
        right: [-MARKER_HEIGHT / 2, -MARKER_HEIGHT / 2],
      },
      maxWidth: "18rem",
      focusAfterOpen: false,
      // the map also sees clicks on markers; closing is left to the handler below
      closeOnClick: false,
    })
      .setLngLat(shop.lngLat)
      .setDOMContent(popupContent(shop))
      .addTo(map);
    popup.on("close", () => {
      if (selected === shop) deselect();
    });

    if (fromMap) {
      // beside the map the list can follow; stacked below it, it would scroll the map away
      if (isSticky()) shop.item.scrollIntoView({ block: "nearest", behavior: "smooth" });
      return;
    }
    map.flyTo({ center: shop.lngLat, zoom: Math.max(map.getZoom(), SHOP_ZOOM) });
    const { top, bottom } = container.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) container.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  map.on("click", (event) => {
    if (!event.originalEvent.target.closest(".shop-marker")) popup?.remove();
  });

  let hovered = null;
  const unhover = () => {
    hovered?.classList.remove("is-hovered");
    hovered = null;
  };

  for (const shop of shops) {
    const name = shop.item.querySelector(".shop-name");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "shop-name";
    button.textContent = shop.name;
    button.addEventListener("click", () => select(shop));
    button.addEventListener("mouseenter", () => {
      unhover();
      hovered = markerFor(shop)?.getElement() ?? null;
      hovered?.classList.add("is-hovered");
    });
    button.addEventListener("mouseleave", unhover);
    name.replaceWith(button);
  }
})();
