// Classical simulation. Qubit zero is the least significant basis bit.
export class StateVector {
  readonly real: Float64Array
  readonly imag: Float64Array
  readonly qubits: number

  constructor(qubits: number) {
    if (!Number.isInteger(qubits) || qubits < 1 || qubits > 16)
      throw new RangeError('Expected 1 to 16 qubits')
    this.qubits = qubits
    this.real = new Float64Array(1 << qubits)
    this.imag = new Float64Array(1 << qubits)
    this.real[0] = 1
  }

  private bit(q: number) {
    if (!Number.isInteger(q) || q < 0 || q >= this.qubits) throw new RangeError('Invalid qubit')
    return 1 << q
  }

  // Pair amplitudes that differ only in the target bit.
  private pairs(q: number, apply: (a: number, b: number) => void) {
    const bit = this.bit(q)
    for (let i = 0; i < this.real.length; i += 2 * bit)
      for (let a = i; a < i + bit; a++) apply(a, a + bit)
  }

  hadamard(q: number) {
    for (const part of [this.real, this.imag]) this.pairs(q, (a,b) => {
      const x = part[a], y = part[b]
      part[a] = (x + y) * Math.SQRT1_2
      part[b] = (x - y) * Math.SQRT1_2
    })
  }

  cnot(control: number, target: number) {
    if (control === target) throw new RangeError('Control and target must differ')
    const mask = this.bit(control)
    for (const part of [this.real, this.imag]) this.pairs(target, (a,b) => {
      if (a & mask) [part[a], part[b]] = [part[b], part[a]]
    })
  }

  // exp(-i beta X) = cos(beta) I - i sin(beta) X.
  mix(q: number, beta: number) {
    const c = Math.cos(beta), s = Math.sin(beta)
    const { real: r, imag: i } = this
    this.pairs(q, (a,b) => {
      const x = r[a], y = i[a], u = r[b], v = i[b]
      r[a] = c*x + s*v
      i[a] = c*y - s*u
      r[b] = c*u + s*y
      i[b] = c*v - s*x
    })
  }

  rotateY(q: number, theta: number) {
    const c = Math.cos(theta/2), s = Math.sin(theta/2)
    for (const part of [this.real, this.imag]) this.pairs(q,(a,b) => {
      const x = part[a], y = part[b]
      part[a] = c*x - s*y
      part[b] = s*x + c*y
    })
  }

  probability(index: number) {
    return this.real[index] ** 2 + this.imag[index] ** 2
  }
}
