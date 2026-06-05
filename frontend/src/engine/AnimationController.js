export function createAnimationController({ dispatch }) {
  const currentParams = {
    cheekOpacity: 0, tearOpacity: 0, browL: null, browR: null,
    eyeDriftX: 0, eyeDriftY: 0, headSwayX: 0, headTilt: 0,
    breathingOffset: 0, eyeScaleY: 1,
    mouthParams: null,
  }
  const targetParams = { ...currentParams }
  let targetTransitionMs = 200
  let animFrameId = null
  let lastTime = null
  let running = false

  let visemeActive = false
  let visemeTimeline = null
  let visemeStartTime = 0
  let visemeMouthBlend = 0

  function lerp(a, b, t) {
    return a + (b - a) * t
  }

  function lerpFactor(deltaMs, transitionMs) {
    return 1 - Math.exp(-3.5 * deltaMs / transitionMs)
  }

  function update(timestamp) {
    if (!running) return
    if (lastTime === null) { lastTime = timestamp; animFrameId = requestAnimationFrame(update); return }

    const deltaMs = Math.min(timestamp - lastTime, 50)
    lastTime = timestamp
    const t = lerpFactor(deltaMs, targetTransitionMs)

    currentParams.cheekOpacity = lerp(currentParams.cheekOpacity, targetParams.cheekOpacity, t)
    currentParams.tearOpacity = lerp(currentParams.tearOpacity, targetParams.tearOpacity, t)
    currentParams.eyeScaleY = lerp(currentParams.eyeScaleY, targetParams.eyeScaleY, t)

    if (targetParams.browL !== undefined) {
      currentParams.browL = targetParams.browL
      currentParams.browR = targetParams.browR
    }

    let mouthOverride = null
    if (visemeActive && visemeTimeline) {
      const elapsed = timestamp - visemeStartTime
      const { viseme, progress } = getVisemeAtTimeForController(visemeTimeline, elapsed)
      const vp = getVisemeParamsForController(viseme)
      mouthOverride = {
        openAmount: vp.openAmount,
        width: vp.width,
        height: vp.height,
        roundness: vp.roundness,
      }
      visemeMouthBlend = Math.min(visemeMouthBlend + deltaMs / 100, 1)
    } else {
      visemeMouthBlend = Math.max(visemeMouthBlend - deltaMs / 150, 0)
    }

    currentParams.mouthParams = mouthOverride
    currentParams.mouthBlend = visemeMouthBlend

    const payload = {
      type: 'SET_ANIMATED_PARAMS',
      payload: {
        interpCheekOpacity: currentParams.cheekOpacity,
        interpTearOpacity: currentParams.tearOpacity,
        interpEyeScaleY: currentParams.eyeScaleY,
        interpMouthParams: mouthOverride,
        interpMouthBlend: visemeMouthBlend,
      },
    }

    if (dispatch) dispatch(payload)
    animFrameId = requestAnimationFrame(update)
  }

  function getVisemeAtTimeForController(timeline, timeMs) {
    if (!timeline || timeline.length === 0) return { viseme: 'REST', progress: 0 }
    let current = timeline[0]
    for (let i = timeline.length - 1; i >= 0; i--) {
      if (timeMs >= timeline[i].startMs) { current = timeline[i]; break }
    }
    const elapsed = timeMs - current.startMs
    return { viseme: current.viseme, progress: Math.min(elapsed / current.durationMs, 1) }
  }

  function getVisemeParamsForController(viseme) {
    const params = {
      REST: { openAmount: 0.0, width: 1.0, height: 0.0, roundness: 0.0 },
      A: { openAmount: 0.85, width: 1.1, height: 0.9, roundness: 0.0 },
      E: { openAmount: 0.4, width: 0.8, height: 0.5, roundness: 0.0 },
      O: { openAmount: 0.5, width: 0.6, height: 0.7, roundness: 1.0 },
      U: { openAmount: 0.3, width: 0.5, height: 0.4, roundness: 0.8 },
      M: { openAmount: 0.0, width: 1.0, height: 0.0, roundness: 0.0 },
      F: { openAmount: 0.15, width: 0.9, height: 0.2, roundness: 0.0 },
      L: { openAmount: 0.35, width: 0.85, height: 0.4, roundness: 0.0 },
    }
    return params[viseme] || params.REST
  }

  function setTarget(expressionData, transitionMs = 200) {
    targetTransitionMs = transitionMs
    if (expressionData.cheekOpacity !== undefined) targetParams.cheekOpacity = expressionData.cheekOpacity
    if (expressionData.tearOpacity !== undefined) targetParams.tearOpacity = expressionData.tearOpacity
    if (expressionData.eyeScaleY !== undefined) targetParams.eyeScaleY = expressionData.eyeScaleY
    if (expressionData.browL !== undefined) targetParams.browL = expressionData.browL
    if (expressionData.browR !== undefined) targetParams.browR = expressionData.browR
  }

  function startVisemePlayback(timeline) {
    visemeTimeline = timeline
    visemeStartTime = performance.now()
    visemeActive = true
  }

  function stopVisemePlayback() {
    visemeActive = false
    visemeTimeline = null
  }

  function start() {
    if (running) return
    running = true
    lastTime = null
    animFrameId = requestAnimationFrame(update)
  }

  function stop() {
    running = false
    if (animFrameId) { cancelAnimationFrame(animFrameId); animFrameId = null }
  }

  function destroy() { stop() }

  function getCurrentParams() { return { ...currentParams } }

  return { start, stop, destroy, setTarget, startVisemePlayback, stopVisemePlayback, getCurrentParams }
}
