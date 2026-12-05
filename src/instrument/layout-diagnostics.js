export function createLayoutDiagnostics(stage) {
    if (new URLSearchParams(location.search).get('layout') !== '1') return;
    const output = document.createElement('output');
    output.className = 'layout-diagnostics';
    stage.append(output);
    let frame;
    return (keyWidth, mode) => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
            const viewport = window.visualViewport;
            const width = viewport?.width ?? innerWidth;
            const height = viewport?.height ?? innerHeight;
            const {width: safeWidth, height: stageHeight, left, right} = stage.getBoundingClientRect();
            if (mode === 'Compact') {
                const keys = [...stage.querySelectorAll('.compact-bar')].map(key => key.getBoundingClientRect());
                keyWidth = Math.max(...keys.map(key => key.right)) - Math.min(...keys.map(key => key.left));
            }
            const size = (w, h) => Math.round(w) + '×' + Math.round(h);
            const fit = keyWidth && safeWidth ? ' · Keys ' + (100 * keyWidth / width).toFixed(1) +
                '% screen / ' + (100 * keyWidth / safeWidth).toFixed(1) + '% safe' : '';
            output.textContent = mode + ' · Screen ' + size(width, height) +
                ' · Stage ' + size(safeWidth, stageHeight) + ' · Side insets ' +
                Math.round(left) + '/' + Math.round(width - right) + fit;
        });
    };
}
