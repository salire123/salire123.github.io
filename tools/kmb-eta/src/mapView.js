(function (root) {
  'use strict';

  const ICON_LAUNCH = '<svg class="ibm-icon ibm-icon--14" viewBox="0 0 32 32" width="14" height="14" fill="currentColor" aria-hidden="true" focusable="false"><path d="M26,28H6a2.0027,2.0027,0,0,1-2-2V6A2.0027,2.0027,0,0,1,6,4H16V6H6V26H26V16h2V26A2.0027,2.0027,0,0,1,26,28Z"/><polygon points="20 2 20 4 26.586 4 18 12.586 19.414 14 28 5.414 28 12 30 12 30 2 20 2"/></svg>';

  const TILE_PRESETS = {
    'esri-dark': {
      layers: [
        {
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
          opts: {
            maxNativeZoom: 16,
            maxZoom: 19,
            attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
          },
        },
        {
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
          opts: {
            maxNativeZoom: 16,
            maxZoom: 19,
          },
        },
      ],
    },
    'esri-light': {
      layers: [
        {
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
          opts: {
            maxNativeZoom: 16,
            maxZoom: 19,
            attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
          },
        },
        {
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
          opts: {
            maxNativeZoom: 16,
            maxZoom: 19,
          },
        },
      ],
    },
    'esri-street': {
      layers: [
        {
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
          opts: {
            maxNativeZoom: 18,
            maxZoom: 19,
            attribution: 'Tiles &copy; Esri &mdash; Source: Esri, HERE, Garmin, OpenStreetMap contributors',
          },
        },
      ],
    },
    osm: {
      layers: [
        {
          url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          opts: {
            maxNativeZoom: 19,
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap contributors',
          },
        },
      ],
    },
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  class KmbMapViewer {
    constructor(opts) {
      this.container = opts.container;
      this.onSelectStop = opts.onSelectStop || (() => {});
      this.getUiTheme = opts.getUiTheme || (() => 'endfield-dark');
      this.tileMode = 'auto';

      this.map = null;
      this.tileGroup = null;
      this.routeLayer = null;
      this.markersLayer = null;
      this.userLayer = null;

      this.markersByKey = new Map();
      this.markerBounds = null;
      this.markerCount = 0;

      this._initMap();
    }

    _initMap() {
      if (typeof root.L === 'undefined' || !this.container) return;

      this.map = root.L.map(this.container, {
        center: [22.3193, 114.1694], // Hong Kong
        zoom: 12,
        zoomControl: true,
      });

      this.tileGroup = root.L.layerGroup().addTo(this.map);
      this.routeLayer = root.L.layerGroup().addTo(this.map);
      this.userLayer = root.L.layerGroup().addTo(this.map);
      this.markersLayer = root.L.layerGroup().addTo(this.map);

      this.applyTileLayer();
    }

    isReady() {
      return Boolean(this.map);
    }

    getMarkerCount() {
      return this.markerCount;
    }

    setTileMode(mode) {
      this.tileMode = mode || 'auto';
      this.applyTileLayer();
    }

    applyTileLayer() {
      if (!this.map || !this.tileGroup || typeof root.L === 'undefined') return;
      let resolved = this.tileMode;
      if (resolved === 'auto') {
        resolved = 'esri-dark';
      }
      const preset = TILE_PRESETS[resolved] || TILE_PRESETS['esri-dark'];
      this.tileGroup.clearLayers();
      for (const spec of preset.layers) {
        root.L.tileLayer(spec.url, spec.opts).addTo(this.tileGroup);
      }
    }

    invalidateSize() {
      if (!this.map) return;
      requestAnimationFrame(() => {
        if (this.map) this.map.invalidateSize({ animate: false });
      });
    }

    fitAll() {
      if (!this.map || !this.markerBounds || !this.markerBounds.isValid()) return;
      this.map.fitBounds(this.markerBounds, { padding: [32, 32], maxZoom: 16 });
    }

    render(params) {
      if (!this.map || typeof root.L === 'undefined') return;
      const {
        stops = [],
        selectedStopId = '',
        selectedSeq = null,
        drawPolyline = true,
        fitBounds = false,
        userCoords = null,
        userLabel = 'Your Location',
        gmapLabel = 'Google Maps',
      } = params || {};

      this.routeLayer.clearLayers();
      this.markersLayer.clearLayers();
      this.userLayer.clearLayers();
      this.markersByKey.clear();
      this.markerBounds = null;
      this.markerCount = 0;

      const latLngs = [];
      const bounds = root.L.latLngBounds([]);

      if (userCoords && typeof userCoords.lat === 'number' && typeof userCoords.lng === 'number') {
        const uLatLng = [userCoords.lat, userCoords.lng];
        root.L.circle(uLatLng, {
          radius: 800,
          color: '#33b1ff',
          weight: 1.5,
          dashArray: '5 5',
          fillColor: '#33b1ff',
          fillOpacity: 0.08,
        }).addTo(this.userLayer);

        const userIcon = root.L.divIcon({
          className: 'kmb-user-pin',
          html: '<span class="user-dot"></span>',
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });
        root.L.marker(uLatLng, { icon: userIcon })
          .bindPopup(`<strong>${escapeHtml(userLabel)}</strong>`)
          .addTo(this.userLayer);
        bounds.extend(uLatLng);
      }

      for (const s of stops) {
        const lat = parseFloat(s.lat);
        const lng = parseFloat(s.lng);
        if (Number.isNaN(lat) || Number.isNaN(lng)) continue;

        const pt = [lat, lng];
        latLngs.push(pt);
        bounds.extend(pt);
        this.markerCount++;

        const isSel = s.stopId === selectedStopId && (selectedSeq == null || s.seq == null || Number(s.seq) === Number(selectedSeq));
        const label = s.seq != null ? String(s.seq) : '•';
        const icon = root.L.divIcon({
          className: `kmb-stop-pin ${isSel ? 'is-selected' : ''}`,
          html: `<span>${escapeHtml(label)}</span>`,
          iconSize: isSel ? [28, 28] : [22, 22],
          iconAnchor: isSel ? [14, 14] : [11, 11],
        });

        const marker = root.L.marker(pt, {
          icon,
          zIndexOffset: isSel ? 900 : 100,
        });

        const gmapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
        const popupHtml = `
          <div class="map-popup-card">
            <div class="map-popup-title">${s.seq != null ? `#${escapeHtml(s.seq)} · ` : ''}${escapeHtml(s.name)}</div>
            ${s.altName ? `<div class="map-popup-sub">${escapeHtml(s.altName)}</div>` : ''}
            ${s.etaSummary ? `<div class="map-popup-eta">${escapeHtml(s.etaSummary)}</div>` : ''}
            <a class="map-popup-link" href="${gmapUrl}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(gmapLabel)}</span>${ICON_LAUNCH}</a>
          </div>
        `;
        marker.bindPopup(popupHtml);
        marker.on('click', () => {
          this.onSelectStop(s.stopId, s.seq);
        });

        marker.addTo(this.markersLayer);
        const mKey = s.seq != null ? `${s.stopId}|${s.seq}` : s.stopId;
        this.markersByKey.set(mKey, marker);
        if (!this.markersByKey.has(s.stopId)) {
          this.markersByKey.set(s.stopId, marker);
        }
      }

      if (drawPolyline && latLngs.length > 1) {
        root.L.polyline(latLngs, {
          color: '#fffa00',
          weight: 3.5,
          opacity: 0.85,
          lineJoin: 'round',
        }).addTo(this.routeLayer);
      }

      this.markerBounds = bounds;
      if (fitBounds && bounds.isValid()) {
        this.fitAll();
      }
    }

    focusStop(stopId, seq, openPopup) {
      if (!this.map) return;
      const mKey = seq != null ? `${stopId}|${seq}` : stopId;
      const marker = this.markersByKey.get(mKey) || this.markersByKey.get(stopId);
      if (!marker) return;
      const ll = marker.getLatLng();
      const targetZoom = Math.max(this.map.getZoom(), 15);
      this.map.setView(ll, targetZoom, { animate: true });
      if (openPopup) {
        marker.openPopup();
      }
    }
  }

  root.KmbMapViewer = KmbMapViewer;
}(typeof window !== 'undefined' ? window : globalThis));
