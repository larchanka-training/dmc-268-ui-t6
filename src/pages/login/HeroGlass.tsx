// Фон Hero для страницы входа. Использует общий источник шейдера `src/shared/lib/heroGlassShader`
// с флагом `formCeiling`:
// 1. сила приглушения под текстом вынесена в параметр `dim`;
// 2. потолок яркости под формой применяется ещё раз к итоговому цвету, после зерна и аберрации, и
//    внутри блока формы не выше SAFE: так текст формы держит контраст не ниже 4.5:1 (#313);
// 3. если шейдер не собрался, цикл кадров останавливается, а не ждёт его вечно;
// 4. настройка «уменьшить движение» отслеживается по событию, без хука лендинга.
import { useEffect, useRef } from 'react'

import {
  GLASS_TEXT_RADIUS,
  HERO_GLASS_INTRO_MS,
  HERO_GLASS_VERT,
  LANDING_GLASS_DIM,
  LOGIN_GLASS_UNIFORMS,
  buildHeroGlassFragmentShader,
  compileGlassShader,
} from '../../shared/lib/heroGlassShader'
import { unionRects, type CeilingBox } from './formCeiling'
import styles from './HeroGlass.module.css'

const FRAG = buildHeroGlassFragmentShader({ formCeiling: true })

type ProgramState = 'pending' | 'ready' | 'failed'

/**
 * Фон Hero: диагональные стеклянные полосы, за которыми перетекает свет (WebGL, один шейдер).
 * `textSelector` — блок заголовка, под которым свет должен оставаться приглушённым.
 */
export interface HeroGlassProps {
  /** Блок с текстом, под которым свет остаётся приглушённым. */
  textSelector: string
  /**
   * Приглушение под текстом: множитель света, потолок яркости и радиус затухания. По умолчанию
   * значения hero лендинга; форме входа нужно темнее и шире.
   */
  dim?: readonly [number, number, number]
}

/** Element boxes plus each text line. A line can extend past the element that holds it (#313). */
function textLineRects(selector: string): CeilingBox[] {
  const root = document.querySelector(selector)
  if (!root) return []
  const rects: CeilingBox[] = []
  for (const child of root.children) rects.push(child.getBoundingClientRect())
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim()) continue
    const range = document.createRange()
    range.selectNodeContents(node)
    for (const rect of range.getClientRects()) rects.push(rect)
  }
  return rects
}

export function HeroGlass({ textSelector, dim = LANDING_GLASS_DIM }: HeroGlassProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [dimX, dimY, dimZ] = dim

  useEffect(() => {
    // Канвас новый на каждый запуск эффекта: очистка закрывает WebGL-контекст насовсем, а StrictMode
    // в dev запускает эффект дважды, и общий канвас оставался бы с потерянным контекстом (белый фон).
    const wrap = wrapRef.current
    if (!wrap) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let reduced = motion.matches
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
    let failed = false
    const programState = (): ProgramState => {
      if (uniforms) return 'ready'
      if (failed) return 'failed'
      if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
        return 'pending'
      }
      // Шейдер мог не собраться (например, нет `highp` во фрагментном шейдере): фон остаётся
      // тёмным, цикл кадров больше не запускается.
      if (
        !gl.getShaderParameter(vert, gl.COMPILE_STATUS) ||
        !gl.getShaderParameter(frag, gl.COMPILE_STATUS) ||
        !gl.getProgramParameter(program, gl.LINK_STATUS)
      ) {
        failed = true
        return 'failed'
      }
      gl.useProgram(program)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
      const position = gl.getAttribLocation(program, 'p')
      gl.enableVertexAttribArray(position)
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
      uniforms = LOGIN_GLASS_UNIFORMS.map((name) => gl.getUniformLocation(program, name))
      return 'ready'
    }
    let last = 0
    let slow = 0

    const draw = (ms: number) => {
      if (!uniforms) return
      const [uRes, uScale, uTime, uMouse, uIntro, uMobile, uText, uDim] = uniforms
      const width = Math.round(canvas.clientWidth * scale)
      const height = Math.round(canvas.clientHeight * scale)
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        gl.viewport(0, 0, width, height)
      }

      // Положение текста внутри канваса: дети формы и прямоугольники строк, которые бывают шире блока.
      const box = canvas.getBoundingClientRect()
      const union = unionRects(textLineRects(textSelector))
      if (union) {
        gl.uniform4f(
          uText ?? null,
          (union.left + union.right) / 2 - box.left,
          (union.top + union.bottom) / 2 - box.top,
          (union.right - union.left) * GLASS_TEXT_RADIUS.x,
          (union.bottom - union.top) * GLASS_TEXT_RADIUS.y,
        )
      }

      const progress = reduced ? 1 : Math.min(elapsed / HERO_GLASS_INTRO_MS, 1)
      gl.uniform3f(uDim ?? null, dimX, dimY, dimZ)
      gl.uniform2f(uRes ?? null, width, height)
      gl.uniform1f(uScale ?? null, scale)
      gl.uniform1f(uTime ?? null, ms / 1000 + 30)
      gl.uniform2f(uMouse ?? null, mouse.x, mouse.y)
      gl.uniform1f(uIntro ?? null, 1 - (1 - progress) ** 2.4)
      gl.uniform1f(uMobile ?? null, canvas.clientWidth <= 640 ? 1 : 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const frame = (ms: number) => {
      const state = programState()
      if (state === 'failed') {
        raf = 0
        return
      }
      if (state === 'pending') {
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
      if (!raf && !failed) raf = requestAnimationFrame(frame)
    }
    const onMotionChange = () => {
      reduced = motion.matches
      window.removeEventListener('pointermove', onMove)
      if (!coarse && !reduced) window.addEventListener('pointermove', onMove)
      if (!raf && !failed) raf = requestAnimationFrame(frame)
    }
    // Пока Hero прокручен за пределы экрана, ничего не рисуется
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true
      if (visible && !raf && !failed) raf = requestAnimationFrame(frame)
    })

    observer.observe(canvas)
    window.addEventListener('resize', onResize)
    motion.addEventListener('change', onMotionChange)
    if (!coarse && !reduced) window.addEventListener('pointermove', onMove)
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('resize', onResize)
      motion.removeEventListener('change', onMotionChange)
      window.removeEventListener('pointermove', onMove)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      canvas.remove()
    }
  }, [textSelector, dimX, dimY, dimZ])

  return <div ref={wrapRef} className={styles.wrap} aria-hidden="true" />
}
