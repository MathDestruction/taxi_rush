import {
  FramebufferTexture,
  LinearFilter,
  ShaderMaterial,
  Vector3,
} from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

// Copy the antialiased canvas only during thrust. Both the captured pixels
// and this pass are in display space. The DOM instruments are never sampled.
export function boostBlur(renderer) {
  const source = { value: null };
  const intensity = { value: 0 };
  const taxi = { value: new Vector3() };
  const quad = new FullScreenQuad(
    new ShaderMaterial({
      uniforms: { source, intensity, taxi },
      depthTest: false,
      depthWrite: false,
      vertexShader: `
      varying vec2 coord;
      void main() {
        coord = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
      fragmentShader: `
      varying vec2 coord;
      uniform sampler2D source;
      uniform float intensity;
      uniform vec3 taxi;
      void main() {
        vec2 ray = coord - vec2(0.5, 0.56);
        float edge = smoothstep(0.20, 0.53, length(ray));
        // Keep the minibus sharp even when the follow camera trails a turn.
        vec2 local = abs(coord-taxi.xy) / vec2(taxi.z, 0.20);
        float clear = smoothstep(0.86, 1.16, max(local.x, local.y));
        vec2 trail = ray * (0.15 * edge * clear * intensity);
        vec4 color = texture2D(source, coord);
        if (dot(trail,trail) > 0.000001) {
          for(int i=1;i<12;i++) {
            color += texture2D(source, coord - trail * (float(i)/11.0));
          }
          color /= 12.;
        }
        gl_FragColor = color;
      }`,
    }),
  );

  return (camera, body, strength) => {
    if (strength < 0.02) return;
    const { width, height } = renderer.domElement;
    const image = source.value?.image;
    if (image?.width !== width || image.height !== height) {
      source.value?.dispose();
      source.value = new FramebufferTexture(width, height);
      source.value.minFilter = source.value.magFilter = LinearFilter;
    }
    const centre = taxi.value.set(0, 1.15, 2.3).applyMatrix4(body.matrixWorld);
    const depth = -centre.applyMatrix4(camera.matrixWorldInverse).z;
    centre.applyMatrix4(camera.projectionMatrix);
    centre.set(
      0.5 + 0.5 * centre.x,
      0.5 + 0.5 * centre.y,
      (0.78 * camera.projectionMatrix.elements[0]) / depth,
    );
    intensity.value = strength;
    renderer.copyFramebufferToTexture(source.value);
    quad.render(renderer);
  };
}
