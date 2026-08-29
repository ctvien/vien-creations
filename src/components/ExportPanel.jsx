export default function ExportPanel({ hasContent, saveStatus, saveError, referenceCode, confirmDesign }) {
  const saving = saveStatus === 'saving';

  return (
    <div className="section">
      <h2>Ontwerp opslaan</h2>

      {saveStatus !== 'success' && (
        <>
          <button
            className="btn btn-primary btn-block"
            onClick={confirmDesign}
            disabled={!hasContent || saving}
          >
            {saving ? 'Bezig met opslaan…' : 'Ontwerp bevestigen'}
          </button>
          <p className="export-note">
            {hasContent
              ? 'Slaat een preview in hoge resolutie en een productiebestand voor de laser op, en geeft je een referentiecode voor bij het afrekenen.'
              : 'Voeg eerst tekst of een afbeelding toe voordat je opslaat.'}
          </p>
        </>
      )}

      {saveStatus === 'error' && (
        <div className="warning-banner" style={{ marginTop: 10 }}>
          ⚠ {saveError} Je ontwerp is niet verloren gegaan — het staat hier nog, probeer het opnieuw wanneer je klaar bent.
        </div>
      )}

      {saveStatus === 'success' && (
        <div className="reference-code reference-code-success">
          <div className="meta">Je ontwerp is opgeslagen</div>
          <div className="code">{referenceCode}</div>
          <p className="export-note">
            Je ziet deze code terug bij het afrekenen — maak een screenshot of
            schrijf hem op.
          </p>
          <button className="btn btn-block" style={{ marginTop: 10 }} onClick={confirmDesign}>
            Wijzigingen opslaan als nieuw ontwerp
          </button>
        </div>
      )}
    </div>
  );
}
