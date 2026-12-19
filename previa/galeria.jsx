import { useState } from 'react'
import {
  Botao, Campo, Selo, Avatar, Progresso, Modal, Gaveta, Estado,
  Abas, Pilulas, Esqueleto, EsqueletoLista, EsqueletoTexto,
  ProvedorDeAvisos, useAviso
} from '../src/components/ui'

const Sec = ({ t, children }) => (
  <section style={{ marginBottom: 40 }}>
    <h2 style={{ font: '600 13px/1 Inter, sans-serif', textTransform: 'uppercase',
                 letterSpacing: '.08em', color: 'var(--tinta-3)', marginBottom: 16 }}>{t}</h2>
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>{children}</div>
  </section>
)

function Conteudo() {
  const avisar = useAviso()
  const [modal, setModal] = useState(false)
  const [gaveta, setGaveta] = useState(false)
  const [aba, setAba] = useState('a')
  const [filtro, setFiltro] = useState('todos')

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: 28, background: 'var(--base)' }}>
      <h1 style={{ font: '800 28px/1.2 Archivo, sans-serif', marginBottom: 6 }}>Primitivos</h1>
      <p style={{ color: 'var(--tinta-3)', fontSize: 14, marginBottom: 32 }}>
        Fase 1 do CoachApp 3.0 — os tijolos antes das telas.
      </p>

      <Sec t="Botões — peso da ação">
        <Botao tom="principal">Começar treino</Botao>
        <Botao tom="neutro">Ver detalhes</Botao>
        <Botao tom="texto">Cancelar</Botao>
        <Botao tom="perigo">Excluir</Botao>
        <Botao tom="principal" carregando>Salvando</Botao>
        <Botao tom="neutro" disabled>Indisponível</Botao>
      </Sec>

      <Sec t="Tamanhos">
        <Botao tom="principal" tamanho="p">Pequeno</Botao>
        <Botao tom="principal">Médio</Botao>
        <Botao tom="principal" tamanho="g">Grande</Botao>
      </Sec>
      <div style={{ marginBottom: 40, maxWidth: 340 }}>
        <Botao tom="principal" tamanho="g" cheio>Marcar série</Botao>
      </div>

      <Sec t="Selos — estado em uma palavra">
        <Selo ponto tom="ok">Treino concluído</Selo>
        <Selo ponto tom="atencao">Sem treinar há 4 dias</Selo>
        <Selo ponto tom="perigo">Pagamento vencido</Selo>
        <Selo ponto tom="info">Em análise</Selo>
        <Selo tom="marca">Pro</Selo>
        <Selo>Não registrado</Selo>
      </Sec>

      <Sec t="Avatares">
        <Avatar nome="Ana Ribeiro" online />
        <Avatar nome="Bruno Carvalho" tamanho="p" />
        <Avatar nome="Carla Nogueira" tamanho="g" online={false} />
      </Sec>

      <div style={{ marginBottom: 40, display: 'grid', gap: 14, maxWidth: 420 }}>
        <h2 style={{ font: '600 13px/1 Inter', textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--tinta-3)' }}>Progresso</h2>
        <Progresso feito={3} total={7} rotulo="3 de 7 exercícios" />
        <Progresso feito={24} total={24} rotulo="24 de 24 séries" completo />
      </div>

      <div style={{ marginBottom: 40, display: 'grid', gap: 16, maxWidth: 420 }}>
        <h2 style={{ font: '600 13px/1 Inter', textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--tinta-3)' }}>Campos</h2>
        <Campo rotulo="Carga (kg)" type="number" defaultValue="80" />
        <Campo rotulo="Repetições" type="number" defaultValue="8" dica="Vem preenchido com o alvo do plano" />
        <Campo rotulo="E-mail" type="email" defaultValue="errado" erro="Digite um e-mail válido" />
        <Campo rotulo="Objetivo" como="select" defaultValue="h">
          <option value="h">Hipertrofia</option><option value="e">Emagrecimento</option>
        </Campo>
        <Campo rotulo="Como você se sentiu?" como="textarea" placeholder="Opcional" />
      </div>

      <Sec t="Abas — trocam a seção">
        <div style={{ width: '100%' }}>
          <Abas valor={aba} aoTrocar={setAba} itens={[
            { id: 'a', rotulo: 'Treinos' }, { id: 'b', rotulo: 'Evolução' },
            { id: 'c', rotulo: 'Avaliação Física' }, { id: 'd', rotulo: 'Financeiro' }]} />
        </div>
      </Sec>

      <Sec t="Pílulas — filtram a lista">
        <div style={{ width: '100%' }}>
          <Pilulas valor={filtro} aoTrocar={setFiltro} itens={[
            { id: 'todos', rotulo: 'Todos', n: 42 }, { id: 'ativos', rotulo: 'Treinando', n: 28 },
            { id: 'parados', rotulo: 'Sem treinar', n: 9 }, { id: 'zero', rotulo: 'Sem plano', n: 0 }]} />
        </div>
      </Sec>

      <Sec t="Sobrepostos">
        <Botao tom="neutro" onClick={() => setModal(true)}>Abrir modal</Botao>
        <Botao tom="neutro" onClick={() => setGaveta(true)}>Abrir gaveta</Botao>
        <Botao tom="neutro" onClick={() => avisar('Série marcada · 80 kg × 8')}>Aviso de sucesso</Botao>
        <Botao tom="neutro" onClick={() => avisar('Não foi possível salvar', { tom: 'perigo' })}>Aviso de erro</Botao>
      </Sec>

      <div style={{ marginBottom: 40, maxWidth: 420 }}>
        <h2 style={{ font: '600 13px/1 Inter', textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--tinta-3)', marginBottom: 14 }}>Carregando</h2>
        <EsqueletoTexto titulo linhas={3} />
        <div style={{ height: 18 }} />
        <EsqueletoLista linhas={2} />
      </div>

      <div style={{ background: 'var(--nivel-1)', border: '1px solid var(--linha)', borderRadius: 14 }}>
        <Estado
          titulo="Nenhum treino por aqui"
          icone={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12h16M7 8v8M17 8v8" strokeLinecap="round"/></svg>}
          acao={{ rotulo: 'Falar com o personal', aoTocar: () => avisar('Chat aberto') }}
        >Seu personal ainda não montou um plano. Assim que montar, ele aparece aqui.</Estado>
      </div>

      {modal && (
        <Modal titulo="Sair do treino?" descricao="Você marcou 3 de 7 exercícios."
               aoFechar={() => setModal(false)}
               pe={<>
                 <Botao tom="texto" onClick={() => setModal(false)}>Continuar treinando</Botao>
                 <Botao tom="perigo" onClick={() => { setModal(false); avisar('Treino interrompido', { tom: 'perigo' }) }}>Sair mesmo assim</Botao>
               </>}>
          <p style={{ fontSize: 14, color: 'var(--tinta-2)', lineHeight: 1.5 }}>
            As séries que você já marcou ficam salvas. Dá para retomar depois.
          </p>
        </Modal>
      )}

      {gaveta && (
        <Gaveta titulo="Supino reto" aoFechar={() => setGaveta(false)}
                pe={<Botao tom="principal" cheio onClick={() => { setGaveta(false); avisar('Série marcada · 80 kg × 8') }}>Marcar série</Botao>}>
          <div style={{ display: 'grid', gap: 16 }}>
            <Campo rotulo="Carga (kg)" type="number" defaultValue="80" />
            <Campo rotulo="Repetições" type="number" defaultValue="8" />
            <p style={{ fontSize: 13, color: 'var(--tinta-3)', margin: 0 }}>Última execução: 75 kg × 8</p>
          </div>
        </Gaveta>
      )}
    </div>
  )
}

export default function Galeria() {
  return <ProvedorDeAvisos><Conteudo /></ProvedorDeAvisos>
}
