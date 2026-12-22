import type { LatheSim } from './engine'

/**
 * Sonido del torno, hecho en el momento (sin archivos): zumbido del motor y los engranajes según las rpm, el
 * siseo del corte según el esfuerzo y el golpeteo cuando vibra. El navegador sólo deja sonar después de que la
 * persona toca algo, por eso se arma recién con el primer clic.
 */
export class SonidoTorno {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private motor!: OscillatorNode
  private motorG!: GainNode
  private engr!: OscillatorNode
  private engrG!: GainNode
  private corteF!: BiquadFilterNode
  private corteG!: GainNode
  private golpe!: OscillatorNode
  private golpeG!: GainNode
  private aguaG!: GainNode
  private ruido!: AudioBufferSourceNode
  on = true

  private sim: LatheSim
  constructor(sim: LatheSim) {
    this.sim = sim
  }

  /** se llama desde un clic o una tecla */
  despertar() {
    if (!this.on) return
    if (!this.ctx) {
      try {
        this.armar()
      } catch {
        return // sin sonido en este navegador
      }
    }
    if (this.ctx?.state === 'suspended') void this.ctx.resume()
  }

  private armar() {
    const c = new AudioContext()
    this.ctx = c
    const osc = (type: OscillatorType, to: AudioNode) => {
      const o = c.createOscillator()
      o.type = type
      o.connect(to)
      o.start()
      return o
    }
    const gain = (to: AudioNode, v = 0) => {
      const g = c.createGain()
      g.gain.value = v
      g.connect(to)
      return g
    }
    const filtro = (type: BiquadFilterType, f: number, q: number, to: AudioNode) => {
      const b = c.createBiquadFilter()
      b.type = type
      b.frequency.value = f
      b.Q.value = q
      b.connect(to)
      return b
    }
    const limite = c.createDynamicsCompressor()
    limite.connect(c.destination)
    this.master = gain(limite, 0.5)
    this.motorG = gain(this.master)
    this.motor = osc('sawtooth', filtro('lowpass', 260, 0.7, this.motorG))
    this.engrG = gain(this.master)
    this.engr = osc('triangle', this.engrG)
    // ruido de un segundo que se repite: sirve para el corte y para el refrigerante
    const buf = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    this.ruido = c.createBufferSource()
    this.ruido.buffer = buf
    this.ruido.loop = true
    this.corteG = gain(this.master)
    this.corteF = filtro('bandpass', 1800, 1.6, this.corteG)
    this.ruido.connect(this.corteF)
    this.aguaG = gain(this.master)
    this.ruido.connect(filtro('bandpass', 5200, 0.6, this.aguaG))
    this.ruido.start()
    this.golpeG = gain(this.master)
    this.golpe = osc('square', filtro('bandpass', 520, 2.5, this.golpeG))
  }

  /** ajusta todo al estado del torno; se llama unas 20 veces por segundo */
  actualizar() {
    const c = this.ctx
    if (!c || c.state !== 'running') return
    const s = this.sim
    const t = c.currentTime
    const v = Math.min(1, s.rpm / 1800)
    const set = (p: AudioParam, x: number, k = 0.06) => p.setTargetAtTime(x, t, k)
    const suena = this.on && !document.hidden
    set(this.master.gain, suena ? 0.5 : 0, 0.03)
    // el motor queda en marcha apenas se oye; con carga baja un poco el tono, como en la máquina
    const gira = s.rpm > 5 ? 1 : 0
    set(this.motor.frequency, 46 + 42 * Math.sqrt(v) - 7 * s.load)
    set(this.motorG.gain, s.power && !s.emergency ? 0.035 + gira * (0.09 + 0.07 * v + 0.07 * s.load) : 0)
    set(this.engr.frequency, 120 + 620 * Math.sqrt(v))
    set(this.engrG.gain, gira * (0.008 + 0.018 * v))
    const corta = s.cutting || s.drilling
    set(this.corteF.frequency, (s.drilling ? 900 : 1500) + 2200 * v)
    set(this.corteG.gain, corta ? 0.05 + 0.22 * s.load : 0, 0.04)
    set(this.golpe.frequency, 70 + 60 * v)
    set(this.golpeG.gain, corta ? 0.16 * s.vib : 0, 0.04)
    set(this.aguaG.gain, s.coolant ? 0.02 : 0)
  }

  cerrar() {
    void this.ctx?.close()
    this.ctx = null
  }
}
