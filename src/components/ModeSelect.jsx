import { MODE_OPTIONS } from '../constants';

// Shown before the canvas: the customer picks one of three engraving
// modes, which locks the toolbar to just the relevant tool(s) (see
// App.jsx) and tells the WordPress parent page which price/variation
// applies (see parentBridge.notifyParentModeSelected).
export default function ModeSelect({ modes, productLabel, onSelect }) {
  return (
    <div className="app mode-select">
      <h1>Vien Creations</h1>
      <p className="mode-select-intro">
        Kies hoe je je {productLabel.toLowerCase()} wilt laten graveren.
      </p>
      <div className="mode-select-grid">
        {MODE_OPTIONS.map(({ key, label, description }) => {
          const mode = modes[key];
          const available = Boolean(mode);
          return (
            <button
              key={key}
              type="button"
              className="mode-card"
              disabled={!available}
              onClick={() => onSelect(key)}
            >
              <span className="mode-card-label">{label}</span>
              <span className="mode-card-desc">{description}</span>
              {available && mode.priceLabel && (
                <span className="mode-card-price">{mode.priceLabel}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
