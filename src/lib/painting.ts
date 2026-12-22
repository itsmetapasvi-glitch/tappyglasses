import gsap from "gsap"

/* A painting drawn in WebGL, so the water can move and a tap can ripple through it.
   Wave maths adapted from the Ripple component in Canvas UI (canvasui.dev). */

/** What part of the picture fills the screen: centre x and y, and visible width, all as fractions. */
export type View = { x: number; y: number; w: number }

export type Picture = {
  src: string
  /** Foreground that must stay still while the water moves: left, top, right, bottom */
  still: [number, number, number, number]
}

export const ASPECT = 2000 / 1125
const WAVES = 8

const VERT = `#version 300 es
layout(location = 0) in vec2 at; out vec2 uv;
void main(){ uv = vec2(at.x * 0.5 + 0.5, 0.5 - at.y * 0.5); gl_Position = vec4(at, 0.0, 1.0); }`

const FRAG = `#version 300 es
precision highp float;
in vec2 uv; out vec4 color;
uniform sampler2D a, b;
uniform vec4 stillA, stillB, waves[${WAVES}];
uniform vec3 view; uniform vec2 size;
uniform float blend, time, dim, glow, scale;

float box(vec2 p, vec4 r){
  vec2 s = smoothstep(r.xy - 0.03, r.xy + 0.02, p) * smoothstep(r.zw + 0.03, r.zw - 0.02, p);
  return s.x * s.y;
}
vec3 look(sampler2D t, vec2 p, vec4 still){
  float water = smoothstep(0.652, 0.7, p.y) * (1.0 - box(p, still));
  float near = clamp((p.y - 0.65) / 0.35, 0.0, 1.0);
  p.x += water * mix(0.0006, 0.0021, near) * sin(p.y * mix(420.0, 190.0, near) + time * 1.15 + 1.6 * sin(p.y * 43.0 + time * 0.5));
  // Above the picture, let its sky carry on
  float over = max(-p.y, 0.0);
  vec3 c = texture(t, vec2(p.x, abs(p.y))).rgb;
  return mix(c, vec3(0.392, 0.427, 0.647), smoothstep(0.0, 0.2, over));
}
vec3 art(vec2 s){
  vec2 p = vec2(view.x + (s.x - 0.5) * view.z, view.y + (s.y - 0.5) * view.z * ${ASPECT.toFixed(5)} * size.y / size.x);
  p = vec2(clamp(p.x, 0.001, 0.999), min(p.y, 0.999));
  vec3 c = blend < 0.999 ? look(a, p, stillA) : vec3(0.0);
  if (blend > 0.001) c = mix(c, look(b, p, stillB), blend);
  // The strip on the arm
  vec2 d = (p - vec2(0.7675, 0.7375)) * vec2(${ASPECT.toFixed(5)}, 1.0);
  c += glow * (1.0 - blend) * vec3(0.45, 0.86, 1.0) * (0.85 * exp(-pow(d.x / 0.03, 2.0) - pow(d.y / 0.0065, 2.0)) + 0.3 * exp(-dot(d, d) / 0.0035));
  return c;
}
void main(){
  vec2 px = uv * size, bend = vec2(0.0);
  float length_ = 104.0 * scale, k = 6.2831853 / length_, w2 = length_ * length_;
  for (int i = 0; i < ${WAVES}; i++) {
    vec4 w = waves[i];
    if (w.w <= 0.0) continue;
    vec2 v = px - w.xy;
    float r = length(v), front = 230.0 * scale * w.z, s = r - front;
    float e = exp(-s * s / w2) * exp(-0.95 * w.z) * w.w * smoothstep(0.0, 0.45, w.z) * inversesqrt(1.0 + front / length_ * 0.2);
    if (e < 0.0015) continue;
    bend += v / max(r, 1.0) * (k * cos(s * k) - 2.0 * s / w2 * sin(s * k)) * e * length_ * 0.16 * smoothstep(0.0, length_ * 0.9, r);
  }
  vec2 o = bend * 30.0 * scale / size;
  vec3 c = art(uv + o);
  if (dot(bend, bend) > 1e-5) { c.r = art(uv + o * 1.14).r; c.b = art(uv + o * 0.86).b; }
  float g = dot(bend, vec2(-0.55, -0.8));
  c += pow(clamp(g * 2.2, 0.0, 1.0), 2.0) * 0.3;
  c *= 1.0 - pow(clamp(-g * 1.6, 0.0, 1.0), 2.0) * 0.12;
  c = mix(c, c * vec3(0.24, 0.27, 0.4), dim);
  color = vec4(c, 1.0);
}`

export class Painting {
  readonly view: View = { x: 0.5, y: 0.5, w: 1 }
  /** Animate these freely; the next frame picks them up. */
  readonly state = { blend: 0, dim: 0, glow: 0 }
  moving = true

  private canvas: HTMLCanvasElement
  private pictures: Picture[]
  private images: HTMLImageElement[]
  private gl: WebGL2RenderingContext
  private program: WebGLProgram
  private at: Record<string, WebGLUniformLocation | null> = {}
  private textures: (WebGLTexture | null)[]
  private from = 0
  private to = 0
  private waves: { x: number; y: number; age: number; power: number }[] = []
  private data = new Float32Array(WAVES * 4)
  private time = 0
  private seen = false
  private ready = false
  private watch: IntersectionObserver
  private fade?: gsap.core.Tween

  constructor(canvas: HTMLCanvasElement, pictures: Picture[], images: HTMLImageElement[]) {
    this.canvas = canvas
    this.pictures = pictures
    this.images = images
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false })
    if (!gl) throw new Error("WebGL is not available")
    this.gl = gl
    const program = gl.createProgram()!
    for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, text)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "Shader failed")
    this.program = program
    for (const name of ["a", "b", "stillA", "stillB", "waves", "view", "size", "blend", "time", "dim", "glow", "scale"])
      this.at[name] = gl.getUniformLocation(program, name)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    this.textures = pictures.map(() => null)
    images.forEach((img, i) => {
      const load = () => this.upload(i)
      if (img.complete && img.naturalWidth) load()
      else img.addEventListener("load", load, { once: true })
    })
    this.watch = new IntersectionObserver(([e]) => (this.seen = e.isIntersecting), { rootMargin: "10%" })
    this.watch.observe(canvas)
    gsap.ticker.add(this.frame)
  }

  private upload(i: number) {
    const gl = this.gl
    if (gl.isContextLost()) return
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.images[i])
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    this.textures[i] = texture
  }

  /** Hold two pictures and let `state.blend` move between them. */
  pair(from: number, to: number) {
    this.from = from
    this.to = to
  }

  /** Cross-fade to a picture. Anything that is the same in both seems to stay put. */
  show(i: number, seconds = 0.7) {
    if (i === this.to && this.state.blend > 0) return
    this.fade?.kill()
    if (this.state.blend > 0.5) this.from = this.to
    if (i === this.from && this.state.blend <= 0.5) {
      this.to = i
      this.state.blend = 0
      return
    }
    this.to = i
    this.state.blend = 0
    this.fade = gsap.to(this.state, { blend: 1, duration: seconds, ease: "power2.inOut" })
  }

  /** Drop a pebble. Coordinates are in the window. */
  splash(clientX: number, clientY: number, power = 1) {
    if (!this.moving) return
    const box = this.canvas.getBoundingClientRect()
    if (clientY < box.top || clientY > box.bottom) return
    const x = clientX - box.left
    const y = clientY - box.top
    // Quick repeats feed one ring instead of piling up
    if (this.waves.some((w) => w.age < 0.35 && Math.hypot(w.x - x, w.y - y) < 160)) return
    if (this.waves.length >= WAVES) this.waves.shift()
    this.waves.push({ x, y, age: 0, power: power * 0.55 })
  }

  /** Keep a view inside the picture's bottom and sides. */
  fit(view: View): View {
    const tall = (view.w * ASPECT * this.canvas.clientHeight) / Math.max(this.canvas.clientWidth, 1)
    return {
      w: view.w,
      x: Math.min(Math.max(view.x, view.w / 2), 1 - view.w / 2),
      y: tall > 1 ? 1 - tall / 2 : Math.min(Math.max(view.y, tall / 2), 1 - tall / 2),
    }
  }

  /** The widest view that still fills the frame. */
  get widest() {
    return Math.min(1, this.canvas.clientWidth / Math.max(this.canvas.clientHeight, 1) / ASPECT)
  }

  /** Where a point in the picture sits, in pixels from the canvas corner. */
  locate(u: number, v: number) {
    const { clientWidth: w, clientHeight: h } = this.canvas
    return {
      x: ((u - this.view.x) / this.view.w + 0.5) * w,
      y: ((v - this.view.y) / ((this.view.w * ASPECT * h) / w) + 0.5) * h,
    }
  }

  private frame = (_: number, delta: number) => {
    const { gl, canvas, at } = this
    const a = this.textures[this.from]
    const b = this.textures[this.to] ?? a
    if (!this.seen || !a || gl.isContextLost()) return
    const dt = Math.min(delta / 1000, 1 / 30)
    if (this.moving) this.time += dt
    this.waves = this.waves.filter((w) => (w.age += dt) < 5)

    const scale = Math.min(devicePixelRatio, 1.75)
    const w = Math.round(canvas.clientWidth * scale)
    const h = Math.round(canvas.clientHeight * scale)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    this.data.fill(0)
    this.waves.forEach((v, i) => this.data.set([v.x * scale, v.y * scale, v.age, v.power], i * 4))
    gl.viewport(0, 0, w, h)
    gl.useProgram(this.program)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, a)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, b)
    gl.uniform1i(at.a, 0)
    gl.uniform1i(at.b, 1)
    gl.uniform4fv(at.stillA, this.pictures[this.from].still)
    gl.uniform4fv(at.stillB, this.pictures[this.to].still)
    gl.uniform4fv(at.waves, this.data)
    gl.uniform3f(at.view, this.view.x, this.view.y, this.view.w)
    gl.uniform2f(at.size, w, h)
    gl.uniform1f(at.blend, this.state.blend)
    gl.uniform1f(at.time, this.time)
    gl.uniform1f(at.dim, this.state.dim)
    gl.uniform1f(at.glow, this.state.glow)
    gl.uniform1f(at.scale, scale)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    if (!this.ready) {
      this.ready = true
      canvas.dataset.ready = ""
    }
  }

  destroy() {
    gsap.ticker.remove(this.frame)
    this.fade?.kill()
    this.watch.disconnect()
    for (const t of this.textures) this.gl.deleteTexture(t)
    this.gl.deleteProgram(this.program)
    delete this.canvas.dataset.ready
  }
}
