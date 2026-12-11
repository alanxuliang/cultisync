// The demo replays a recording, so its weekly and seasonal cards are read at the recording time.
// Forecast and alert freshness keep using the real clock, so old forecasts are labelled stale.
export function demoClock(record) {
  const recorded=Date.parse(record?.recordedAt);
  return Number.isFinite(recorded)?recorded:Date.now();
}
// The bundled record has no stored centroid; point-based map layers use the centre of the boundary's box.
export function demoField(record) {
  const ring=record.boundary.coordinates[0],xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]);
  return {id:record.label,name:`${record.county} County evaluation block`,area_ha:record.area_ha,boundary:record.boundary,
    longitude:(Math.min(...xs)+Math.max(...xs))/2,latitude:(Math.min(...ys)+Math.max(...ys))/2};
}
