import type { Kit } from '../../shared/kit'
import { suspended } from './ceiling'
import { shell } from './shell'
import { office } from './office'
import { doors, pipes } from './services'
export { shell, type ShellOptions } from './shell'

export function structure(b:Kit){
  shell(b,'L0')
  office(b)
  doors(b)
  pipes(b)
  suspended(b)
}

export { flights } from "./flights"
