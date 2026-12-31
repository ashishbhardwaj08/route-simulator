import { run } from './runner'
import type { Request } from '../core/routes'

self.onmessage = ({ data }: MessageEvent<Request>) => self.postMessage(run(data))
