export default function CoasterStage({
  canvasElRef,
  zoom,
  zoomIn,
  zoomOut,
  zoomReset,
  outOfBoundsWarning,
  lowResWarning,
}) {
  return (
    <div className="canvas-area">
      <div className="warnings">
        {outOfBoundsWarning && (
          <div className="warning-banner">
            ⚠ Een of meer elementen steken buiten de gestippelde
            gravure-veilige zone uit.
          </div>
        )}
        {lowResWarning && (
          <div className="warning-banner">
            ⚠ Een geüploade afbeelding heeft minder dan ~150 DPI op het
            huidige formaat — ze kan er vaag uitzien na gravure. Gebruik een
            afbeelding met hogere resolutie of maak hem kleiner.
          </div>
        )}
      </div>
      <div className="canvas-scroll">
        <div className="canvas-frame">
          <canvas ref={canvasElRef} />
        </div>
      </div>
      <div className="zoom-controls">
        <button className="btn" onClick={zoomOut}>
          −
        </button>
        <span className="zoom-level">{Math.round(zoom * 100)}%</span>
        <button className="btn" onClick={zoomIn}>
          +
        </button>
        <button className="btn" onClick={zoomReset}>
          Reset
        </button>
      </div>
    </div>
  );
}
