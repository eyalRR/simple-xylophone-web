import test from 'node:test';
import assert from 'node:assert/strict';
import {cropPlacement, movingDetail} from '../../src/worlds/moving-detail.js';

test('each cropped plane follows the same point through a zoom and a pan', () => {
    const from = {x:-100,y:-78,width:1100,height:2200};
    const to = {x:-307,y:-150,width:1375,height:2750};
    const rect = cropPlacement(from,to,500,900);
    for (const [u,v] of [[.1,.1],[.45,.4]]) {
        const x = (from.x+u*from.width)/500;
        const y = (from.y+v*from.height)/900;
        assert.equal(rect.x+x*rect.width,to.x+u*to.width);
        assert.equal(rect.y+y*rect.height,to.y+v*to.height);
    }
});

test('one pending crop serves the latest camera and late arrivals close after return', () => {
    const jobs = [], draws = [];
    const canvas = {style:{},getContext:()=>({drawImage:(...args)=>draws.push(args)})};
    const worker = {postMessage:job=>jobs.push(job),terminate(){}};
    const live = movingDetail(canvas,'bamboo',worker,assert.fail);
    const view = (x,zoom) => ({source:{width:640,height:1160},w:390,h:844,zoom,
        frames:{lake:{x,y:-100,width:640*zoom,height:1160*zoom}}});
    let closed = 0;
    function finish() {
        const {width,height} = jobs.shift();
        worker.onmessage({data:{lake:{width,height,close(){ closed++; }}}});
    }
    live.update(view(-900,5));
    live.update(view(-905,5));
    assert.equal(jobs.length,1);
    finish();
    assert.equal(canvas.style.opacity,'1');
    assert(Math.abs(draws[0][1]+390*.18+5)<1e-6);
    live.update(view(-960,4));
    assert.equal(jobs.length,1);
    live.clear();
    finish();
    assert.equal(closed,2);
    assert.equal(canvas.style.opacity,'0');
    assert.equal(jobs.length,0);
    live.dispose();
});
