// Dimensions used by the masonry, sight polygons and oblique reflection.
// Visible water occupies only the lower band of each window.
export const seaward=[
  {room:'moon',x:15.6,z:-4.2625,yaw:-Math.PI/2,span:21.989,count:5},
  {room:'cord',x:7.2,z:15.2625,yaw:Math.PI,span:14.398,count:3},
] as const
export const arcadeSpring=1.527,pierPitch=8.64*.59
export const skyHaze=[.065,.084,.103,.078,.059] as const
export const arcadeRadius=1.725,arcadeDepth=.668,sill=.201
export const oceanHeight=-1.825,basinHeight=-.055
export const moonBasin={l:1.5,r:12.9,t:-12.9025,b:4.3775,level:basinHeight,bottom:-.755}
