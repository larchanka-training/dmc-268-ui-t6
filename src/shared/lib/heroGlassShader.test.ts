import { describe, expect, it } from 'vitest'

import { buildHeroGlassFragmentShader } from './heroGlassShader'

describe('buildHeroGlassFragmentShader', () => {
  it('emits single-pass glass functions without login form ceiling by default', () => {
    const frag = buildHeroGlassFragmentShader()
    expect(frag).toContain('vec3 field(')
    expect(frag).toContain('vec3 ramp(')
    expect(frag).toContain('vec3 smin(')
    expect(frag).not.toContain('uDim')
    expect(frag).not.toContain('const float SAFE')
    expect(frag).not.toContain('min(col, ramp(cap))')
  })

  it('adds login form ceiling uniforms and luminance clip only when formCeiling is enabled', () => {
    const frag = buildHeroGlassFragmentShader({ formCeiling: true })
    expect(frag).toContain('vec3 field(')
    expect(frag).toContain('uniform vec3 uDim;')
    expect(frag).toContain('const float SAFE = 0.48;')
    expect(frag).toContain('min(col, ramp(cap))')
  })
})
