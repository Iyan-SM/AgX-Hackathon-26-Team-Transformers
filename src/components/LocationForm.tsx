import { useEffect, useState } from "react";

type Props = {
  initial: { lat: number; lon: number };
  // The location currently loaded elsewhere (e.g. picked on the map); the fields follow it.
  selected?: { lat: number; lon: number } | null;
  loading: boolean;
  onSubmit: (lat: number, lon: number) => void;
  onError: (message: string) => void;
};

const fmt = (n: number) => String(Number(n.toFixed(4)));

export function LocationForm({ initial, selected, loading, onSubmit, onError }: Props) {
  const [lat, setLat] = useState(fmt(selected?.lat ?? initial.lat));
  const [lon, setLon] = useState(fmt(selected?.lon ?? initial.lon));

  useEffect(() => {
    if (!selected) return;
    setLat(fmt(selected.lat));
    setLon(fmt(selected.lon));
  }, [selected?.lat, selected?.lon]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsedLat = Number(lat);
    const parsedLon = Number(lon);
    if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLon) || parsedLat < -90 || parsedLat > 90 || parsedLon < -180 || parsedLon > 180) {
      onError("Enter a latitude from -90 to 90 and longitude from -180 to 180.");
      return;
    }
    onSubmit(parsedLat, parsedLon);
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      onError("This browser cannot share its location. Enter coordinates instead.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextLat = position.coords.latitude;
        const nextLon = position.coords.longitude;
        setLat(nextLat.toFixed(4));
        setLon(nextLon.toFixed(4));
        onSubmit(nextLat, nextLon);
      },
      () => onError("Location permission was not available. Enter coordinates instead."),
    );
  }

  return (
    <div className="location-controls">
      <div className="location-actions">
        <button className="primary-action" type="button" onClick={useMyLocation} disabled={loading}>Use my current location</button>
        <button className="secondary-action" type="button" onClick={() => onSubmit(initial.lat, initial.lon)} disabled={loading}>Use Phoenix demo location</button>
      </div>
      <details>
        <summary>Enter coordinates instead</summary>
        <form className="location-form" onSubmit={submit}>
          <label>Latitude <input value={lat} onChange={(event) => setLat(event.target.value)} inputMode="decimal" /></label>
          <label>Longitude <input value={lon} onChange={(event) => setLon(event.target.value)} inputMode="decimal" /></label>
          <button className="secondary-action" type="submit" disabled={loading}>{loading ? "Loading…" : "Load forecast"}</button>
        </form>
      </details>
    </div>
  );
}
