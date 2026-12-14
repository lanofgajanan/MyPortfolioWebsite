import * as T from 'three';

// Resolve the supersampled city at display resolution. The page cutouts use
// premultiplied coverage, so sharpen only fully opaque neighborhoods.
export function cityRenderer(renderer,quality){
  const gl=renderer.getContext();
  const maxSide=Math.min(renderer.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  const target=new T.WebGLRenderTarget(1,1,{
    colorSpace:T.SRGBColorSpace,
    samples:Math.min(quality.msaaSamples,renderer.capabilities.maxSamples || 0)
  });
  const pixel=new T.Vector2();
  const material=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,blending:T.NoBlending,
    uniforms:{city:{value:target.texture},pixel:{value:pixel},strength:{value:quality.sharpen}},
    vertexShader:`
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      varying vec2 vUv;
      uniform sampler2D city;
      uniform vec2 pixel;
      uniform float strength;
      void main(){
        vec4 c=texture2D(city,vUv);
        vec4 n=texture2D(city,vUv+vec2(0.,pixel.y));
        vec4 s=texture2D(city,vUv-vec2(0.,pixel.y));
        vec4 e=texture2D(city,vUv+vec2(pixel.x,0.));
        vec4 w=texture2D(city,vUv-vec2(pixel.x,0.));
        float opaque=step(.999,min(c.a,min(min(n.a,s.a),min(e.a,w.a))));
        vec3 detail=c.rgb-(n.rgb+s.rgb+e.rgb+w.rgb)*.25;
        gl_FragColor=vec4(clamp(c.rgb+strength*opaque*detail,0.,1.),c.a);
        #include <colorspace_fragment>
        gl_FragColor.rgb=min(gl_FragColor.rgb,vec3(c.a));
      }`
  });
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),material);
  screen.frustumCulled=false;
  const camera2D=new T.Camera();
  return {
    resize(width,height){
      const limit=Math.min(Math.sqrt(quality.maxRenderPixels/(width*height)),maxSide/Math.max(width,height));
      const density=Math.min(devicePixelRatio,quality.pixelRatioLimit,limit);
      renderer.setDrawingBufferSize(width,height,density);
      const scale=Math.min(density*quality.ssaaScale,limit);
      target.setSize(Math.max(1,Math.floor(width*scale)),Math.max(1,Math.floor(height*scale)));
      pixel.set(1/renderer.domElement.width,1/renderer.domElement.height);
    },
    draw(scene,camera){
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      renderer.setRenderTarget(null);
      renderer.render(screen,camera2D);
    }
  };
}
