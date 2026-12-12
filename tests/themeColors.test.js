import test from 'node:test'
import assert from 'node:assert/strict'
import { graphColor } from '../src/shared/graphColors.js'
import { THEMES } from '../src/shared/preferences.js'

const warm = THEMES.find(t => t.id === 'warm').colors
test('graph grays follow the theme instead of staying neutral or slate', () => {
  assert.equal(graphColor('#94a3b8', warm), warm.graphText)
  assert.equal(graphColor('#777777', warm), warm.axisColor)
  assert.equal(graphColor('#e0e0e0', warm), warm.gridColor)
  assert.equal(graphColor('#c74440', warm), warm.curve2)
})
test('status red in the default theme is the palette red, not a template red', () => {
  assert.equal(THEMES.find(t => t.id === 'light').colors.curve2, '#c74440')
})
