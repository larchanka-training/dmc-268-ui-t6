import { describe, expect, it } from 'vitest'

import { buildHeroGlassFragmentShader } from './heroGlassShader'

describe('buildHeroGlassFragmentShader', () => {
  it('defines field once and keeps the landing dimming literals', () => {
    const frag = buildHeroGlassFragmentShader()
    expect(frag.match(/vec3 field\(/g)).toHaveLength(1)
    expect(frag.match(/vec3 ramp\(/g)).toHaveLength(1)
    expect(frag.match(/vec3 smin\(/g)).toHaveLength(1)
    expect(frag).toContain('smoothstep(1.300000, 0.45, length((px - uText.xy) / uText.zw))')
    expect(frag).toContain(
      'v = smin(v * mix(1.0, 0.720000, tm), vec3(mix(0.9, 0.440000, tm)), 0.12);',
    )
    expect(frag).not.toContain('uDim')
    expect(frag).not.toContain('const float SAFE')
    expect(frag).not.toContain('TEXT_PAD')
    expect(frag).not.toContain('min(col, ramp(cap))')
  })

  it('keeps the login form ceiling literals when formCeiling is enabled', () => {
    const frag = buildHeroGlassFragmentShader({ formCeiling: true })
    expect(frag.match(/vec3 field\(/g)).toHaveLength(1)
    expect(frag).toContain('uniform vec3 uDim;')
    expect(frag).toContain('const float SAFE = 0.480000;')
    expect(frag).toContain('const float TEXT_PAD = 2.000000;')
    expect(frag).toContain('const vec2 TEXT_HALF = vec2(0.806452, 0.625000);')
    expect(frag).toContain(
      'float tb = 1.0 - smoothstep(0.0, 24.0, max(outside - TEXT_PAD, 0.0));',
    )
    expect(frag).toContain('float cap = min(mix(0.9, uDim.y, tm), mix(1.0, SAFE, tb));')
    expect(frag).toContain(
      'col = mix(col, min(col, ramp(cap)), max(smoothstep(0.0, 0.15, tm), tb));',
    )
  })
})
