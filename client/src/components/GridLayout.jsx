import { useMemo } from 'react';

const ROW_HEIGHT = 60;
const COLS = 16;

export default function GridLayout({ layout, widgets: WidgetComponents, vehicleSpeed, driverState, onSpeedChange }) {
  const { widgets, gridCols = COLS, rowHeight = ROW_HEIGHT } = layout;

  const sortedWidgets = useMemo(() => 
    [...widgets]
      .filter(w => w.visible)
      .sort((a, b) => a.priority - b.priority)
  , [widgets]);

  const grid = useMemo(() => {
    const matrix = Array.from({ length: 100 }, () => Array(gridCols).fill(null));
    const placed = new Map();
    
    sortedWidgets.forEach(widget => {
      const { x, y, w, h } = widget.position;
      let placedY = y;
      
      while (true) {
        let canPlace = true;
        for (let row = placedY; row < placedY + h; row++) {
          for (let col = x; col < x + w; col++) {
            if (col >= gridCols || (matrix[row] && matrix[row][col])) {
              canPlace = false;
              break;
            }
          }
          if (!canPlace) break;
        }
        
        if (canPlace) {
          for (let row = placedY; row < placedY + h; row++) {
            for (let col = x; col < x + w; col++) {
              matrix[row][col] = widget.id;
            }
          }
          placed.set(widget.id, { ...widget.position, y: placedY });
          break;
        }
        placedY++;
      }
    });
    
    const maxRow = Math.max(...Array.from(placed.values()).map(p => p.y + p.h), 10);
    return { matrix: matrix.slice(0, maxRow), placed };
  }, [sortedWidgets, gridCols]);

  const rows = grid.matrix.map((row, rowIndex) => (
    <div key={rowIndex} className="grid-row" style={{ height: rowHeight }}>
      {row.map((cellId, colIndex) => {
        if (!cellId) return <div key={colIndex} className="grid-cell empty" style={{ flex: 1 }} />;
        if (cellId === 'spacer') return <div key={colIndex} className="grid-cell spacer" style={{ flex: 1 }} />;
        
        const widget = sortedWidgets.find(w => w.id === cellId);
        if (!widget) return <div key={colIndex} className="grid-cell" style={{ flex: 1 }} />;
        
        const placed = grid.placed.get(cellId);
        if (!placed || placed.y !== rowIndex || placed.x !== colIndex) {
          return <div key={colIndex} className="grid-cell" style={{ flex: 1 }} />;
        }
        
        const WidgetComponent = WidgetComponents[widget.type];
        if (!WidgetComponent) return <div key={colIndex} className="grid-cell" style={{ flex: 1 }} />;
        
        const colspan = placed.w;
        const rowspan = placed.h;
        
        return (
          <div
            key={cellId}
            className={`grid-cell ${widget.emphasis ? `emphasis-${widget.emphasis}` : ''}`}
            style={{ 
              flex: `${colspan} 0 0%`,
              gridColumn: `span ${colspan}`,
              gridRow: `span ${rowspan}`
            }}
          >
            <WidgetComponent 
              vehicleSpeed={vehicleSpeed} 
              driverState={driverState}
              onSpeedChange={onSpeedChange}
            />
          </div>
        );
      })}
    </div>
  ));

  const maxRows = grid.matrix.length;
  const containerHeight = maxRows * rowHeight;

  return (
    <div className="grid-container" style={{ height: containerHeight }}>
      <div className="grid-wrapper" style={{ display: 'grid', gridTemplateRows: `repeat(${maxRows}, ${rowHeight}px)`, gap: 8 }}>
        {rows}
      </div>
    </div>
  );
}