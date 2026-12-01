const vertex = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = position * vec2(0.5, -0.5) + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const fragment = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 uv;
uniform float phase;
uniform float aspect;
uniform float night;

vec2 hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 19.19);
  return fract((q.xx + q.yz) * q.zy);
}

float caustic(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  float near = 8.0, next = 8.0;
  for (int y = -1; y <= 1; ++y) {
    for (int x = -1; x <= 1; ++x) {
      vec2 offset = vec2(float(x), float(y));
      vec2 seed = hash(cell + offset) * 6.2831853;
      vec2 d = offset + 0.5 + 0.29 * sin(seed + phase) - f;
      float r = dot(d, d);
      next = min(next, max(near, r));
      near = min(near, r);
    }
  }
  // The nearest pair of wave cells focuses light along their shared edge.
  float edge = sqrt(next) - sqrt(near);
  return 0.62 * (1.0 - smoothstep(0.01, 0.12, edge))
       + 0.38 * (1.0 - smoothstep(0.0, 0.045, edge));
}

void main() {
  float y = uv.y;
  vec2 p = vec2(uv.x * aspect, y);
  vec2 drift = vec2(sin(phase), cos(phase));
  float shafts = 0.0;
  for (int i = 0; i < 6; ++i) {
    float k = float(i);
    float angle = -0.15 + k * 0.125;
    float center = 0.12 + k * 0.066 + (0.25 + y) * angle
                 + 0.018 * sin(phase + k * 2.4);
    float width = (0.019 + 0.025 * y) * (1.0 + 0.27 * cos(k * 2.7));
    float d = (uv.x - center) / width;
    shafts += exp(-d * d) * (0.74 + 0.26 * cos(k * 2.4 + phase));
  }
  shafts *= exp(-3.1 * y);

  float surface = 0.0, sand = 0.0;
  if (y < 0.31) {
    vec2 wave = vec2(p.x / (1.0 + y * 1.35), y * (2.5 - y * 2.4));
    wave += 0.025 * sin(vec2(8.0 * y, 13.0 * p.x) + phase);
    surface = caustic(wave * 11.0 + drift * 0.35)
            * (1.0 - smoothstep(0.012, 0.31, y));
    surface *= 0.44 + 0.56 * exp(-2.2 * abs(uv.x - 0.32 - 0.04 * drift.x));
  }
  if (y > 0.79) {
    vec2 floorUV = vec2((p.x - 0.5 * aspect) / (1.0 + (y - 0.79) * 2.3),
                        (y - 0.8) * (2.6 - y));
    floorUV += 0.016 * sin(vec2(13.0 * y, 11.0 * p.x) - phase);
    vec2 pool = (uv - vec2(0.46 + 0.04 * drift.x, 0.895)) * vec2(3.0, 12.0);
    sand = caustic(floorUV * 7.5 + 12.0 + drift * 0.27)
         * smoothstep(0.79, 0.88, y) * exp(-dot(pool, pool));
  }

  vec2 plume = (uv - vec2(0.40, 0.43) - 0.09 * drift) * vec2(2.1, 2.8);
  vec2 halo = (uv - vec2(0.77, 0.66) + 0.07 * drift.yx) * vec2(3.4, 4.0);
  float glow = exp(-dot(plume, plume));
  vec3 day = vec3(1.0, 0.87, 0.57) * (0.23 * shafts + 0.11 * sand)
           + vec3(0.47, 0.95, 0.84) * (0.24 * surface + 0.057 * glow);
  vec3 dusk = vec3(0.29, 0.78, 1.0) * (0.046 * shafts + 0.075 * surface + 0.033 * glow)
            + vec3(0.64, 0.39, 1.0) * (0.043 * exp(-dot(halo, halo)) + 0.038 * sand);
  vec3 light = mix(day, dusk, night);
  gl_FragColor = vec4(light, max(light.r, max(light.g, light.b)));
}`;

function link(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

export class Lighting {
  private readonly state?: {
    gl: WebGLRenderingContext;
    phase: WebGLUniformLocation | null;
    aspect: WebGLUniformLocation | null;
    night: WebGLUniformLocation | null;
  };

  constructor(private readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', { antialias: false, depth: false });
    if (!gl) return;
    const program = link(gl);
    if (!program) return;
    const triangle = gl.createBuffer();
    if (!triangle) {
      gl.deleteProgram(program);
      return;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    this.state = {
      gl,
      phase: gl.getUniformLocation(program, 'phase'),
      aspect: gl.getUniformLocation(program, 'aspect'),
      night: gl.getUniformLocation(program, 'night'),
    };
  }

  /** Draw using the tank's elapsed time in seconds. */
  draw(time: number, night: boolean): void {
    if (!this.state || this.state.gl.isContextLost()) return;
    const { canvas } = this;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(1, 720 / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const { gl, phase, aspect, night: nightUniform } = this.state;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform1f(phase, (time * 0.32) % (2 * Math.PI));
    gl.uniform1f(aspect, width / height);
    gl.uniform1f(nightUniform, night ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
