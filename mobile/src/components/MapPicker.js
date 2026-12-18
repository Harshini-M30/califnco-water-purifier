// Address picker on OpenStreetMap (Leaflet + CARTO tiles, no API key / credit card).
// Reverse geocoding and search use OSM Nominatim.
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { WebView } from 'react-native-webview';

const html = (lat, lng) => `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#map{margin:0;height:100%}
.pin{width:34px;height:34px;border-radius:50% 50% 50% 0;background:#0B6BCB;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.35)}</style>
</head><body><div id="map"></div><script>
  var map = L.map('map', { zoomControl: false }).setView([${lat}, ${lng}], 16);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    maxZoom: 19, subdomains: 'abcd',
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO'
  }).addTo(map);
  var icon = L.divIcon({ className: '', html: '<div class="pin"></div>', iconSize: [34, 34], iconAnchor: [17, 34] });
  var marker = L.marker([${lat}, ${lng}], { draggable: true, icon: icon }).addTo(map);
  function send(){ var p = marker.getLatLng(); window.ReactNativeWebView.postMessage(JSON.stringify({ lat: p.lat, lng: p.lng })); }
  marker.on('dragend', send);
  map.on('click', function (e) { marker.setLatLng(e.latlng); send(); });
  window.moveTo = function (la, ln) { marker.setLatLng([la, ln]); map.setView([la, ln], 17); send(); };
  send();
</script></body></html>`;

const MapPicker = forwardRef(function MapPicker({ initial, onChange, style }, ref) {
  const web = useRef(null);
  const start = useRef(initial || { lat: 13.0213, lng: 80.2231 }).current; // Saidapet, Chennai

  useImperativeHandle(ref, () => ({
    moveTo: (lat, lng) => web.current?.injectJavaScript(`window.moveTo(${lat}, ${lng}); true;`),
  }));

  return (
    <WebView
      ref={web}
      style={style}
      originWhitelist={['*']}
      source={{ html: html(start.lat, start.lng), baseUrl: 'https://califnco.app' }}
      onMessage={(e) => onChange(JSON.parse(e.nativeEvent.data))}
      javaScriptEnabled
      nestedScrollEnabled
    />
  );
});

export default MapPicker;

const UA = { 'User-Agent': 'CalifncoWaterPurifierApp/1.0', 'Accept-Language': 'en' };

export async function reverseGeocode(lat, lng) {
  const r = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1`,
    { headers: UA },
  );
  const j = await r.json();
  const a = j.address || {};
  return {
    display: j.display_name || '',
    city: a.city || a.town || a.village || a.county || '',
    state: a.state || '',
    pincode: a.postcode || '',
  };
}

export async function searchPlaces(q) {
  const r = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=in&q=${encodeURIComponent(q)}`,
    { headers: UA },
  );
  return (await r.json()).map((p) => ({ name: p.display_name, lat: Number(p.lat), lng: Number(p.lon) }));
}
