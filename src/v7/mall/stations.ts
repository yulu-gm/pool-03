import { obstacle, type Block } from '../shared/space.ts'

// Project the whitebox's temporary mission fixtures into the same
// cylinder checks as furniture. The low treadle is a flush floor insert.
export function stationBlocks():Block[] {
  return [
    obstacle('mains',-21.46,12.26,.76,.53,1.84),
    obstacle('deck',-7.12,10.13,.341,.691,1.49,.836),
    obstacle('feed',-6.43,-12.11,.55,.433,1.58,.93),
    obstacle('reel',18.55,-12.05,1.08,.277,1.572,.953),
    obstacle('hatch',16.01,13.29,1.77,.21,2.37),
    obstacle('sill',15.97,13.06,1.96,.78,.836,.704),
  ]
}
