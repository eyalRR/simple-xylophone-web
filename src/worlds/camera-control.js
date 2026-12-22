export function cameraControl(root, toggle) {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'calm-camera';
    button.hidden = true;
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = `
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"
             fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">
            <rect x="2" y="5" width="14.5" height="14" rx="3"/>
            <path d="M16.5 10 22 7v10l-5.5-3"/>
            <path class="camera-play" d="M7.7 9.2v5.6l4.3-2.8z" fill="currentColor" stroke-width="1"/>
            <path class="camera-pause" d="M7.5 9.5v5m3.5-5v5"/>
        </svg>`;
    function label() {
        const active = button.getAttribute('aria-pressed') === 'true';
        button.title = active ? 'השהיית תנועת המצלמה' : 'הפעלת תנועת מצלמה אוטומטית';
        button.setAttribute('aria-label', button.title);
    }
    label();
    new MutationObserver(label).observe(button, {attributeFilter: ['aria-pressed']});
    button.addEventListener('click', toggle);
    root.querySelector('.calm-tools').append(button);
    return button;
}
