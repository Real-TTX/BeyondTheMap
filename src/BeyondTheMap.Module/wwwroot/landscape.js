'use strict';
// A single orthographic scene behind the separately drawn, y-sorted sprites.
// Keep the camera and the wave in world units so collisions never move with the lighting.
class Landscape {
    constructor(canvas,images) {
        this.canvas=canvas; this.images=images;
        const T=window.Plate3D;
        const gl=T && location.protocol!=='file:' && canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});
        if(!gl)return;
        try{
            this.renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:false});
            this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);
            this.camera.position.z=2;
            this.scene=new T.Scene();
            this.textures=new Map();
            const uni={};
            for(const k of ['art','before','clock','realm','area','scroll','radius','px','py'])uni[k]={value:0};
            this.u=uni;
            const material=new T.ShaderMaterial({
                uniforms:uni,
                vertexShader:`
                varying vec2 st;
                void main() {
                    st=uv;
                    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
                }`,
                fragmentShader:`
                uniform sampler2D art,before;
                uniform float clock,realm,area,scroll,radius,px,py;
                varying vec2 st;
                vec3 tint(vec3 rgb,float echo){
                    if (area==2. || area==3. || area==4.) {
                        vec3 blue=vec3(rgb.b*.55+rgb.r*.36,rgb.g*.91+rgb.r*.10,rgb.r*.69+rgb.b*.98);
                        return mix(rgb,blue,echo*.83);
                    }
                    return rgb;
                }
                void main(){
                    vec2 uv=st;
                    if(area==2.||area==3.)uv.x=uv.x*.88+.12*scroll;
                    vec2 at=vec2(uv.x,1.-uv.y);
                    vec3 col=texture2D(art,uv).rgb;
                    float water=0.;
                    if(area==0. && (at.x>.64 || at.y>.72 || (at.x>.39 && at.x<.56 && at.y<.37)))water=1.;
                    if(area==2. && at.y>.875)water=1.;
                    if(water>.5 && col.b>col.r+.08 && col.g>col.r+.085){
                        float w=sin(uv.y*410.+clock*2.7+sin(uv.x*38.+clock*.98));
                        float a=sin(uv.x*197.+clock*1.4+sin(uv.y*101.+clock));
                        col+=vec3(.11,.18,.16)*smoothstep(1.37,1.96,w+a);
                    }
                    col=tint(col,realm);
                    if(area<2.){
                        // Moving canopy shade and light through high openings.
                        float canopy=.5+.24*sin(at.y*17.+clock*.43+sin(at.x*14.))
                                      +.26*sin(at.x*22.+clock*.37+sin(at.y*28.+clock*.29));
                        float shade=smoothstep(.15,.83,canopy);
                        float beam=sin((at.x+.32*at.y)*31.+clock*.15)+.37*sin((at.x+.32*at.y)*79.-clock*.27);
                        vec3 shaft=mix(vec3(.092,.066,.027),vec3(.025,.051,.098),realm);
                        col+=shaft*(.35+smoothstep(.46,1.28,beam))*(1.-at.y)*shade;
                        col*=.94+.07*shade;
                    }
                    vec2 corners=(st-.5)*vec2(1.09,.92);
                    col*=1.-.19*smoothstep(.34,.72,length(corners));
                    if(radius<1600.){
                        float d=distance(vec2(st.x*1280.,(1.-st.y)*720.),vec2(px,py))-radius;
                        if(d>-18.){
                            vec3 old=tint(texture2D(before,uv).rgb,1.-realm);
                            col=mix(col,old,smoothstep(-18.,13.,d));
                            vec3 edge=mix(vec3(1.,.75,.31),vec3(.27,.87,1.),realm);
                            col+=edge*(.5*(1.-smoothstep(0.,55.,abs(d)))+.35*(1.-smoothstep(0.,6.,abs(d))));
                        }
                    }
                    gl_FragColor=vec4(col,1.);
                }`
            });
            this.scene.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
            this.ready=true;
            canvas.addEventListener('webglcontextlost',()=>{this.ready=false;canvas.hidden=true;});
        }catch{this.ready=false;canvas.hidden=true}
    }
    tex(id){
        if(!this.textures.has(id)){
            const tex=new Plate3D.Texture(this.images[id]);
            tex.generateMipmaps=false;tex.minFilter=Plate3D.LinearFilter;tex.needsUpdate=true;
            this.textures.set(id,tex);
        }
        return this.textures.get(id);
    }
    draw(c,g,t,shift){
        const {room,echo}=g.s;
        const dual=room==='forest'||room==='village';
        const now=dual?g.scene:room,old=dual?room+(echo?'':'-e'):room;
        const scroll=g.side?g.camera/(g.width-1280):0;
        if(!this.images[now]?.naturalWidth || !this.images[old]?.naturalWidth){
            c.fillStyle='#111832';c.fillRect(0,0,1280,720);return;
        }
        if(this.ready){
            const u=this.u;
            u.art.value=this.tex(now);u.before.value=this.tex(old);u.clock.value=t;
            u.realm.value=Number(echo);u.area.value=['village','forest','well','mill','boss'].indexOf(room);
            u.scroll.value=scroll;u.radius.value=shift?.radius??1700;u.px.value=shift?.x||0;u.py.value=shift?.y||0;
            this.renderer.render(this.scene,this.camera);
        }else{
            const layer=(id,blue)=>{
                const pic=this.images[id];
                const w=pic.naturalWidth;
                const crop=g.side?w*.12:0;
                c.drawImage(pic,crop*scroll,0,w-crop,pic.naturalHeight,0,0,1280,720);
                if(!dual && blue){c.fillStyle='#3917b556';c.fillRect(0,0,1280,720)}
            };
            if(shift){
                layer(old,!echo);c.save();c.beginPath();c.arc(shift.x,shift.y,shift.radius,0,Math.PI*2);c.clip();
            }
            layer(now,echo);
            if(shift)c.restore();
        }
    }
}
