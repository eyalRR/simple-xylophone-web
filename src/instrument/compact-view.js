import {NOTES} from './notes.js';

export function createCompactView(container, strike) {
    const compact = document.createElement('div');
    compact.className = 'compact-instrument';
    compact.setAttribute('role', 'group');
    compact.setAttribute('aria-label', 'קלידי נגינה בשתי אוקטבות');
    const compactButtons = new Map();
    function mount() {
        for (const octave of [5,4]) {
            const rack = document.createElement('div');
            rack.className = 'compact-rack';
            for (const [index,note] of NOTES.entries()) {
                if (Number(note.id.slice(-1)) !== octave && !(octave === 5 && note.id === 'C6')) continue;
                const lane = note.posIndex - (octave === 5 ? 7 : 0);
                const button = document.createElement('button');
                button.type = 'button';
                button.className = note.isSharp ? 'compact-bar sharp' : 'compact-bar';
                button.dataset.index = index;
                button.setAttribute('aria-label', note.he.replace('#',' דיאז') + ' ' + note.id.slice(-1));
                button.style.setProperty('--lane',lane);
                button.style.setProperty('--length', (note.isSharp ? 41-lane*.95 : 89-lane*2)+'%');
                button.style.setProperty('--paint', ['#d59b85','#deaf84','#ddc28b','#bec48c','#a4bfa4','#91b5af','#a1b7ca'][Math.floor(note.posIndex)%7]);
                button.addEventListener('click',event => { if (event.detail === 0) strike(index); });
                compactButtons.set(note.id,button);
                rack.append(button);
            }
            compact.append(rack);
        }
        const pressed = new Map();
        function strikeAt(event) {
            const button = document.elementFromPoint(event.clientX,event.clientY)?.closest('.compact-bar');
            if (button && pressed.get(event.pointerId) !== button) strike(Number(button.dataset.index), event.type === 'pointerdown' && !pressed.size);
            pressed.set(event.pointerId,button);
        }
        compact.addEventListener('pointerdown',event=>{
            if (!event.target.closest('.compact-bar')) return;
            compact.setPointerCapture(event.pointerId);
            strikeAt(event);
        });
        compact.addEventListener('pointermove',event=>{if (pressed.has(event.pointerId)) strikeAt(event)});
        compact.addEventListener('lostpointercapture',event=>pressed.delete(event.pointerId));
        container.after(compact);
    }
    function update(instrument, labelMode) {
        compact.dataset.material=instrument;
        for (const note of NOTES) {
            const button = compactButtons.get(note.id);
            if (button) button.textContent = labelMode === 'off' ? '' : (labelMode === 'he' ? note.he : note.en).replace('#','♯');
        }
    }
    function flash(id) {
        const button = compactButtons.get(id);
        if (button && compact.offsetWidth) button.animate([{filter:'brightness(1.35)',transform:'translateY(2px)'},{filter:'brightness(1)',transform:'translateY(0)'}],{duration:220});
    }

    mount();
    return {update, flash};
}
