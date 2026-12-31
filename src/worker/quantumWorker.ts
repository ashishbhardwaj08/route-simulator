import { simulate, type Experiment } from './quantum'

self.onmessage = ({data}: MessageEvent<Experiment>) => {
  self.postMessage(simulate(data))
}
