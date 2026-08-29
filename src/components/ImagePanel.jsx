import { useRef, useState } from 'react';

export default function ImagePanel({ addImage }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const handleChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      await addImage(file);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="section">
      <h2>Afbeelding</h2>
      <label className="file-drop">
        {busy ? 'Bezig met verwerken…' : 'Klik om een JPG of PNG te uploaden'}
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg"
          onChange={handleChange}
          disabled={busy}
        />
      </label>
      <p className="export-note">
        Afbeeldingen worden automatisch omgezet naar grijstinten, zoals ze er
        na gravure uit zullen zien. Je krijgt een waarschuwing als de
        resolutie te laag is voor het formaat op het product.
      </p>
    </div>
  );
}
