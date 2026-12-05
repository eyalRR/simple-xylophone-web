export function initWorldPicker(onSelect) {
    const controls = document.getElementById('world-controls');
    const trigger = document.getElementById('world-picker');
    const thumbnail = trigger.querySelector('img');
    const dialog = document.getElementById('world-dialog');
    const panel = dialog.querySelector('.world-dialog-options');
    const options = controls.querySelector('.studio-worlds');
    const buttons = [...options.querySelectorAll('.env-btn')];

    trigger.addEventListener('click', () => {
        panel.append(options);
        dialog.showModal();
        options.querySelector('.active')?.focus({preventScroll: true});
    });

    dialog.addEventListener('close', () => {
        if (!dialog.open) controls.append(options);
    });
    dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const {left, right, top, bottom} = dialog.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
            dialog.close();
        }
    });

    for (const button of buttons) {
        button.addEventListener('click', () => {
            onSelect(button.dataset.env);
            if (dialog.open) dialog.close();
        });
    }

    return {
        update(key) {
            for (const button of buttons) {
                const selected = button.dataset.env === key;
                button.classList.toggle('active', selected);
                button.setAttribute('aria-pressed', String(selected));
                if (selected) {
                    thumbnail.src = button.querySelector('img').src;
                    trigger.setAttribute('aria-label', 'בחירת נוף · ' + button.querySelector('span').textContent);
                }
            }
        },
    };
}
