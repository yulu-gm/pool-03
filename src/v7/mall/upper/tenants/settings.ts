// Metres. The displaced bottles on used tables also move their contact
// patches, which are smaller than an irradiance texel.
export const settings=[
  [[.896,.109,-.08],[.756,.015,-1.48],[1.028,.044,-.61]],
  [[.732,-.126,.48],[.283,-.292,-1.96],[.865,-.248,-.24]],
  [[.921,.241,.13],[.528,.28,-.81],[1.062,.142,-.32]],
  [[.639,-.074,-.33],[.491,-.078,-1.13],[.783,-.203,-.54]]
].map(([rack,ketchup,mustard],i)=>({x:-25.35+i*4.578,z:-22.15,rack,ketchup,mustard}))
