// Calm keeps the landscape as quiet as it was painted. Curious adds the valley's creatures
// and the camera that visits them. Calm is the default, and the choice is remembered.
const preference = 'bamboo.curious';

export function initMode(group, changed) {
    const options = [...group.querySelectorAll('[role=radio]')];
    let curious = false;
    try { curious = localStorage.getItem(preference) === 'on'; } catch {}

    function select(next) {
        curious = next;
        for (const option of options) {
            const checked = (option.dataset.mode === 'curious') === curious;
            option.setAttribute('aria-checked', String(checked));
            option.tabIndex = checked ? 0 : -1;
        }
        changed(curious);
    }

    group.addEventListener('click', event => {
        const option = event.target.closest('[role=radio]');
        if (!option || (option.dataset.mode === 'curious') === curious) return;
        select(!curious);
        try { localStorage.setItem(preference, curious ? 'on' : 'off'); } catch {}
    });
    // Inside the group the arrows choose a mode. Elsewhere they change the landscape.
    group.addEventListener('keydown', event => {
        if (!/^Arrow(Left|Right|Up|Down)$/.test(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        const other = options.find(option => option.getAttribute('aria-checked') === 'false');
        other.focus();
        other.click();
    });

    return {
        start: () => select(curious),
        curious: () => curious,
        offer(available) { group.hidden = !available; },
    };
}
