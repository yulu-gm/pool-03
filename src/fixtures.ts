// Centre, facing and width of the noticeboards taken down before closure.
// Share the same survey points between drilled holes and sun-faded paper.
export const boardSites = [
  [17.777, -12.44, 0, 1.78],
  [27.06, 20.9, Math.PI, 1.184],
  [13.32, 2.581, Math.PI / 2, 0.893],
  [13.82, 17.068, Math.PI / 2, 1.513],
  [6.862, -24.11, 0, 1.12],
] as const
// Back line, stop centre and occupied stalls, counted from the west wall.
// Keep the B1 ramp, archive approach and screened-off bays unmarked.
export const stalls = [
  [-26.7, -25.51, [0, 1, 4]],
  [-12.54, -13.705, [0, 1, 3, 4]],
  [-12.54, -11.375, [0, 2, 3]],
  [1.62, 0.427, [0, 1, 2]],
] as const
export const bayWidth = 3.52
export const bayCentre = (i: number) => 38.4 + bayWidth * i
// Same strip centres for the traced emission and the metal reflections.
// The last column is the installed tube type (cool, tungsten, emergency).
export const plantLights = [
  [42.54, 7.34, 0],
  [42.54, 13.03, 1],
  [42.54, 18.9, 2],
  [42.54, 24.73, 1],
  [54, 8.46, 1],
  [54, 15.36, 2],
  [54, 22.47, 0],
  [35.89, 13.34, 2],
  [48.66, 15.63, 0],
] as const

// Optical centres and aim points for the permanent heads. Use these for
// both the stamped hardware in the building and the archived recordings.
export const feeds = {
  desk: { lens: [25.41, 2.46, 32.673], target: [23.49, 1.234, 34.202], roll: 0.026, id: '05', mount: 6.86 },
  bay: {
    lens: [46.041, 2.686, -10.438],
    target: [44.32, 1.177, -5.193],
    roll: -0.021,
    id: '02',
    mount: 3.56,
  },
  bank: { lens: [3.421, 2.613, 15.423], yaw: 0.982, pitch: -0.429, roll: 0.017, id: '17', mount: 15.7 },
  library: { lens: [51.147, 2.903, -55.293], target: [47.069, 1.226, -49.94], id: '07' },
} as const
