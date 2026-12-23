export const vertex = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0, 1); }`;

// Water that gathers at a stone lip, falls in threads, breaks white at the foot and calms down
// in a pool before the next step. The painted banks lie under and over it.
export const fragment = `#version 300 es
precision highp float;
out vec4 color;
uniform vec3 view;                       // the painting's corner on the canvas, and its scale
uniform vec4 art;                        // the painted part of the banks: corner and size
uniform sampler2D under, over;           // ground beneath the water, stones and plants above it
uniform float time, height;
uniform vec3 course[11];                 // height, middle, half width
uniform vec4 steps[3];                   // lip, foot, middle, half width

float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*noise(p)+.28*noise(p*2.1+3.7)+.15*noise(p*4.3+9.1)+.07*noise(p*8.7+1.3);}
vec2 bed(float y){vec2 r=course[0].yz;for(int i=0;i<10;i++){float t=clamp((y-course[i].x)/(course[i+1].x-course[i].x),0.,1.);r=mix(r,course[i+1].yz,t*t*(3.-2.*t));}return r;}
// Ledges are broken stone, so each lip and foot has its own outline.
float lipAt(int i,float x){float k=(steps[i].x-560.)/200.;return steps[i].x+(noise(vec2(x*.09/k,float(i)*7.))-.5)*9.*k+(noise(vec2(x*.4,float(i)))-.5)*1.6;}
float footAt(int i,float x){float k=(steps[i].y-560.)/200.;return steps[i].y+(noise(vec2(x*.07/k,float(i)*5.+2.))-.5)*7.*k;}
vec4 river(vec2 p){
    float k=(p.y-560.)/200.;vec2 b=bed(p.y);
    float u=(p.x-b.x)/b.y,ragged=(fbm(vec2(p.y*.11,sign(u)*3.))-.5)*.26;
    float side=(1.-abs(u)+ragged)*b.y;
    float a=smoothstep(0.,1.6,side)*smoothstep(616.,634.,p.y+6.*(noise(vec2(p.x*.12,time*.3))-.5));
    if(a<=0.)return vec4(0);
    vec3 c=vec3(0);float fall=-1.,near=1e3,lipd=1e3;int which=0;
    for(int i=0;i<3;i++){float l=lipAt(i,p.x),f=footAt(i,p.x);
    if(p.y>=l&&p.y<f){fall=(p.y-l)/(f-l);which=i;}
    if(p.y>=f)near=min(near,(p.y-f)/k);
    if(p.y<l)lipd=min(lipd,(l-p.y)/k);}
    vec3 deep=vec3(.335,.560,.540),mid=vec3(.480,.705,.665),pale=vec3(.70,.875,.82),foam=vec3(.945,.985,.94);
    if(fall>=0.){
    float q=((steps[which].x+steps[which].y)*.5-560.)/200.,h=(steps[which].y-steps[which].x)/q,x=(p.x-steps[which].z)/q*(1.-.05*fall)+float(which)*31.+90.;
    float drop=pow(fall,.72)*h;                       // water gathers speed as it falls
    float thread=fbm(vec2(x*.17,float(which)*3.));    // thick curtains and thin places
    float sway=(noise(vec2(x*.1,time*.35))-.5)*1.6*fall;
    float s1=fbm(vec2((x+sway)*.62,drop*.034-time*1.25)),s2=noise(vec2((x+sway)*1.9,drop*.055-time*2.02));
    float body=smoothstep(.22,.52,thread+.16*(s1-.5));
    float streak=smoothstep(.36,.74,s1*.72+s2*.30);
    vec3 rock=mix(vec3(.25,.36,.34),vec3(.40,.47,.42),noise(vec2(x*.35,p.y*.4)));
    vec3 sheet=mix(mix(deep,mid,.55),pale,.30+.55*streak);
    sheet=mix(sheet,foam,streak*smoothstep(.05,.75,fall)*.85);
    c=mix(rock,sheet,.28+.72*body);
    c=mix(c,mix(mid,pale,.55),smoothstep(.16,0.,fall)*.8);            // smooth glass over the lip
    float spray=smoothstep(.62,1.,fall+.22*(s2-.5));
    c=mix(c,foam,spray*(.35+.65*body)*.82);
    c*=1.-.20*smoothstep(.75,1.,abs(u));
    } else {
    // Pools: long ripples drift to the next lip, and foam rides on them.
    float row=22.*log(k*4.)+p.y*.06,px=(p.x-b.x)/k;
    float r=fbm(vec2(px*.055+.3*sin(time*.23),row*.9-time*.34));
    float fine=noise(vec2(px*.16,row*2.6-time*.8));
    c=mix(deep,mid,clamp(.18+r*1.05-.12*k,0.,1.));
    c=mix(c,pale,smoothstep(.56,.74,r*.75+fine*.27)*.55);
    c=mix(c,deep*.82,smoothstep(7.,0.,side/k)*.42);
    float churn=fbm(vec2(px*.17,row*.42-time*.75)+vec2(noise(vec2(time*.6,p.x*.05)),0.));
    float reach=near<900.?exp(-near/7.5):0.;
    c=mix(c,foam,smoothstep(.72-.62*reach,.86-.40*reach,churn+.30*reach)*min(1.,reach*2.2+.10*exp(-near/26.)));
    c=mix(c,foam,.75*smoothstep(3.6,0.,near));
    float pull=exp(-lipd/5.);
    c=mix(c,mix(mid,pale,.5+.5*noise(vec2(px*.5,row*.35-time*1.6))),pull*.7);
    if(p.y<640.)c=mix(c,vec3(.525,.745,.70),smoothstep(642.,624.,p.y));
    }
    float mistd=fall>=0.?(1.-fall)*30.:near;
    c=mix(c,vec3(.93,.975,.94),.26*exp(-mistd/11.)*(.55+.9*fbm(vec2(p.x*.03+time*.05,p.y*.05-time*.09))));
    c+=(hash(floor(gl_FragCoord.xy*.7))-.5)*.035;
    return vec4(c*a,a);
}
vec4 layered(vec4 below, vec4 above) { return above + below * (1. - above.a); }
void main() {
    vec2 p = (vec2(gl_FragCoord.x, height - gl_FragCoord.y) - view.xy) / view.z;
    vec2 at = (p - art.xy) / art.zw;
    bool painted = all(greaterThan(at, vec2(0))) && all(lessThan(at, vec2(1)));
    vec4 c = painted ? texture(under, at) : vec4(0);
    c = layered(c, river(p));
    if (painted) c = layered(c, texture(over, at));
    color = c;
}`;
