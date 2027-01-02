import {staged} from '../shared/survey'
import {seepage} from './craft/seepage'
import {haunting} from './haunting'
import {occupation} from './craft/occupation'
import {craftSteps} from './craft'
import {approaches} from './craft/lobby'
import type {Kit} from '../shared/kit'
import {structure} from './structure'
export const build=staged(function*(b:Kit){
  structure(b)
  yield
  yield* craftSteps(b)
  yield
  haunting(b);seepage(b)
  yield
  occupation(b)
  yield
  approaches(b)
})
