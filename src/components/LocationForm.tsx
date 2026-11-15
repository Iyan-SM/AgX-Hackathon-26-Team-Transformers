import { useState } from "react";

type Props = {
  initial: { lat: number; lon: number };
  loading: boolean;
  onSubmit: (lat: number, lon: number) => void;
  onError: (message: string) => void;
};

export function LocationForm({ initial, loading, onSubmit, onError }: Props) {
  const [lat, setLat] = useState(String(initial.lat));
  const [lon, setLon] = useState(String(initial.lon));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const la = Number(lat);
    const lo = Number(lon);
    if (!Number.isFinite(la) || !Number.isFinite(lo)) {
      onError("Enter latitude and longitude as numbers.");
      return;
    }
    onSubmit(la, lo);
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      onError("This browser cannot share its location. Enter it by hand.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(4));
        setLon(pos.coords.longitude.toFixed(4));
        onSubmit(pos.coords.latitude, pos.coords.longitude);
      },
      () => onError("Location permission denied. Enter it by hand."),
    );
  }

  return (
    <form className="location-form" onSubmit={submit}>
      <label>Lat <input value={lat} onChange={(e) => setLat(e.target.value)} inputMode="decimal" /></label>
      <label>Lon <input value={lon} onChange={(e) => setLon(e.target.value)} inputMode="decimal" /></label>
      <button type="submit" disabled={loading}>{loading ? "Loading…" : "Update"}</button>
      <button type="button" onClick={useMyLocation} disabled={loading}>Use my location</button>
    </form>
  );
}
