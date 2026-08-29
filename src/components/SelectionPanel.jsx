function labelFor(type) {
  if (type === 'i-text') return 'Tekst';
  if (type === 'activeselection') return 'Meerdere elementen';
  return 'Afbeelding';
}

export default function SelectionPanel({ selectedObject, deleteSelected, bringForward, sendBackward }) {
  return (
    <div className="section">
      <h2>Geselecteerd element</h2>
      {!selectedObject ? (
        <p className="selection-empty">Klik op een element om het te selecteren.</p>
      ) : (
        <>
          <span className="badge">{labelFor(selectedObject.type)}</span>
          <div className="btn-row" style={{ marginBottom: 8 }}>
            <button className="btn" onClick={sendBackward}>
              ↓ Naar achteren
            </button>
            <button className="btn" onClick={bringForward}>
              ↑ Naar voren
            </button>
          </div>
          <button className="btn btn-danger btn-block" onClick={deleteSelected}>
            Element verwijderen
          </button>
        </>
      )}
    </div>
  );
}
