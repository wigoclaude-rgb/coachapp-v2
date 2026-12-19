import { useEffect, useRef, useState } from 'react'
import Notificacoes from './Notificacoes.jsx'
import { IcHalter, IcPontos, IcSair, IcFechar } from './Icones.jsx'

/*
  Casca do app (redesign 2027 — docs/design/redesign-2027.md).

  Três formas, pela largura, com os MESMOS itens:
  - ≥ 1100 px: barra lateral escura, itens agrupados por assunto;
  - 720–1099 px: trilho de ícones com o nome curto embaixo;
  - < 720 px: barra inferior com os destinos de uso diário e "Mais".

  Por que barra inferior no celular: o aluno usa o app na academia, com uma mão.
  Com o menu ☰ eram dois toques e um alcance até o canto de cima para chegar no
  treino. Os destinos que não cabem na barra vão para a folha "Mais".

  Props:
    - user, perfil, onSair
    - itens: [{ id, label, curto?, icone, badge?, grupo?, barra? }]
        `grupo` agrupa na lateral (itens seguidos com o mesmo grupo);
        `barra: true` põe o item na barra inferior (no máximo 4).
    - abaAtiva, onAba(id)
    - roleLabel, titulo, subtitulo, onAjuda
*/
export default function Layout({ user, perfil, onSair, itens, abaAtiva, onAba, roleLabel, titulo, subtitulo, onAjuda, children }) {
  const [maisAberto, setMaisAberto] = useState(false)
  const inicial = (perfil?.nome || '?').trim().charAt(0).toUpperCase()

  const naBarra = itens.filter(i => i.barra).slice(0, 4)
  const noMais = itens.filter(i => !naBarra.includes(i))
  // O selo do que está escondido sobe para o "Mais": senão uma dose pendente
  // ou um pagamento vencido ficaria invisível no celular.
  const seloMais = noMais.some(i => !!i.badge)
  const abaNoMais = noMais.some(i => i.id === abaAtiva)
  const temConfig = itens.some(i => i.id === 'config')

  function selecionar(id) {
    onAba(id)
    setMaisAberto(false)
  }

  // Grupos da lateral: um cabeçalho só quando o grupo muda.
  const blocos = []
  itens.forEach(it => {
    const ultimo = blocos[blocos.length - 1]
    if (ultimo && ultimo.grupo === (it.grupo || '')) ultimo.itens.push(it)
    else blocos.push({ grupo: it.grupo || '', itens: [it] })
  })

  const foto = perfil?.foto
    ? <img src={perfil.foto} className="cs-avatar" alt="" />
    : <span className="cs-avatar cs-avatar-fb" aria-hidden="true">{inicial}</span>

  return (
    <div className="app-shell">
      {/* Primeiro item do Tab: sem ele, quem navega por teclado atravessa o menu
          inteiro (até 11 itens) em toda troca de aba antes de chegar ao conteúdo. */}
      <a
        href="#conteudo"
        className="pular-link"
        onClick={e => { e.preventDefault(); document.getElementById('conteudo')?.focus() }}
      >Pular para o conteúdo</a>
      {/* ---------------------------------------------- lateral / trilho */}
      <aside className="sidebar" aria-label="Navegação principal">
        <div className="sidebar-brand">
          <span className="logo-mark"><IcHalter /></span>
          <span className="cs-marca">Coach<em>App</em></span>
        </div>

        <nav className="sidebar-nav">
          {blocos.map((b, k) => (
            <div className="cs-grupo" key={k}>
              {b.grupo && <div className="sidebar-sec">{b.grupo}</div>}
              {b.itens.map(it => (
                <button
                  key={it.id}
                  className={'nav-item ' + (abaAtiva === it.id ? 'ativo' : '')}
                  aria-current={abaAtiva === it.id ? 'page' : undefined}
                  onClick={() => selecionar(it.id)}
                  title={it.label}
                >
                  <span className="nav-icone">{it.icone}</span>
                  <span className="nav-rotulo">{it.label}</span>
                  <span className="nav-rotulo-curto">{it.curto || it.label}</span>
                  {/* Truthy em vez de `> 0`: o badge também pode ser texto ("30+"),
                      quando a contagem satura no limite de mensagens carregadas.
                      0 e undefined continuam escondendo, como antes. */}
                  {!!it.badge && <span className="nav-badge">{it.badge}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-rodape">
          <div className="sidebar-user">
            {foto}
            <div className="u-info">
              <div className="u-nome">{perfil?.nome || 'Usuário'}</div>
              <div className="u-role">{roleLabel}</div>
            </div>
          </div>
          <button className="btn-sair" onClick={onSair} title="Sair da conta">
            <IcSair /> <span className="nav-rotulo">Sair da conta</span>
          </button>
        </div>
      </aside>

      {/* ---------------------------------------------- área principal */}
      <div className="main-area">
        <header className="topbar">
          <div className="topbar-titulo">
            <h1>{titulo}</h1>
            {subtitulo && <span className="sub">{subtitulo}</span>}
          </div>
          <div className="topbar-dir">
            {onAjuda && (
              <button className="btn-ajuda" onClick={onAjuda} title="Rever o tutorial desta tela" aria-label="Rever o tutorial desta tela">?</button>
            )}
            <Notificacoes uid={user.uid} />
            {temConfig ? (
              <button className="cs-perfil" onClick={() => selecionar('config')} aria-label="Abrir configurações da conta" title="Configurações">
                {foto}
              </button>
            ) : foto}
          </div>
        </header>

        <main className="conteudo" id="conteudo" tabIndex={-1} key={abaAtiva}>
          {children}
        </main>
      </div>

      {/* ---------------------------------------------- barra inferior */}
      <nav className="barra-inferior" aria-label="Navegação">
        {naBarra.map(it => (
          <button
            key={it.id}
            className={'bi-item ' + (abaAtiva === it.id ? 'ativo' : '')}
            aria-current={abaAtiva === it.id ? 'page' : undefined}
            onClick={() => selecionar(it.id)}
          >
            <span className="bi-icone">{it.icone}{!!it.badge && <span className="bi-selo">{it.badge}</span>}</span>
            <span className="bi-rotulo">{it.curto || it.label}</span>
          </button>
        ))}
        <button
          className={'bi-item ' + (abaNoMais ? 'ativo' : '')}
          onClick={() => setMaisAberto(true)}
          aria-haspopup="dialog" aria-expanded={maisAberto}
        >
          <span className="bi-icone"><IcPontos />{seloMais && <span className="bi-selo bi-selo-ponto" aria-label="há pendências" />}</span>
          <span className="bi-rotulo">Mais</span>
        </button>
      </nav>

      {maisAberto && (
        <FolhaMais
          itens={noMais} abaAtiva={abaAtiva} onEscolher={selecionar}
          onFechar={() => setMaisAberto(false)} onSair={onSair}
          perfil={perfil} roleLabel={roleLabel} foto={foto}
        />
      )}
    </div>
  )
}

/* Folha "Mais": os destinos que não couberam na barra, mais a conta.
   Fecha no fundo, no X e no Esc; o foco entra nela ao abrir e volta ao botão
   que a abriu ao fechar (o navegador faz isso quando o elemento ativo some). */
function FolhaMais({ itens, abaAtiva, onEscolher, onFechar, onSair, perfil, roleLabel, foto }) {
  const caixa = useRef(null)
  useEffect(() => {
    const anterior = document.activeElement
    caixa.current?.querySelector('button')?.focus()
    const tecla = e => { if (e.key === 'Escape') onFechar() }
    window.addEventListener('keydown', tecla)
    return () => { window.removeEventListener('keydown', tecla); anterior?.focus?.() }
  }, [onFechar])

  return (
    <div className="folha-mais-fundo" onClick={onFechar}>
      <div className="folha-mais" role="dialog" aria-modal="true" aria-label="Mais opções"
           ref={caixa} onClick={e => e.stopPropagation()}>
        <div className="fm-topo">
          {foto}
          <div className="fm-quem">
            <strong>{perfil?.nome || 'Usuário'}</strong>
            <span>{roleLabel}</span>
          </div>
          <button className="fm-x" onClick={onFechar} aria-label="Fechar"><IcFechar /></button>
        </div>
        <div className="fm-lista">
          {itens.map(it => (
            <button key={it.id} className={'fm-item ' + (abaAtiva === it.id ? 'ativo' : '')} onClick={() => onEscolher(it.id)}>
              <span className="fm-icone">{it.icone}</span>
              <span className="fm-rotulo">{it.label}</span>
              {!!it.badge && <span className="nav-badge">{it.badge}</span>}
            </button>
          ))}
        </div>
        <button className="fm-sair" onClick={onSair}><IcSair /> Sair da conta</button>
      </div>
    </div>
  )
}
