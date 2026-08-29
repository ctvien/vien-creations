export default function CanvasControls({ canUndo, canRedo, undo, redo, clearCanvas }) {
  const handleClear = () => {
    if (window.confirm('Hele ontwerp wissen en opnieuw beginnen?')) {
      clearCanvas();
    }
  };

  return (
    <div className="section">
      <h2>Canvas</h2>
      <div className="btn-row" style={{ marginBottom: 8 }}>
        <button className="btn" onClick={undo} disabled={!canUndo}>
          ↶ Ongedaan maken
        </button>
        <button className="btn" onClick={redo} disabled={!canRedo}>
          ↷ Opnieuw
        </button>
      </div>
      <button className="btn btn-danger btn-block" onClick={handleClear}>
        Canvas wissen
      </button>
    </div>
  );
}
