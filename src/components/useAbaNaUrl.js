import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

/*
  A aba atual mora na URL (`?aba=treino`), não num useState.

  Antes a aba era estado local: trocar de aba não entrava no histórico, e o
  "voltar" do Android — o gesto mais usado do celular — fechava o app em vez de
  voltar para a tela anterior. Voltar da ficha de um aluno também jogava o
  personal de volta no Início, perdendo a aba em que ele estava.

  Com a aba na URL:
  - cada troca é uma entrada no histórico, e o "voltar" volta de aba;
  - o link da notificação (`?aba=suplementos&sup=ID`) continua abrindo direto
    na dose — quem lê `sup` lê da mesma URL;
  - trocar de aba descarta os outros parâmetros (o `sup` era limpo à mão antes,
    pelo mesmo motivo: o destaque da dose vale para a chegada, não para sempre).

  Valor fora da lista vira a aba padrão, e não uma tela em branco.
*/
export default function useAbaNaUrl(validas, padrao = 'inicio') {
  const [params, setParams] = useSearchParams()
  const pedida = params.get('aba')
  const aba = validas.has(pedida) ? pedida : padrao

  const setAba = useCallback(nova => {
    if (!validas.has(nova)) return
    // Tocar na aba em que já se está não empilha uma entrada repetida —
    // senão seriam três "voltar" para sair de uma tela tocada três vezes.
    if (params.toString() === 'aba=' + nova) return
    setParams({ aba: nova })
  }, [validas, params, setParams])

  return [aba, setAba, params]
}
