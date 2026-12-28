/* Seeded painters for scenery and wildlife. */
    const W = 1400, H = 820, TAU = Math.PI * 2;
    const settings = {
        bamboo: {seed: 301, sky: ['#91bdb9', '#d3ddc4', '#f4deb6'], sun: [880, 146, 52, '#f8e5b9'], water: ['#b8ceba', '#82afa4', '#547f76'], glint: '#ece3bb', ink: '#416c60'},
        sunset: {seed: 527, sky: ['#9ebdc9', '#eccbbb', '#f1b18b'], sun: [780, 259, 52, '#ffdf9f'], water: ['#d4b8a2', '#9eafb0', '#779195'], glint: '#ffe3b4', ink: '#605b64'},
        alpine: {seed: 983, sky: ['#526681', '#9fabbc', '#d6c5ca'], sun: [866, 132, 29, '#f3ead4'], water: ['#a4b3c4', '#7993a4', '#596f83'], glint: '#e2d6cd', ink: '#475c70'},
        sakura: {seed: 814, sky: ['#a9c7cb', '#e4d5cb', '#f6dec9'], sun: [904, 158, 45, '#fae8c8'], water: ['#c7cec3', '#a5b9ae', '#899e91'], glint: '#f9e2d1', ink: '#776677'}
    };

    const waterlines = {bamboo: 420, sunset: 369, alpine: 432, sakura: 421};
    // The edge of the bank at the viewer's feet.
    const nearShore = [[-4,704],[125,693],[290,665],[447,643],[572,650],[700,625],
        [823,636],[965,624],[1104,646],[1251,666],[1404,653]];
    // Where the sun stands across the scene, for a view showing this much of its width.
    const sunColumn = (key, visible) => key === 'bamboo' && visible < 700 ? 793 : settings[key].sun[0];

    function generator(seed) {
        return () => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
        };
    }

    function oval(c, x, y, rx, ry, color, angle = 0) {
        c.fillStyle = color;
        c.beginPath();
        c.ellipse(x, y, rx, ry, angle, 0, TAU);
        c.fill();
    }

    function poly(c, points, color) {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(...points[0]);
        for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
        c.closePath();
        c.fill();
    }

    function stroke(c, points, color, width = 1) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.lineJoin = 'round';
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(...points[0]);
        for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
        c.stroke();
    }

    function grad(c, y, end, colors) {
        const g = c.createLinearGradient(0, y, 0, end);
        colors.forEach((v,i) => g.addColorStop(i / (colors.length - 1), v));
        return g;
    }

    // Irregular strokes follow the contour, keeping distant ridges quieter.
    function outline(waypoints, variation, r) {
        const top = [];
        for (let i = 0; i < waypoints.length - 1; i++) {
            const [x0,y0] = waypoints[i], [x1,y1] = waypoints[i+1];
            const n = Math.max(1, Math.ceil(Math.abs(x1-x0)/4));
            const phase = r() * 5;
            for (let k = 0; k < n; k++) {
                const t = k/n;
                const jitter = (Math.sin(k * .49 + phase)*.45 + r()-.5) * variation;
                top.push([x0 + (x1-x0)*t, y0 + (y1-y0)*t + jitter*Math.sin(t*Math.PI)]);
            }
        }
        top.push(waypoints[waypoints.length-1]);
        return top;
    }

    // Set while the exploration camera repaints a crop. Up close, broad marks separate into the
    // hairs of the brush and landmarks gain their joinery. The random stream never changes.
    let close = false;
    function bristles(c, [x, y], length, color, width) {
        for (let i = -2; i <= 2; i++) {
            const off = i * width * .27, start = Math.sin(x * 3 + i * 5) * .12 * length;
            const end = length * (.88 + .12 * Math.cos(y + i * 3));
            stroke(c, [[x+off-start*.9, y+off*.8+start], [x+off-end*.45, y+off*.8+end*.5], [x+off-end*.9, y+off*.8+end]], color, width*.17);
        }
    }

    function ridge(c, points, colors, bottom, r, texture = 12, mist = false) {
        const top = outline(points, texture*.45, r);
        poly(c, [...top, [top.at(-1)[0],bottom],[top[0][0],bottom]], grad(c,Math.min(...points.map(p=>p[1])),bottom,colors));
        c.save();
        c.clip();
        for (let i=0;i<top.length*1.7;i++) {
            const [x,y] = top[Math.floor(r()*top.length)];
            const d = r() * Math.min(105,bottom-y);
            const length = 3 + r()*texture;
            if (mist) c.globalAlpha = .32;
            const color = i%3 ? 'rgba(51,66,65,.064)' : 'rgba(255,246,211,.16)', width = .7+r()*2;
            if (close) bristles(c, [x,y+d], length, color, width);
            else stroke(c, [[x,y+d],[x-length*.45,y+d+length*.5],[x-length*.9,y+d+length]], color, width);
        }
        c.restore();
        return top;
    }

    function paper(c, key, width = W, height = H) {
        const tile = typeof document === 'undefined' ? new OffscreenCanvas(160,160) : document.createElement('canvas');
        tile.width = tile.height = 160;
        const g = tile.getContext('2d');
        const img = g.createImageData(160,160);
        const r = generator(settings[key].seed);
        for (let i=0; i<img.data.length; i+=4) {
            const v = r()>.49 ? 255 : 28;
            img.data[i] = v; img.data[i+1] = v; img.data[i+2] = v;
            img.data[i+3] = Math.floor(r()*13);
        }
        g.putImageData(img,0,0);
        for(let i=0;i<95;i++) {
            const x=r()*160, y=r()*160;
            stroke(g,[[x,y],[x+r()*3,y+r()*2]],'rgba(83,68,48,.07)',.6);
        }
        c.fillStyle = c.createPattern(tile, 'repeat');
        c.fillRect(0,0,width,height);
    }

    function washCloud(c,x,y,w,h,r,opacity) {
        // Broken horizontal brush ends, in several translucent passes.
        c.save();
        c.globalAlpha = opacity;
        for(let i=0;i<48;i++) {
            const u=r()*2-1;
            const spread=(1-u*u);
            const px=x+u*w*.43;
            const py=y+(r()-.5)*h*spread - h*.18*Math.cos(u*4);
            oval(c,px,py,w*(.02+r()*.14)*(.4+spread*.6),1.3+r()*h*.22,'rgba(255,246,221,.30)', -.023);
        }
        c.restore();
    }

    function sky(c,key,r,x) {
        const s=settings[key];
        c.fillStyle=grad(c,0,474,s.sky);
        c.fillRect(0,0,W,H);
        const [,y,radius,tint]=s.sun;
        const halo=c.createRadialGradient(x,y,radius*.65,x,y,radius*3);
        halo.addColorStop(0,'rgba(255,234,188,.28)'); halo.addColorStop(1,'rgba(255,234,188,0)');
        c.fillStyle=halo; c.fillRect(x-radius*3,y-radius*3,radius*6,radius*6);
        oval(c,x,y,radius,radius,tint);
        if(key==='alpine') {
            for(let i=0;i<140;i++) {
                const px=r()*W,py=r()*230,rr=r()*.85+.2;
                if(Math.hypot(px-x,py-y)>radius) oval(c,px,py,rr,rr,'rgba(255,245,215,'+(.24+r()*.6)+')');
            }
            for(let i=0;i<11;i++) {
                const a=r()*TAU,d=r()*radius*.75;
                oval(c,x+Math.cos(a)*d,y+Math.sin(a)*d,1+r()*3,1+r()*2.8,'rgba(175,169,168,.16)');
            }
        }
        for(let i=0;i<15;i++) washCloud(c,r()*W,30+r()*245,72+r()*310,6+r()*25,r,key==='alpine'?.43:.73);
    }

    function reflections(c,key,y,r,sunX) {
        const {water,glint}=settings[key];
        c.fillStyle=grad(c,y,H,water); c.fillRect(0,y,W,H-y);
        // Reflected headlands and occasional broad patches of moving-sky color.
        for(let i=0;i<1550;i++) {
            const py=y+r()*(H-y);
            const depth=(py-y)/(H-y);
            const px=r()*W;
            const length=(1+r()*19)*(0.4+depth*1.9);
            const inside=Math.abs(px-sunX) < 13+(py-y)*.48+r()*25;
            c.globalAlpha=inside ? .11+r()*.28 : .08+r()*.17;
            oval(c,px,py,length,.25+depth*.9,inside || i%3 ? glint : settings[key].ink);
        }
        c.globalAlpha=1;
    }

    function bambooMountains(c,r) {
        ridge(c, [[-5,310],[78,269],[132,279],[195,231],[227,221],[267,247],[350,225],[407,240],[469,217],[507,226],[567,199],[615,215],[675,211],[723,232],[785,200],[817,194],[851,219],[904,217],[969,242],[1039,219],[1102,238],[1191,196],[1282,221],[1405,189]], ['#b5c8b4','#c9d5bd'],434,r,12,true);
        ridge(c, [[-2,250],[64,271],[106,306],[186,291],[225,255],[256,200],[278,177],[296,174],[325,214],[351,258],[397,273],[437,241],[467,201],[484,194],[505,219],[516,251],[559,278],[598,294],[644,283],[695,300],[746,286],[779,262],[800,225],[827,215],[852,224],[885,270],[921,287],[957,275],[993,225],[1012,186],[1030,172],[1052,176],[1071,196],[1094,251],[1126,272],[1180,248],[1240,231],[1290,250],[1404,208]], ['#93b3a1','#c3d0b5'],435,r,15,true);
        ridge(c, [[-3,302],[46,290],[85,295],[125,270],[150,235],[174,223],[203,239],[239,294],[280,323],[338,315],[377,289],[400,281],[426,307],[457,328],[511,334],[573,316],[615,320],[675,339],[730,338],[792,330],[846,344],[904,336],[940,307],[981,299],[1016,329],[1067,328],[1122,298],[1170,245],[1192,229],[1214,234],[1254,290],[1303,308],[1362,279],[1402,262]], ['#789d8d','#b9cbb2'],439,r,15,true);
    }

    // Reuse uneven clusters of pigment, with a different contour on each branch.
    const crowns = new Array(12);
    function crown(i) {
        if (crowns[i]) return crowns[i];
        const fleck = generator(183 + i);
        const path = new Path2D();
        path.moveTo(1, 0);
        for (let j = 1; j <= 16; j++) {
            const a = TAU * j / 16;
            const edge = j === 16 ? 1 : .76 + .31 * fleck();
            const rim = .9 + .42 * fleck();
            path.quadraticCurveTo(rim * Math.cos(a - .2), rim * Math.sin(a - .2),
                edge * Math.cos(a), edge * Math.sin(a));
        }
        path.closePath();
        crowns[i] = path;
        return path;
    }

    function broadTree(c,x,y,s,palette,r,twig) {
        c.save();
        if (twig) {
            c.translate(x,y);
            c.transform(.62+twig()*.67,0,twig()*.39-.18,.64+twig()*.78,0,0);
            c.translate(-x,-y);
        }
        stroke(c, [[x,y],[x-1*s,y-12*s],[x-3*s,y-22*s]],palette[0],2.3*s);
        for(let i=0;i<9;i++) {
            const a=r()*TAU;
            const rx = Math.cos(a)*6*s, ry= Math.sin(a)*5*s;
            const w = (4 + r()*5)*s, h = (4 + r()*5)*s;
            const tint = palette[1+Math.floor(r()*(palette.length-1))];
            if (!twig) {
                oval(c,x+rx,y-17*s+ry,w,h,tint,-.2);
                continue;
            }
            c.save();
            c.translate(x+rx,y-17*s+ry);
            c.scale(w,h);
            c.rotate(a);
            c.fillStyle = tint;
            c.fill(crown(Math.floor(a / TAU * crowns.length)));
            c.restore();
        }
        if (twig) {
            for (let side of [-1,1]) {
                const tip = y - (13+twig()*9)*s;
                const end = x + side*(4+twig()*8)*s;
                stroke(c, [[x,y-5*s],[x+side*2*s,y-10*s],[end,tip]],'#536d597d',.65*s);
                for (let j=0;j<8;j++) {
                    const u = end + (twig()-.5)*s*11;
                    const v = tip + (twig()-.5)*s*9;
                    const length = s*(1+twig()*3), radius = s*(.65+twig());
                    const angle = twig()-.5;
                    oval(c,u,v,length,radius,j%3?'#67836975':'#c8c58c65',angle);
                    oval(c,u+length*.7,v+radius,length*.56,radius*.6,'#57795e54',angle+.35);
                    oval(c,u-length*.4,v-radius,length*.44,radius*.48,'#e5db9f63',angle-.48);
                }
            }
        }
        c.restore();
    }

    function woodedBank(c, points, colors, r, bottom, size, foliage = false) {
        const twig = generator(735 + bottom);
        const top=ridge(c,points,colors,bottom,r,8,foliage);
        for(let i=0; i < top.length*.62; i++) {
            const [x,y]=top[Math.floor(r()*top.length)];
            const height = size*(.38+r()*.7);
            broadTree(c,x,y+3,height,colors,r,foliage ? twig : null);
        }
    }

    function bambooSpray(c,x,y,angle,size,r,colors) {
        c.save(); c.translate(x,y); c.rotate(angle); c.scale(size,size);
        stroke(c,[[0,0],[20,-10],[47,-22],[77,-27]],colors[0],1.8);
        for(let j=0;j<7;j++) {
            const d=8+j*9;
            const ly=-d*.41, side=j%2 ? 1:-1;
            const ex=d+12+r()*9, ey=ly+side*(12+r()*19);
            c.fillStyle=colors[j%colors.length];
            c.beginPath(); c.moveTo(d,ly);
            c.quadraticCurveTo(d+13,ly+side*3,ex,ey);
            c.quadraticCurveTo(d+4,ey-side*4,d,ly); c.fill();
            c.save();
            c.clip();
            c.beginPath();
            c.moveTo(d,ly);
            c.quadraticCurveTo(d+9,(ly+ey)*.5-side*2,ex,ey);
            c.strokeStyle='#d5dca471';
            c.lineWidth=.54;
            c.stroke();
            c.restore();
        }
        c.restore();
    }

    function bambooClump(c,x,y,s,side,r) {
        c.save(); c.translate(x,y); c.scale(side*s,s);
        const colors=['#537d68','#658e73','#78997a','#8aa181'];
        for(let j=0;j<10;j++) {
            const bx=(r()-.5)*100, h=94+r()*212,lean=(r()-.42)*h*.46, w=2+r()*3.7;
            const points=[];
            for(let k=0;k<=7;k++) points.push([bx+lean*(k/7)**1.15,-h*k/7]);
            stroke(c,points,colors[j%4],w);
            for(let k=1;k<=7;k++) {
                const [cx,cy]=points[k];
                stroke(c,[[cx-w*.55,cy],[cx+w*.45,cy+.5]],'#b5b89a',w*.4);
                if(k>2 && r()<.85) {
                    c.save(); c.translate(cx,cy);
                    if(r()>.5)c.scale(-1,1);
                    bambooSpray(c,0,0,-r()*.75,.34+r()*.43,r,colors);
                    c.restore();
                }
            }
        }
        c.restore();
    }

    function pine(c,x,y,h,r,colors) {
        const slope=(r()-.5)*h*.13, w=h*(.12+r()*.07);
        stroke(c,[[x,y],[x+slope,y-h]],colors[0],Math.max(.7,h*.035));
        for(let row=0;row<7;row++) {
            const f=row/7, v=y-h+h*(.12+f*.74), mid=x+slope*(1-f);
            const width=w*(.19+f);
            const left=mid-width*(.8+r()*.3), right=mid+width*(.8+r()*.3);
            poly(c,[[mid,v-h*.13],[left+width*.28,v],[left,v+h*.09],[mid,v+h*.055],[right,v+h*.1],[right-width*.25,v]],colors[1+row%2]);
        }
    }

    function alpineRidges(c,r) {
        ridge(c,[[-5,260],[92,219],[157,243],[222,211],[282,229],[354,146],[418,203],[475,178],[550,212],[630,136],[703,194],[764,167],[832,217],[905,192],[976,220],[1104,147],[1180,197],[1252,178],[1336,210],[1403,188]],['#a9adbb','#c7c7cd'],422,r);
        const peaks=[[-4,287],[57,262],[110,280],[187,220],[231,232],[307,167],[348,185],[411,113],[434,130],[455,127],[528,215],[561,202],[626,263],[700,218],[739,227],[796,173],[826,148],[871,201],[914,170],[981,239],[1020,220],[1081,144],[1118,162],[1172,107],[1200,143],[1226,152],[1260,198],[1304,172],[1404,243]];
        ridge(c,peaks,['#878fa5','#b0b1be'],430,r,17);
        for(const [x,y,w,h] of [[307,167,80,44],[411,113,125,84],[455,127,70,48],[826,148,104,65],[914,170,92,58],[1081,144,91,63],[1172,107,133,86]]) {
            const cap=outline([[x-w*.47,y+h*.63],[x,y],[x+w*.57,y+h*.93],[x+w*.25,y+h*.55],[x+w*.18,y+h*.67],[x+w*.06,y+h*.31],[x-w*.045,y+h*.48],[x-w*.08,y+h*.28],[x-w*.24,y+h*.56],[x-w*.19,y+h*.38],[x-w*.47,y+h*.63]],1.8,r);
            poly(c,cap,'#e2d9d7');
            poly(c,[[x,y],[x+w*.57,y+h*.93],[x+w*.25,y+h*.55],[x+w*.17,y+h*.62],[x+w*.07,y+h*.25]],'#c6c2ce');
        }
        const top=ridge(c,[[-5,323],[79,283],[153,261],[216,267],[293,292],[366,316],[451,329],[525,311],[619,339],[700,349],[789,322],[864,299],[935,304],[1015,271],[1072,258],[1150,284],[1234,269],[1308,248],[1405,260]],['#718396','#a1a7b4'],437,r);
        for(let i=0;i<350;i++) { const [x,y]=top[Math.floor(r()*top.length)]; pine(c,x,y+3,3+r()*10,r,['#768797','#748697','#7e909d']); }
    }

    function coast(c,r) {
        ridge(c,[[-2,285],[65,293],[118,282],[167,292],[236,289],[300,307],[360,312],[403,310],[459,322],[519,323],[575,335],[644,340],[681,349],[739,356],[788,366]],['#baaaa7','#d6bdae'],376,r,4);
        ridge(c,[[880,364],[937,356],[982,351],[1042,330],[1094,337],[1164,305],[1241,285],[1288,297],[1340,275],[1404,271]],['#ada5a8','#c2b0ae'],378,r);
        ridge(c,[[911,371],[932,359],[963,355],[990,338],[1027,336],[1053,314],[1110,309],[1144,297],[1188,294],[1227,268],[1257,265],[1291,250],[1358,238],[1404,245]],['#9b9e99','#b5a79a'],380,r,5);
    }

    function lighthouse(c,x,y,s) {
        c.save(); c.translate(x,y); c.scale(s,s);
        poly(c,[[-20,1],[21,2],[13,-10],[-8,-13]],'#8e8e79');
        poly(c,[[-6,0],[7,0],[4,-52],[-3.5,-52]],'#f5e2c5');
        poly(c,[[2,0],[7,0],[4,-52],[2,-52]],'#c6a693');
        poly(c,[[-4.6,-28],[5.8,-28],[5.3,-37],[-4,-37]],'#b77967');
        c.fillStyle='#526367'; c.fillRect(-5,-56,10,5);
        c.fillStyle='#f7d99e'; c.fillRect(-3,-55,6,4);
        stroke(c,[[-6,-50],[7,-50]],'#526367',1.5);
        poly(c,[[-7,-57],[0,-62],[7,-57]],'#7b6057');
        c.fillStyle='#626b67'; c.fillRect(-.8,-8,2.8,8);
        c.fillRect(-.5,-43,1.8,3);
        if (close) {
            // Courses of stone, the gallery rail, the panes and the light in them.
            for (let i=1;i<17;i++) {
                const y=-i*3, half=5.9-i*.13;
                stroke(c,[[-half,y],[half,y+.12]],i%2?'#8d776b38':'#fff6e047',.16);
                for (let j=-2;j<=2;j++) stroke(c,[[j*2.1+(i%2),y],[j*2.1+(i%2),y+2.9]],'#8d776b2b',.12);
            }
            for (let i=-5;i<=5;i++) stroke(c,[[i*1.2,-50],[i*1.2,-52.4]],'#465a5f',.2);
            stroke(c,[[-6.2,-52.4],[6.6,-52.4]],'#465a5f',.28);
            for (const x of [-1.6,0,1.6]) stroke(c,[[x,-55],[x,-51]],'#7b6057',.22);
            oval(c,0,-53,1.1,1.3,'#fff3c8');
            stroke(c,[[-6.4,-57.1],[0,-61.6],[6.4,-57.1]],'#b08c74',.24);
            oval(c,0,-62.4,.55,.55,'#526367');
            stroke(c,[[-.8,-8],[.6,-8.8],[2,-8]],'#f5e2c5',.3);
            oval(c,1.5,-4,.18,.18,'#e9cf94');
            for (let i=0;i<26;i++) {
                const x=-19+i*1.5+Math.sin(i*4), y=.6-Math.abs(Math.cos(i*7))*3;
                stroke(c,[[x,y],[x+.5,y-1.1-Math.abs(Math.sin(i))]],i%3?'#6b745f':'#c9bd96',.18);
            }
        }
        c.restore();
    }

    function sakuraHills(c,r) {
        ridge(c,[[-4,243],[99,266],[145,251],[226,278],[314,253],[402,265],[473,255],[532,233],[591,211],[634,188],[675,150],[698,147],[716,151],[754,193],[806,231],[866,257],[955,270],[1020,244],[1090,255],[1172,222],[1263,239],[1315,224],[1404,242]],['#aaa8b3','#d2c6c3'],421,r);
        poly(c,outline([[618,198],[675,150],[698,147],[716,151],[770,206],[738,185],[734,190],[717,174],[714,184],[702,171],[683,182],[689,170],[663,186],[668,175],[618,198]],2,r),'#ebe0d9');
        ridge(c,[[-2,301],[110,271],[181,287],[287,265],[373,291],[450,271],[522,282],[602,303],[671,289],[764,311],[848,290],[913,293],[998,265],[1084,285],[1198,248],[1270,261],[1403,226]],['#acb7ac','#c4cbb9'],430,r);
        woodedBank(c,[[-3,327],[73,312],[160,319],[239,303],[329,324],[402,319],[496,338],[590,330],[675,345],[768,331],[851,338],[936,310],[1039,315],[1121,305],[1216,322],[1308,298],[1403,304]],['#99aca0','#adbbab','#b5bdad','#9faf9f'],r,426,.59);
    }

    function cherry(c,x,y,s,direction,r) {
        c.save(); c.translate(x,y); c.scale(s*direction,s);
        function branch(bx,by,len,a,w,depth) {
            const b=a+(r()-.5)*.33;
            const mx=bx+Math.cos(a)*len*.49,my=by+Math.sin(a)*len*.49;
            const ex=mx+Math.cos(b)*len*.51,ey=my+Math.sin(b)*len*.51;
            stroke(c,[[bx,by],[mx,my],[ex,ey]],depth>2?'#6a7263':'#896f6b',w);
            if(depth>2) stroke(c,[[bx-1,by],[mx-1,my],[ex,ey]],'#a2937f',w*.21);
            if(depth) {
                branch(ex,ey,len*(.6+r()*.11),b-.25-r()*.5,w*.64,depth-1);
                branch(ex,ey,len*(.66+r()*.13),b+.26+r()*.55,w*.61,depth-1);
            }
            if(depth<2) {
                for(let i=0;i<12;i++) {
                    const u=r()*TAU,v=Math.sqrt(r());
                    const px=ex+Math.cos(u)*v*19,py=ey+Math.sin(u)*v*11;
                    oval(c,px,py,3+r()*7,2.5+r()*5.7,['#cea29d','#daafa7','#eabfb1','#eccbb9','#f5d6c2'][Math.floor(r()*5)],r()*.4);
                }
            }
        }
        branch(0,0,45,-1.25,9,4);
        branch(-1,-9,40,-2.12,6,3);
        c.restore();
    }

    function bridge(c,x,y,s) {
        c.save(); c.translate(x,y); c.scale(s,s);
        const deck=[],rail=[];
        for(let i=0;i<=30;i++) {
            const xx=i*4, yy=-Math.sin(Math.PI*i/30)*19;
            deck.push([xx,yy]); rail.push([xx,yy-9]);
            if(i%3===0) stroke(c,[[xx,yy],[xx,yy-11]],'#92705c',1.7);
            if(i%10===0) stroke(c,[[xx,yy],[xx,4]],'#867968',3.5);
        }
        stroke(c,deck,'#816e60',4.2); stroke(c,rail,'#ac755e',2.5);
        if (close) {
            // Planks, a lit handrail and the caps of its posts.
            for(let i=0;i<=120;i++) {
                const xx=i, yy=-Math.sin(Math.PI*i/120)*19;
                stroke(c,[[xx,yy-1.9],[xx+.1,yy+1.6]],i%3?'#5f51475c':'#c9ab8b73',.16);
            }
            const raised=(points,by)=>points.map(([x,y])=>[x,y-by]);
            stroke(c,raised(rail,.75),'#e2ab8a',.32); stroke(c,raised(rail,-.8),'#7f4f3f',.3);
            stroke(c,raised(deck,1.9),'#c7a78a',.26); stroke(c,raised(rail,-4.6),'#a06f59',.5);
            for(let i=0;i<=30;i+=3) {
                const xx=i*4, yy=-Math.sin(Math.PI*i/30)*19;
                poly(c,[[xx-1.1,yy-10.6],[xx,yy-12.4],[xx+1.1,yy-10.6]],'#7d5a49');
                stroke(c,[[xx-.5,yy-1],[xx-.5,yy-10]],'#d5a288',.2);
            }
        }
        c.restore();
    }

    function reed(c,x,y,h,lean,colors,r) {
        const end=x+lean*h;
        c.strokeStyle=colors[0]; c.lineWidth=Math.max(.6,h*.023);
        c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+lean*h*.22,y-h*.55,end,y-h); c.stroke();
        if(r()>.36) {
            for(let k=0;k<7;k++) {
                const f=k/7;
                oval(c,end-(1-f)*h*lean*.17,y-h+f*h*.18,h*.022*(1-f*.4),h*.063,colors[1],lean-.45+(k%2)*.85);
            }
        }
        c.fillStyle=colors[1];
        for(const d of [-1,1]) {
            const reach=h*(.15+r()*.3);
            c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+reach*d*.45,y-h*.62,x+reach*d,y-h*.62+r()*h*.21);
            c.quadraticCurveTo(x+reach*d*.58,y-h*.45,x,y);c.fill();
        }
    }

    function rocks(c,x,y,s,r,tints) {
        const points=outline([[-18,0],[-17,-5],[-9,-12],[0,-15],[9,-12],[17,-5],[21,0]],1.4,r);
        c.save(); c.translate(x,y);c.scale(s,s);
        oval(c,1,2,23,2.1,'rgba(64,79,75,.14)');
        poly(c,points,tints[0]);
        poly(c,[[-17,-3],[-9,-12],[0,-15],[9,-12],[3,-10],[-3,-7]],tints[1]);
        stroke(c,[[3,-10],[1,-6],[4,-4]],'rgba(65,73,72,.18)',.7);
        c.restore();
    }

    function island(c,points,r,colors) {
        const top=outline(points,2.3,r);
        poly(c,[...top,[points.at(-1)[0],H],[points[0][0],H]],grad(c,Math.min(...points.map(p=>p[1])),H,colors));
        c.save(); c.clip();
        for(let i=0;i<1550;i++) {
            const x=r()*W,y=450+r()*370;
            const shade=i%4 ? 'rgba(244,231,185,.15)' : 'rgba(56,78,64,.17)';
            stroke(c,[[x,y],[x+1+r()*5,y-1-r()*2]],shade,.55+r()*1.2);
        }
        c.restore();
        return top;
    }

    function banks(c,key,r,left,right,layer) {
        if(key==='bamboo') {
            woodedBank(c,[[-5,393],[82,360],[143,362],[207,345],[263,353],[302,371],[367,377],[424,394],[492,404],[538,414],[577,421]],['#7e9880','#8fa488','#a1b091','#8b9e80'],r,424,.59,true);
            woodedBank(c,[[713,423],[754,416],[811,417],[846,402],[894,398],[944,383],[1002,384],[1057,365],[1115,368],[1171,348],[1241,342],[1315,314],[1404,321]],['#7d9780','#98a889','#a1ad8b','#839b81'],r,427,.8,true);
            for(let i=0;i<4;i++) rocks(c,495+i*39,425+r()*2,.38+r()*.16,r,['#97a291','#b6bba5']);
            if (layer) c = layer('banks');
            const ltop=island(c,[[-6,482],[81,477],[131,489],[190,493],[238,516],[316,540],[340,550],[345,557],[332,563],[276,572],[242,584],[229,601],[235,621],[263,648],[326,685],[-5,702]],r,['#7f9a79','#688877']);
            // Close banks are narrow at mid-height and widen towards the lower corners.
            const rtop=island(c,[[1406,465],[1356,459],[1262,479],[1196,493],[1126,497],[1089,507],[1137,510],[1195,526],[1216,542],[1201,556],[1140,570],[1092,593],[1054,604],[1039,613],[1044,623],[1063,635],[1098,651],[1138,675],[1406,703]],r,['#91a386','#779681']);
            for(const shore of [ltop,rtop]) {
                for(let i=0;i<52;i++) {
                    const [xx,yy]=shore[Math.floor(r()*shore.length)];
                    reed(c,xx,yy,5+r()*14,(r()-.45)*.4,['#748d75','#a4af89'],r);
                }
            }
            for(let i=0;i<6;i++) rocks(c,120+i*32,501+i*5+(r()-.5)*11,.35+r()*.85,r,['#788d7d','#a6ad90']);
            for(let i=0;i<7;i++) rocks(c,1106+i*28,509-(i-2)*2.4+r()*6,.38+r()*.8,r,['#839782','#b3b79a']);
            if (layer) c = layer('grove');
            bambooClump(c,95,490,.9,1,r);bambooClump(c,20,501,1.13,1,r);
            bambooClump(c,1312,474,.92,-1,r);bambooClump(c,1384,481,1.16,-1,r);
        } else if(key==='alpine') {
            const shore=wood=>ridge(c,wood,['#687e86','#8c9b9e'],439,r);
            const a=shore([[-4,328],[83,331],[166,349],[231,356],[311,373],[389,377],[447,388],[537,402],[610,421],[694,433]]);
            const b=shore([[788,435],[861,424],[931,416],[1030,388],[1128,361],[1208,351],[1290,324],[1405,302]]);
            for(const bank of [a,b]) for(let i=0;i<bank.length*1.8;i++) {
                const [x,y]=bank[Math.floor(r()*bank.length)];
                pine(c,x,y+3,4+r()*20,r,['#667e83','#6e8587','#72888a']);
            }
            // Small, warm window on the far shore.
            c.fillStyle='#a39287'; c.fillRect(488,394,18,11);
            poly(c,[[485,395],[498,385],[510,395]],'#67737a');
            c.fillStyle='#f6ce93'; c.fillRect(492,397,3,4);c.fillRect(499,397,3,4);
            if (close) {
                // Logs, shingles, window bars, a chimney with a little smoke, and warmth on the ground.
                for(let i=1;i<8;i++) stroke(c,[[488,394+i*1.4],[506,394.05+i*1.4]],i%2?'#6f5f5a80':'#c9b3a366',.18);
                for(const x of [488.4,505.6]) for(let i=0;i<8;i++) oval(c,x,394.8+i*1.35,.5,.5,'#bda593');
                for(let row=0;row<5;row++) {
                    const y=387+row*1.75, half=(y-385)*1.2;
                    for(let x=-half;x<half;x+=1.3) stroke(c,[[498+x,y],[498+x+.65,y+.35],[498+x+1.3,y]],row%2?'#4d5b5f':'#8a979a',.16);
                }
                poly(c,[[502.4,389.6],[502.4,384.4],[504.2,384.4],[504.2,391]],'#7c6e69');
                stroke(c,[[502.2,384.3],[504.4,384.3]],'#a3948a',.4);
                c.beginPath(); c.moveTo(503.3,383.6);
                c.bezierCurveTo(505.5,380,501.5,378,504.6,373.5);
                c.strokeStyle='#e6e2dd3d'; c.lineWidth=1; c.stroke();
                for(const x of [492,499]) {
                    stroke(c,[[x+1.5,397],[x+1.5,401]],'#86684f',.24); stroke(c,[[x,399],[x+3,399]],'#86684f',.24);
                    stroke(c,[[x-.1,397],[x+3.1,397],[x+3.1,401.1],[x-.1,401.1],[x-.1,397]],'#d9c1a4',.26);
                    oval(c,x+1.5,406.4,2.6,.6,'#f6ce9340');
                }
                poly(c,[[496,405],[496,400.4],[498,400.4],[498,405]],'#6d5b52');
                oval(c,497.6,402.8,.14,.14,'#f6ce93');
            }
            if (layer) c = layer('banks');
            island(c,[[-6,448],[57,449],[149,464],[203,480],[244,481],[283,494],[290,501],[273,508],[228,512],[211,520],[155,531],[88,554],[-6,572]],r,['#728486','#60777b']);
            island(c,[[1406,435],[1310,450],[1269,462],[1221,466],[1162,486],[1094,497],[1082,506],[1089,514],[1120,520],[1155,527],[1209,539],[1234,556],[1301,567],[1369,592],[1406,609]],r,['#738386','#5d7476']);
            for(let i=0;i<71;i++) {
                const side=i%2; const d=r()*225;
                const x=side?1406-d:d;
                pine(c,x,(side?446:448)+d*.19+(r()-.5)*9,(22+r()*78)*(1-d/340),r,['#5c7176','#647c7d','#6e8583']);
            }
            for(let i=0;i<15;i++) rocks(c,207+i*8,486+i*1.1+r()*7,.3+r()*.5,r,['#7d888b','#b0aba6']);
        } else if(key==='sunset') {
            const head=outline([[1403,288],[1365,305],[1308,306],[1253,326],[1187,329],[1158,340],[1070,343],[1014,359],[963,358],[929,369],[900,375]],4,r);
            poly(c,[...head,[929,380],[1018,376],[1041,375],[1157,371],[1248,370],[1403,359]],'#9b9085');
            for(let i=0;i<140;i++) {
                const [x,y]=head[Math.floor(r()*head.length)]; stroke(c,[[x,y],[x-3,y+3+r()*5]],close?'#b9a58d8c':'#b9a58d',close?.28:.8);
            }
            lighthouse(c,1109,344,.67);
            if (layer) c = layer('banks');
            // A ledge worn smooth at the top and broken into facets by the tide.
            const cliff=[[-5,358],[70,353],[151,365],[212,366],[256,380],[282,381],[305,391],[346,396],[328,408],[294,410],[277,418],[199,418],[141,431],[75,433],[-5,446]];
            poly(c,outline(cliff,3,r),'#8a8783');
            poly(c,outline(cliff.slice(0,8).concat([[326,400],[216,389],[143,382],[35,376],[-5,383]]),2,r),'#b8a58c');
            for(let i=0;i<62;i++) {const x=r()*240;stroke(c,[[x,380+x*.06],[x-5,391+x*.06],[x-7,402+x*.05]],'rgba(77,80,79,.14)',1+r()*2);}
            for(let i=0;i<7;i++)rocks(c,270+i*16,425+i*.35+r()*3,.3+r()*.6,r,['#92938b','#b5a996']);
            island(c,[[-3,516],[57,512],[102,532],[164,546],[192,566],[212,580],[217,592],[209,606],[193,618],[190,631],[197,644],[214,655],[251,669],[284,684],[-4,710]],r,['#b4aa91','#9a9a86']);
            island(c,[[1404,493],[1356,499],[1291,525],[1230,530],[1187,552],[1126,568],[1089,584],[1073,597],[1071,606],[1074,615],[1066,625],[1045,637],[1010,648],[984,679],[1405,699]],r,['#c1ad92','#a79e83']);
            for(let i=0;i<19;i++) {const x=1210+r()*180;rocks(c,x,546-(x-1210)*.28+r()*35,.55+r()*1.3,r,['#928b84','#b8a593']);}
        } else {
            woodedBank(c,[[-5,369],[63,354],[143,360],[219,368],[289,366],[340,375],[388,389],[457,397],[540,412],[612,417]],['#97a18a','#a9ae93','#b1b398','#9da78f'],r,426,.65);
            woodedBank(c,[[706,421],[761,410],[828,412],[897,395],[966,386],[1035,374],[1106,380],[1170,355],[1224,354],[1288,329],[1404,322]],['#97a28d','#abb39d','#b8b9a5','#a1ac96'],r,426,.74);
            for(let i=0;i<11;i++) cherry(c,820+i*47,409-i*.105*47,.16+r()*.1,1,r);
            // Two low banks support the crescent bridge.
            ridge(c,[[426,419],[463,408],[494,407],[520,423]],['#9da68e','#aab09a'],425,r,3);
            ridge(c,[[569,425],[590,408],[629,411],[663,420]],['#9da68e','#aab09a'],426,r,3);
            bridge(c,488,411,.9);
            if (layer) c = layer('banks');
            island(c,[[-2,471],[66,467],[124,477],[182,475],[241,495],[324,511],[341,522],[330,530],[284,534],[253,531],[209,556],[132,571],[56,590],[-4,609]],r,['#9ea68a','#85957e']);
            island(c,[[1404,477],[1311,480],[1240,498],[1160,511],[1101,531],[1085,542],[1091,551],[1118,554],[1160,555],[1193,572],[1240,583],[1322,608],[1404,630]],r,['#a4ac91','#909d85']);
            cherry(c,127,476,1.28,1,r);cherry(c,35,481,1.58,1,r);
            cherry(c,1287,490,1.41,-1,r);cherry(c,1392,482,1.76,-1,r);
            for(let i=0;i<12;i++)rocks(c,166+i*16,497+i*2.2+r()*8,.33+r()*.55,r,['#949887','#b0b09a']);
        }
        // Perspective foreground, responsive to the visible edges in portrait.
        for(const side of [0,1]) {
            const edge=side ? right : left;
            const dir=side ? -1 : 1;
            const xx=dist=>edge+dir*dist;
            const base=key==='alpine' ? 717:695;
            const colors=key==='sunset'?['#929984','#74897b']:key==='alpine'?['#718587','#62767a']:key==='sakura'?['#879880','#728b77']:['#789680','#678773'];
            const profile=[[xx(-15),base-58],[xx(46),base-42],[xx(101),base-36],[xx(159),base-13],[xx(222),base+6],[xx(268),base+27],[xx(298),base+48],[xx(338),base+67],[xx(409),H+3]];
            island(c,profile,r,colors);
            for(let i=0;i<200;i++) {
                const d=r()*330;
                const py=base-58+d*.37+r()*93;
                reed(c,xx(d),py,(9+r()**2*62)*(1-d/630),dir*(r()-.64)*.87,colors,r);
            }
            for(let i=0;i<13;i++) {
                const d=25+r()*165;
                rocks(c,xx(d),base+d*.33+r()*82,.2+r()*.7,r,[colors[1],colors[0]]);
            }
        }
    }

    function viewport(canvas) {
        const w=canvas.width,h=canvas.height;
        const scale=Math.max(w/W,h/H);
        const x=(w-W*scale)/2,y=(h-H*scale)/2;
        return {scale,x,y,left:-x/scale,right:(w-x)/scale};
    }

    function scene(canvas,key,layer,projection) {
        let c=canvas.getContext('2d',{alpha:false});
        // The valley was composed for close viewing from the start.
        close = Boolean(projection) && key !== 'bamboo';
        const {scale,x,y,left,right}=viewport(projection?.source ?? canvas);
        const r=generator(settings[key].seed);
        function beginPlane(name) {
            c.save();
            const frame = projection?.frame(name);
            if (frame) {
                const factor = frame.width / projection.source.width;
                c.setTransform(scale * factor, 0, 0, scale * factor,
                    frame.x + x * factor, frame.y + y * factor);
            } else c.setTransform(scale,0,0,scale,x,y);
        }
        beginPlane('lake');
        // Keep a margin around the disk on narrow phones, in both the
        // original preview and the live layers used during a camera pass.
        const sunX = sunColumn(key, right-left);
        sky(c,key,r,sunX);
        const waterline=waterlines[key];
        if(key==='bamboo') bambooMountains(c,r);
        else if(key==='sunset') coast(c,r);
        else if(key==='alpine') alpineRidges(c,r);
        else sakuraHills(c,r);
        reflections(c,key,waterline,r,sunX);
        // Keep one random stream for both the baked illustration and the depth planes.
        const nextLayer = layer && (name => {
            c.restore();
            c = layer(name).getContext('2d');
            beginPlane(name);
            return c;
        });
        banks(c,key,r,left,right,nextLayer);
        if (right-left < 700) {
            // Reframe foreground landmarks for a tall phone viewport.
            if (key === 'bamboo') {
                bambooClump(c,left-27,487,.75,1,r); bambooClump(c,right+24,479,.62,-1,r);
            } else if (key === 'sakura') {
                cherry(c,left-34,483,1.1,1,r); cherry(c,right+30,467,.75,-1,r);
            } else if (key === 'alpine') {
                for(let i=0;i<4;i++) {
                    pine(c,left+i*11-14,467+i*2,95-i*13,r,['#647982','#6d8788','#72888a']);
                    pine(c,right-i*9+12,474+i*2,70-i*9,r,['#617781','#6d8587','#73898a']);
                }
            } else {
                rocks(c,left+14,458,1.1,r,['#858a82','#baa48a']);
            }
        }
        if (layer) nextLayer('grass');
        // A continuous near bank gives the freestanding instrument a place on shore.
        const turf = {bamboo:['#95a788','#7c947c'],sunset:['#b8a68b','#96947e'],alpine:['#93a0a0','#788889'],sakura:['#a0ac92','#849a85']}[key];
        const lip = outline(nearShore,5,r);
        poly(c,[...lip,[1404,H+1],[-4,H+1]],grad(c,630,H,turf));
        for (let i=0;i<920;i++) {
            const x=r()*W, y=675+r()*160;
            const shore=lip[Math.min(lip.length-1,Math.floor(x/W*lip.length))][1];
            if(y<shore+2) continue;
            const length=.8+r()*4;
            stroke(c,[[x,y],[x+length,y-.2-length*.45]],i%3?'rgba(68,87,62,.13)':'rgba(246,228,186,.26)',.65);
        }
        for(const dir of [-1,1]) {
            const edge=dir===1?left:right;
            for(let i=0;i<65;i++) {
                const x=edge+dir*r()*160, y=740+r()*115;
                reed(c,x,y,4+r()**2*45,(r()-.55)*.65,turf,r);
            }
        }
        if (key === 'bamboo' && layer) {
            // Grass grows in drifts along the contour. Use a separate seed so
            // changing the fine marks cannot move the reeds or the shoreline.
            const tuft = generator(431);
            for (let i = 0; i < 105; i++) {
                const x = left + tuft() * (right - left);
                const y = 665 + tuft() * 160 + .09 * Math.abs(x - 700);
                const bend = tuft() * 7 - 3;
                const spread = 6 + tuft() * 24;
                oval(c, x, y, spread, 1.2 + tuft() * 3, '#576f5110', -.12);
                for (let j = 0; j < 13; j++) {
                    const u = x + (tuft() - .5) * spread * 2;
                    const v = y + (tuft() - .5) * 8 - .12 * (u - x);
                    const length = 1 + tuft() ** 2 * 10;
                    c.beginPath();
                    c.moveTo(u,v);
                    c.quadraticCurveTo(u + bend * .24,v - length * .75,
                        u + bend + tuft() * 3 - 1.5,v - length);
                    c.strokeStyle = j % 3 ? '#4d6f5147' : '#f6e9b54f';
                    c.lineWidth = .2 + tuft() * .36;
                    c.stroke();
                }
            }
        }
        if (projection?.omitPaper) { c.restore(); return; }
        if (layer) nextLayer('paper');
        if (projection) {
            // Retain fine paper grain instead of enlarging individual noise pixels.
            c.setTransform(1, 0, 0, 1, 0, 0);
            paper(c, key, canvas.width, canvas.height);
        } else paper(c,key);
        c.restore();
    }
// The herons alternate slow wingbeats and glides; the trailing legs and
    // folded neck keep their silhouette readable against a pale ridge.
    function heron(ctx, x, y, size, phase) {
        ctx.save();
        ctx.translate(x,y); ctx.scale(size,size);
        const wing = Math.max(-.68,Math.sin(phase));
        const tip = -7 - wing*11;
        ctx.fillStyle = '#59756e';
        ctx.beginPath(); ctx.moveTo(-2,-1);
        ctx.bezierCurveTo(-4,tip*.43,-12,tip,-19,tip*.8);
        ctx.quadraticCurveTo(-13,tip*.15,-5,1); ctx.fill();
        stroke(ctx,[[-3,1],[-12,2.5],[-17,2.8]],'#687669',.9);
        stroke(ctx,[[-2,1.4],[-11,3.5],[-16,4.3]],'#687669',.7);
        oval(ctx,0,0,6.8,2.1,'#d7dbca',-.055);
        ctx.strokeStyle='#e5e1cb';ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(2,0);ctx.bezierCurveTo(9,0,5,-4,10,-4);ctx.stroke();
        oval(ctx,10.4,-4,2.5,1.15,'#e3ddc4');
        poly(ctx,[[12,-4.5],[18,-4.2],[12,-3.5]],'#9f8965');
        ctx.beginPath();ctx.moveTo(-2,.2);
        ctx.bezierCurveTo(-5,tip*.75,-10,tip-2,-14,tip-1);
        ctx.quadraticCurveTo(-8,tip*.1,-4,1.2);ctx.fillStyle='#aabaaa';ctx.fill();
        ctx.strokeStyle='#71867b';ctx.lineWidth=.48;ctx.stroke();
        // Layered primary feathers turn with the wing instead of a fixed fan.
        for (let i=0; i<6; i++) {
            const dx = -13.8+i*.94;
            const dy = (tip-1)*(1-i*.107);
            stroke(ctx,[[-3,-.24],[dx*.79,dy*.48],[dx,dy]],
                i%2 ? '#546e6690' : '#e4e7cd99', .32);
        }
        stroke(ctx,[[-4,.75],[.4,1.5],[4,.5]],'#8e9c8799',.43);
        stroke(ctx,[[5,-1],[7,-5],[10,-4.7]],'#fff1c6b3',.4);
        oval(ctx,10.97,-4.22,.4,.36,'#354c42');
        oval(ctx,11.09,-4.31,.12,.11,'#f5e8ba');
        ctx.restore();
    }
    function sailboat(c, x, y, seconds) {
        c.save(); c.translate(x,y+Math.sin(seconds*.8)*.5); c.rotate(Math.sin(seconds*.55)*.026);
        c.globalAlpha=.26;
        poly(c,[[-16,3],[13,3],[8,5],[-12,5]],'#7d8782');
        stroke(c,[[-7,7],[11,7]],'#d6c4ac',1.2);
        c.globalAlpha=.95;
        poly(c,[[-19,-2],[16,-3],[11,.8],[-12,1.2]],'#716e69');
        stroke(c,[[0,-2],[0,-28]],'#756e62',1);
        poly(c,[[-1,-27],[-2,-4],[-15,-5]],'#f0d9ad');
        poly(c,[[2,-23],[12,-5],[2,-5]],'#c68b71');
        // Seams, sheets and planking resolve as the camera comes near.
        for (let i=1;i<5;i++) {
            const y=-27+i*4.7;
            stroke(c,[[-1.2,y],[-1.2-i*2.6,y+.5]],i%2?'#b99f7a80':'#fff4d099',.17);
            if (i<4) stroke(c,[[2,y+3],[2.1+i*2.3,y+3.6]],'#94604c80',.16);
        }
        stroke(c,[[-1.6,-25.5],[-2.6,-5.2]],'#fff4d0a8',.3);
        stroke(c,[[0,-28],[15,-3]],'#6e685f',.16); stroke(c,[[0,-28],[-18,-2.2]],'#6e685f',.16);
        stroke(c,[[-18.4,-1.9],[15.4,-2.8]],'#c9b291',.38);
        for (const y of [-1.1,-.2]) stroke(c,[[-16,y],[12.6,y-.5]],'#5a585473',.16);
        c.restore();
    }


    // Vertical bounds include the full flapping cycle and the trailing birds.
    const flightBounds = {bamboo: [188, 227], sunset: [196, 224], alpine: [226, 267], sakura: [269, 350]};
    function flightShift(key, band) {
        if (!band) return 0;
        const [high, low] = flightBounds[key];
        return Math.min(band.bottom - low, Math.max(0, band.top - high));
    }

    // Use the same flight path for painting and predictive camera framing.
    export function leadBird(key, seconds, left, right, band) {
        const span = right-left+140;
        return {
            x: left-70 + (span*.38 + seconds*(key === 'sunset' ? 7 : 5.4)) % span,
            y: flightShift(key, band) + (key === 'alpine' ? 247 : 218) + Math.sin(seconds*.37)*3,
        };
    }
    export function boatAt(seconds, left, right) {
        return {x: left + (right-left) * (.85 + .025 * Math.sin(seconds*.085)), y: 390};
    }
    export function butterflyAt(i, seconds, left, right, band) {
        return {
            x: left + (right-left)*(.25+.14*i) + Math.sin(seconds * .18+i)*38,
            y: flightShift('sakura', band)+287+i*15+Math.cos(seconds*.42+i*1.2)*12,
        };
    }

    // Living water brings its own light, so the painted glints step back with it.
    function wildlife(c, key, seconds, left, right, band, glints = 1) {
        const breeze = settings[key];
        const waterline = waterlines[key];
        const random = generator(breeze.seed + 22);
        // Narrow brush strokes catch light on different crests as water passes.
        for (let i = 0; i < 46 && glints > 0; i++) {
            const x = 300 + random() * 800;
            const y = waterline + 3 + random() * (key === 'bamboo' ? 180 : 228);
            const phase = random() * TAU;
            const wave = Math.sin(seconds * .64 + phase);
            c.globalAlpha = glints * (.08 + .28 * (1 + wave) / 2);
            const width = 3 + (y-waterline) * .12;
            stroke(c, [[x + wave*3, y], [x+width*.45+wave*3,y-.7], [x+width+wave*3,y]], breeze.glint, 1.2);
        }
        c.globalAlpha = 1;
        if (key === 'sunset') {
            const {x, y} = boatAt(seconds, left, right);
            sailboat(c,x,y,seconds);
        }
        const shift = flightShift(key, band);
        if (key === 'sakura') {
            for (let i=0; i<4; i++) {
                const {x, y} = butterflyAt(i, seconds, left, right, band);
                const wing=2.3+Math.sin(seconds*4+i)*1.5;
                oval(c,x-wing,y-1,wing,2.7,'#cf8a77',.5);
                oval(c,x+wing,y-1,wing,2.7,'#edc08d',-.5);
                stroke(c,[[x,y-2],[x+1,y+3]],'#715c53',1);
                // Lower wings, veins, spots and antennae, too fine to see from the overview.
                for (const side of [-1,1]) {
                    const w=wing*side;
                    oval(c,x+w*.72+.5,y+1.5,wing*.7,1.6,side<0?'#d99a80':'#f0cfa0',-side*.35);
                    for (let k=-1;k<=1;k++) stroke(c,[[x+side*.3,y-.4],[x+w*1.75,y-1.2+k*1.3]],side<0?'#8d534773':'#b0794b73',.13);
                    oval(c,x+w*1.5,y-1.8,.3,.36,'#fff3d6'); oval(c,x+w*1.35,y+1.7,.24,.26,'#7a5147');
                    stroke(c,[[x,y-2],[x+side*.7,y-3.6],[x+side*1.3,y-4.1]],'#5e4b44',.15);
                    oval(c,x+side*1.35,y-4.15,.17,.17,'#5e4b44');
                }
                for (let k=0;k<4;k++) stroke(c,[[x-.2+k*.24,y-.6+k],[x+.55+k*.24,y-.75+k]],'#d8b99a',.16);
            }
        } else {
            if (key === 'bamboo') {
                const lead = leadBird(key, seconds, left, right, band);
                for (let i=0; i<3; i++) {
                    const y = shift+211 + Math.sin(seconds*.37+i*.9)*3 + 7*Math.abs(i-1);
                    heron(c,lead.x-i*27,y,.9-i*.14,seconds*1.38-i*1.1);
                }
                return;
            }
            const count = key === 'alpine' ? 5 : 3;
            for (let i=0; i<count; i++) {
                const x=leadBird(key, seconds, left, right, band).x - i*18;
                const y=shift+(key==='alpine'?240:211)+Math.sin(seconds*.37+i*.9)*3 + 7*Math.abs(i-1);
                const size=(i===0?1:.75)*(key==='alpine'?.7:1);
                const lift=(4+Math.sin(seconds*1.85+i*2)*3.9)*size;
                c.beginPath(); c.moveTo(x-9*size,y-lift);
                c.quadraticCurveTo(x-4*size,y-lift-2,x,y);
                c.quadraticCurveTo(x+4*size,y-lift-3,x+10*size,y-lift*.82);
                c.strokeStyle=breeze.ink; c.lineWidth=1.35*size; c.stroke();
                oval(c,x+.5,y,2.4*size,.8*size,breeze.ink);
                // A pale breast and a bill for the camera to find.
                oval(c,x+.7,y+.25*size,1.5*size,.36*size,'#f3e6d59c');
                oval(c,x+2.8*size,y-.3*size,.75*size,.6*size,breeze.ink);
                poly(c,[[x+3.4*size,y-.5*size],[x+4.7*size,y-.2*size],[x+3.4*size,y]],'#d9a86c');
            }
        }
    }


export {W, H, settings, nearShore, waterlines, sunColumn, viewport, scene as paintWorldPreview, wildlife};
