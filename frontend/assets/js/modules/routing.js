const RoutingModule = {
  async optimize(k = 3, name) {
    return Api.optimizeRoute(k, name);
  },

  async getSessions() {
    return Api.getRoutingSessions();
  },

  renderRouteMap(containerId, clusters) {
    if (typeof L === 'undefined') return;
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';
    const map = L.map(containerId).setView([-6.9, 107.6], 8);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OSM &copy; CARTO', maxZoom: 19
    }).addTo(map);
    const allMarkers = [];
    (clusters || []).forEach(cluster => {
      const color = cluster.color || '#00C896';
      const points = cluster.points || [];
      const latlngs = [];
      points.forEach((p, i) => {
        const marker = L.circleMarker([p.latitude, p.longitude], {
          radius: 8, fillColor: color, color: '#fff', weight: 2, fillOpacity: 0.8
        }).addTo(map);
        marker.bindPopup(`<b>#${i + 1}</b><br>${p.commodity || '-'}<br>${p.farm_name || '-'}<br>${p.estimated_volume_ton || '-'} ton`);
        allMarkers.push(marker);
        latlngs.push([p.latitude, p.longitude]);
      });
      if (latlngs.length > 1) {
        L.polyline(latlngs, { color, weight: 3, opacity: 0.7, dashArray: '8,6' }).addTo(map);
      }
    });
    if (allMarkers.length) {
      const group = L.featureGroup(allMarkers);
      map.fitBounds(group.getBounds().pad(0.1));
    }
  }
};
