import { TornoSim } from '../tornosim/TornoSim'

export function TornoPage() {
  return (
    <div className="page wide">
      <h1>⚙️ Simulador de torno paralelo</h1>
      <p className="lead">
        Prepará la máquina con seguridad, elegí la velocidad, acercá la cuchilla con los volantes y mecanizá la pieza según el plano. Cuando
        termines, pará el torno, medila y entregala.
      </p>
      <TornoSim />
    </div>
  )
}
