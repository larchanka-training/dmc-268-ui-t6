import { useEffect, useRef } from 'react'

import {
  BASE_GLASS_UNIFORMS,
  GLASS_TEXT_RADIUS,
  HERO_GLASS_INTRO_MS,
  HERO_GLASS_VERT,
  buildHeroGlassFragmentShader,
  compileGlassShader,
} from '../../../src/shared/lib/heroGlassShader'
import { useReducedMotion } from '../lib/useReducedMotion'
import styles from './HeroGlass.module.css'

const FRAG = buildHeroGlassFragmentShader()

/**
 * Фон Hero: диагональные стеклянные полосы, за которыми перетекает свет (WebGL, один шейдер).
 * `textSelector` — блок заголовка, под которым свет должен оставаться приглушённым.
 */
export function HeroGlass({ textSelector }: { textSelector: string }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    // Канвас новый на каждый запуск эффекта: очистка теряет WebGL-контекст насовсем, а StrictMode в dev
    // запускает эффект дважды, и общий канвас оставался с потерянным контекстом (белый hero).
    const wrap = wrapRef.current
    if (!wrap) return
    const canvas = document.createElement('canvas')
    canvas.className = styles.canvas ?? ''
    wrap.appendChild(canvas)
    const gl = canvas.getContext('webgl', {
      antialias: false,
      alpha: false,
      powerPreference: 'low-power',
    })
    if (!gl) {
      canvas.remove()
      return
    }

    const vert = compileGlassShader(gl, gl.VERTEX_SHADER, HERO_GLASS_VERT)
    const frag = compileGlassShader(gl, gl.FRAGMENT_SHADER, FRAG)
    const program = gl.createProgram()
    if (!vert || !frag) {
      canvas.remove()
      return
    }
    gl.attachShader(program, vert)
    gl.attachShader(program, frag)
    gl.linkProgram(program)

    const coarse = window.matchMedia('(pointer: coarse)').matches
    // Разрешение рендера относительно CSS px. На телефоне 1x (зерно это скрывает), чтобы скролл был
    // плавным; если кадры идут медленно, оно снижается дальше.
    let scale = coarse ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)
    const target = { x: 0, y: 0 }
    const mouse = { x: 0, y: 0 }
    let visible = true
    let raf = 0
    let elapsed = 0
    let uniforms: (WebGLUniformLocation | null)[] | null = null

    // Компиляция шейдера на телефоне может занять время. С KHR_parallel_shader_compile браузер делает её
    // вне главного потока, а мы просто ждём — анимация заголовка, идущая в это же время, не дёргается.
    const parallel = gl.getExtension('KHR_parallel_shader_compile')
    const ready = () => {
      if (uniforms) return true
      if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) return false
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false
      gl.useProgram(program)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
      const position = gl.getAttribLocation(program, 'p')
      gl.enableVertexAttribArray(position)
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
      uniforms = BASE_GLASS_UNIFORMS.map((name) => gl.getUniformLocation(program, name))
      return true
    }
    let last = 0
    let slow = 0

    const draw = (ms: number) => {
      if (!uniforms) return
      const [uRes, uScale, uTime, uMouse, uIntro, uMobile, uText] = uniforms
      const width = Math.round(canvas.clientWidth * scale)
      const height = Math.round(canvas.clientHeight * scale)
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        gl.viewport(0, 0, width, height)
      }

      // Положение блока заголовка внутри канваса: приглушённая зона следует за реальной вёрсткой
      const box = canvas.getBoundingClientRect()
      // (объединение его детей: сам блок — контейнер во всю ширину)
      const rects = Array.from(document.querySelector(textSelector)?.children ?? [], (child) =>
        child.getBoundingClientRect(),
      )
      if (rects.length > 0) {
        const left = Math.min(...rects.map((rect) => rect.left))
        const right = Math.max(...rects.map((rect) => rect.right))
        const top = Math.min(...rects.map((rect) => rect.top))
        const bottom = Math.max(...rects.map((rect) => rect.bottom))
        gl.uniform4f(
          uText ?? null,
          (left + right) / 2 - box.left,
          (top + bottom) / 2 - box.top,
          (right - left) * GLASS_TEXT_RADIUS.x,
          (bottom - top) * GLASS_TEXT_RADIUS.y,
        )
      }

      const progress = reduced ? 1 : Math.min(elapsed / HERO_GLASS_INTRO_MS, 1)
      gl.uniform2f(uRes ?? null, width, height)
      gl.uniform1f(uScale ?? null, scale)
      gl.uniform1f(uTime ?? null, ms / 1000 + 30)
      gl.uniform2f(uMouse ?? null, mouse.x, mouse.y)
      gl.uniform1f(uIntro ?? null, 1 - (1 - progress) ** 2.4)
      gl.uniform1f(uMobile ?? null, canvas.clientWidth <= 640 ? 1 : 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const frame = (ms: number) => {
      if (!ready()) {
        last = ms
        raf = requestAnimationFrame(frame)
        return
      }
      elapsed += Math.min(ms - last, 100)
      // Свет догоняет курсор медленно (~0,9 с): перетекает, а не прыгает
      const ease = 1 - Math.exp(-Math.min(ms - last, 100) / 900)
      mouse.x += (target.x - mouse.x) * ease
      mouse.y += (target.y - mouse.y) * ease
      draw(ms)

      const dt = ms - last
      if (dt > 24 && dt < 200) {
        slow += 1
        if (slow > 20 && scale > 0.5) {
          scale *= 0.8
          slow = 0
        }
      } else if (slow > 0) slow -= 1
      last = ms
      raf = visible && !reduced ? requestAnimationFrame(frame) : 0
    }

    const onMove = (event: PointerEvent) => {
      target.x = (event.clientX / window.innerWidth) * 2 - 1
      target.y = -((event.clientY / window.innerHeight) * 2 - 1)
    }
    const onResize = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    // Пока Hero прокручен за пределы экрана, ничего не рисуется
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true
      if (visible && !raf) raf = requestAnimationFrame(frame)
    })

    observer.observe(canvas)
    window.addEventListener('resize', onResize)
    if (!coarse && !reduced) window.addEventListener('pointermove', onMove)
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onMove)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      canvas.remove()
    }
  }, [reduced, textSelector])

  return <div ref={wrapRef} className={styles.wrap} aria-hidden="true" />
}
