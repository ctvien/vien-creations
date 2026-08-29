import { useRef, useState } from 'react';
import { useCoasterCanvas } from './hooks/useCoasterCanvas';
import { useProductConfig } from './hooks/useProductConfig';
import { notifyParentModeSelected } from './utils/parentBridge';
import { MODE_TEXT, MODE_OWN_DESIGN, MODE_PICTURE, MODE_OPTIONS } from './constants';
import ModeSelect from './components/ModeSelect';
import TextPanel from './components/TextPanel';
import ImagePanel from './components/ImagePanel';
import SelectionPanel from './components/SelectionPanel';
import CanvasControls from './components/CanvasControls';
import ExportPanel from './components/ExportPanel';
import CoasterStage from './components/CoasterStage';

export default function App() {
  const productConfig = useProductConfig();

  // Physical size / safe-zone / background all come from productConfig, so
  // the canvas can't be built until it resolves (from the WordPress
  // parent's vien_init message, or the default after a brief wait — see
  // useProductConfig). Keeping this gate here, rather than inside
  // useCoasterCanvas, means that hook never has to deal with the config
  // changing out from under an already-built canvas.
  if (!productConfig) {
    return (
      <div className="app app-loading">
        <p>Ontwerp wordt geladen…</p>
      </div>
    );
  }

  return <ModeGate productConfig={productConfig} />;
}

// Second gate, same rationale as the one above: which engraving mode the
// customer picked determines which tool(s) the designer should even show,
// so — for a product that actually offers a choice — nothing below this
// mounts until that's settled. Products with no modes configured at all
// (pre-feature simple products, or an older plugin version) skip the gate
// entirely and behave exactly as before.
function ModeGate({ productConfig }) {
  const [mode, setMode] = useState(null);
  const hasAnyMode = Object.values(productConfig.modes).some(Boolean);

  if (hasAnyMode && !mode) {
    return (
      <ModeSelect
        modes={productConfig.modes}
        productLabel={productConfig.productLabel}
        onSelect={(selected) => {
          notifyParentModeSelected(selected);
          setMode(selected);
        }}
      />
    );
  }

  return <ConfiguratorApp productConfig={productConfig} mode={hasAnyMode ? mode : null} />;
}

function ConfiguratorApp({ productConfig, mode }) {
  const canvasElRef = useRef(null);
  const canvas = useCoasterCanvas(canvasElRef, productConfig);

  const showText = mode === null || mode === MODE_TEXT;
  const showImage = mode === null || mode === MODE_OWN_DESIGN || mode === MODE_PICTURE;
  const modeLabel = MODE_OPTIONS.find((option) => option.key === mode)?.label;

  return (
    <div className="app">
      <header className="app-header">
        <h1>Vien Creations</h1>
        <span className="subtitle">
          {productConfig.productLabel} designer · {productConfig.widthMm}×
          {productConfig.heightMm}mm · veilige zone {productConfig.safeZoneInsetMm}mm
          {modeLabel ? ` · ${modeLabel}` : ''}
        </span>
      </header>
      <div className="app-body">
        <aside className="panel panel-left">
          {showText && (
            <TextPanel
              selectedObject={canvas.selectedObject}
              addText={canvas.addText}
              applyFontToSelection={canvas.applyFontToSelection}
              applyFontSizeToSelection={canvas.applyFontSizeToSelection}
            />
          )}
          {showImage && <ImagePanel addImage={canvas.addImage} />}
        </aside>

        <main>
          <CoasterStage
            canvasElRef={canvasElRef}
            zoom={canvas.zoom}
            zoomIn={canvas.zoomIn}
            zoomOut={canvas.zoomOut}
            zoomReset={canvas.zoomReset}
            outOfBoundsWarning={canvas.outOfBoundsWarning}
            lowResWarning={canvas.lowResWarning}
          />
        </main>

        <aside className="panel panel-right">
          <SelectionPanel
            selectedObject={canvas.selectedObject}
            deleteSelected={canvas.deleteSelected}
            bringForward={canvas.bringForward}
            sendBackward={canvas.sendBackward}
          />
          <CanvasControls
            canUndo={canvas.canUndo}
            canRedo={canvas.canRedo}
            undo={canvas.undo}
            redo={canvas.redo}
            clearCanvas={canvas.clearCanvas}
          />
          <ExportPanel
            hasContent={canvas.hasContent}
            saveStatus={canvas.saveStatus}
            saveError={canvas.saveError}
            referenceCode={canvas.referenceCode}
            confirmDesign={canvas.confirmDesign}
          />
        </aside>
      </div>
    </div>
  );
}
