import assert from 'node:assert/strict'

// Seconds and local X/Z in metres, starting at the balcony entry.
export const screenAt=39.91
export const track=[
  // From K through the centre ticket queue, then back out around the ropes.
  [0,-19.25,5.582],[1.16,-19.25,5.582],[1.48,-18.9,5.54],
  [6.06,-9.81,5.30],[7.56,-7.04,6.237],[8.01,-6.28,6.38],[8.64,-5.61,6.38],
  [10.62,-3.18,3.38],[12.35,-2.84,.09],[13.52,-3.24,-1.96],[14.14,-3.03,-2.68],[15.63,-3.03,-2.68],
  [17.44,-3.17,.655],[19.99,-8.21,.796],[21.95,-10.69,-1.96],[24.77,-12.914,-6.96],
  // Dogleg to the usher, then the flat west passage outside the rake.
  [25.5,-12.77,-8.10],[27.08,-10.03,-8.34],[27.82,-9.94,-9.44],[28.77,-10.66,-10.92],[29.65,-10.66,-10.92],
  [30.96,-8.21,-11.3],[34.97,-8.21,-19.21],[35.65,-7.23,-19.95],[39.39,0,-20],
  // Look back as the lamps fail. Follow the sound into the west aisle.
  [46.9,0,-20],[48.12,0,-18.49],[49.25,0,-18.49],[52.39,-4.38,-18.85],
  [53.74,-4.38,-18.85],[56.94,-7.96,-19.28],[59.37,-7.96,-19.28],
  // Run across the front of the seats, out through the east baffle to L.
  [63.22,7.89,-19.42],[63.64,8.24,-18.09],[65.31,8.24,-11.44],[65.59,9.22,-11.16],
  [67.17,15.54,-10.91],[67.37,15.91,-10.34],[68.38,15.92,-6.32],
  [69.56,16.38,-1.63],[70.19,18.86,-1.47],[71.40,19.23,-6.25],[76,19.23,-6.25]
]
// Seconds, yaw, pitch, in degrees. Turns start before the feet turn.
// The normal handheld camera, exposure, CCD and listener stay live.
export const gaze=[
  [0,-88.25,-.43],[1.72,-88,.32],[4.52,-92,-2.7],[5.65,-82,3.47],[7.54,-53.89,13.57],[8.51,-39.19,16.21],[8.91,-32,14.7],
  [10.56,-3.6,2],[11.83,-1.2,4.7],[13.1,-6.6,-1.6],[14.62,-26,-17.8],[15.61,-24.2,-17.55],
  [17.61,43,2.9],[18.79,78,1.56],[20.19,72,2.8],[22.03,22.91,2.63],[23.84,21.94,6.42],
  [24.96,-13,-.34],[25.63,-64,-6.7],[26.34,-65,-3.2],[27.46,-8.5,.4],[28.93,64.2,-8.6],[29.32,64.8,-9.7],
  [30.24,-80,-.61],[30.98,-5,1.77],[31.56,-7,3.4],[32.86,-38,7.32],[34.65,-79.11,4.24],
  [35.73,-111.9,5.06],[36.37,-99,4.54],[38.02,-31.7,16.7],[39.55,.12,22.9],
  [40.95,-.26,23.62],[43.46,1.9,21.42],[44.98,1.25,21.9],[45.31,3,21.32],
  [46.74,179,.96],[47.42,148,12.7],[48.76,211.22,15.43],[49.82,180,6.7],
  [51.67,199,5.72],[52.91,218,-9.62],[53.63,213.7,-9.46],[55.39,156.64,.18],
  [57.47,177.98,-2.67],[58.98,176,-1.7],[59.43,173,-3.1],[60.06,120.1,-4.6],
  [60.87,98.6,-4.3],[61.74,90.69,-4.52],[62.95,213.7,3.4],[63.83,178.6,1.41],
  [64.92,182.67,1.4],[65.62,235.65,.26],[66.02,225.47,.13],[66.67,256,.82],[67.64,179.6,-3.52],
  [68.98,186,2.3],[69.76,269,-2.96],[70.59,348,.43],[71.17,352,-4.42],
  [72.19,527,-2.31],[73.95,534.2,-1],[76,534.42,-1.4]
]

// Apply identical checks after recording and after delivery.
export function verifyTake(result){
  assert.deepEqual([result.width,result.height],[1280,960])
  assert.deepEqual(result.rooms.map(r=>r[1]),['promenade','boxOffice','lightTrap','film','filmExit','eastLink'])
  for(const phase of ['warning','hunt','search','retreat'])assert(result.transitions.some(t=>t[1]===phase))
  assert.equal(result.transitions.at(-1)[1],'idle')
  assert(Math.abs(result.elapsed-result.duration)<.5,'Simulation and recorded duration diverged')
  assert.equal(result.bells.length,3)
  result.bells.forEach((t,i)=>assert(Math.abs(t-screenAt-.44-1.34*i)<.09))
  assert(result.projection && result.escape)
  // One relay cut in this take. Opacity exceeds 95% for about 119 ms
  // on the warning curve. The simulation clips a single step to 80 ms.
  assert(Number.isFinite(result.blackout) && result.blackout>.03 && result.blackout<.21,
    'Missing or prolonged relay interruption')
  assert(result.inShot>3 && result.closest<4)
  assert(result.audible>.65 && result.rmsPeak>.005 && result.footfalls>120 && result.cues>60)
  assert(result.bytes>8000000 && result.dist>123 && result.peak<4.3 && result.worst<.002)
  assert.equal(result.duration,track.at(-1)[0])
  assert(Number.isInteger(result.frames) && result.frames>=result.trackLog.length && result.trackLog.length>result.duration*9)
  assert(result.closest>0 && result.inShot<result.duration && result.audible<=1)
  assert.equal(result.trackLog.at(-1)[1],result.duration)
  assert(Math.abs(result.trackLog.at(-1)[5]-result.dist)<.001)
  const {p50,p95,p99,max}=result.drawIntervalsMs
  assert(p50>0 && p50<=p95 && p95<=p99 && p99<=max && Math.abs(max-result.longestDrawInterval.ms)<.006)
}
