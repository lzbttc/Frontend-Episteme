import { useState, useRef, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import logo from '../../assets/logo.svg'
import {
  BellIcon,
  BookOpenIcon,
  CalendarIcon,
  ChevronDownIcon,
  ClockIcon,
  HelpCircleIcon,
  LayoutDashboardIcon,
  UserIcon,
  UserOutlineIcon,
  LogoutIcon,
} from '../icons'
import { PATHS } from '../../routes/paths'
import { useAuth } from '../../hooks/useAuth'
import { useNotificacoes } from '../../hooks/useNotificacoes'
import { lerUsuarioId } from '../../services/authService'
import { obterToken } from '../../services/apiClient'
import {
  obterUsuarioAtual,
  obterFotoPerfilUrl,
} from '../../services/usuarioService'
import './Header.css'
/**
 * Cabeçalho principal da aplicação para as páginas internas autenticadas.
 * Exibe logo, ações de ícone (notificações, ajuda) e perfil do usuário logado.
 * Quando o usuário é administrador (Coordenação), exibe atalho institucional discreto para Gerenciar Notícias.
 */
function Header() {
  const { aluno, eAdmin, eProfessor, logout } = useAuth()
  const { temNaoLidas } = useNotificacoes()
  const navigate = useNavigate()
  const location = useLocation()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState(null)
  const dropdownRef = useRef(null)
  const avatarUrlRef = useRef(null)

  const student = aluno || { name: 'Usuário', matricula: '' }
  const isPainelAtivo =
    location.pathname === PATHS.inicio ||
    location.pathname === PATHS.gerenciamentoAlunos ||
    location.pathname === PATHS.gerenciamentoProfessores ||
    location.pathname === PATHS.gerenciamentoTurmas ||
    location.pathname === PATHS.gerenciamentoNoticias
  const isDocentePainelAtivo = eProfessor && location.pathname === PATHS.inicio
  const isDocenteTurmasAtivo = location.pathname === PATHS.gerenciamentoTurmas
  const isGradeAtivo = location.pathname === PATHS.gradeHorarios
  const isCalendarioAtivo = location.pathname === PATHS.calendario

  useEffect(() => {
    let ativo = true

    function atualizarAvatar(novaUrl) {
      if (avatarUrlRef.current && avatarUrlRef.current !== novaUrl) {
        URL.revokeObjectURL(avatarUrlRef.current)
      }
      avatarUrlRef.current = novaUrl
      setAvatarUrl(novaUrl)
    }

    async function carregarFoto() {
      const token = obterToken()
      const usuarioId = lerUsuarioId(token)
      if (!usuarioId) {
        atualizarAvatar(null)
        return
      }
      try {
        const usuario = await obterUsuarioAtual()
        if (!ativo) return
        if (usuario?.tem_foto) {
          const url = await obterFotoPerfilUrl(usuarioId)
          if (!ativo) {
            if (url) URL.revokeObjectURL(url)
            return
          }
          atualizarAvatar(url)
        } else {
          atualizarAvatar(null)
        }
      } catch {
        // Fallback silencioso para UserIcon
      }
    }

    carregarFoto()

    function handleFotoAtualizada(event) {
      const temFoto = event?.detail?.temFoto
      if (temFoto === false) {
        atualizarAvatar(null)
        return
      }
      carregarFoto()
    }

    window.addEventListener('episteme:foto-perfil-atualizada', handleFotoAtualizada)
    return () => {
      ativo = false
      window.removeEventListener(
        'episteme:foto-perfil-atualizada',
        handleFotoAtualizada
      )
      if (avatarUrlRef.current) {
        URL.revokeObjectURL(avatarUrlRef.current)
        avatarUrlRef.current = null
      }
    }
  }, [aluno])

  function handleLogout() {
    setDropdownOpen(false)
    logout()
    navigate(PATHS.login, { replace: true })
  }

  function toggleDropdown() {
    setDropdownOpen((prev) => !prev)
  }

  // Fecha o dropdown ao clicar fora
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false)
      }
    }
    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [dropdownOpen])

  // Fecha o dropdown com Escape
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setDropdownOpen(false)
      }
    }
    if (dropdownOpen) {
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [dropdownOpen])

  return (
    <header className="header">
      <div className="header__container">
        <Link
          to={PATHS.inicio}
          className="header__brand"
          title="Ir para a Página Inicial"
        >
          <img
            src={logo}
            alt="Episteme - Sistema Acadêmico"
            className="header__logo"
          />
        </Link>

        <div className="header__actions">
          {/* Navegação administrativa limpa para a Coordenação (3 itens principais) */}
          {eAdmin && (
            <>
              <Link
                to={PATHS.inicio}
                className={`header__admin-link ${
                  isPainelAtivo ? 'header__admin-link--active' : ''
                }`}
                title="Painel da Coordenação"
                aria-current={isPainelAtivo ? 'page' : undefined}
              >
                <LayoutDashboardIcon size={16} aria-hidden="true" />
                <span>Painel</span>
              </Link>

              <Link
                to={PATHS.gradeHorarios}
                className={`header__admin-link ${
                  isGradeAtivo ? 'header__admin-link--active' : ''
                }`}
                title="Grade de Horários"
                aria-current={isGradeAtivo ? 'page' : undefined}
              >
                <ClockIcon size={16} aria-hidden="true" />
                <span>Grade de Horários</span>
              </Link>

              <Link
                to={PATHS.calendario}
                className={`header__admin-link ${
                  isCalendarioAtivo ? 'header__admin-link--active' : ''
                }`}
                title="Calendário Acadêmico"
                aria-current={isCalendarioAtivo ? 'page' : undefined}
              >
                <CalendarIcon size={16} aria-hidden="true" />
                <span>Calendário</span>
              </Link>
            </>
          )}

          {/* Navegação docente para Professor */}
          {eProfessor && (
            <>
              <Link
                to={PATHS.inicio}
                className={`header__admin-link ${
                  isDocentePainelAtivo ? 'header__admin-link--active' : ''
                }`}
                title="Painel Docente"
                aria-current={isDocentePainelAtivo ? 'page' : undefined}
              >
                <span>Painel</span>
              </Link>

              <Link
                to={PATHS.gerenciamentoTurmas}
                className={`header__admin-link ${
                  isDocenteTurmasAtivo ? 'header__admin-link--active' : ''
                }`}
                title="Minhas Turmas"
                aria-current={isDocenteTurmasAtivo ? 'page' : undefined}
              >
                <BookOpenIcon size={16} aria-hidden="true" />
                <span>Minhas Turmas</span>
              </Link>

              <Link
                to={PATHS.gradeHorarios}
                className={`header__admin-link ${
                  isGradeAtivo ? 'header__admin-link--active' : ''
                }`}
                title="Grade de Horários"
                aria-current={isGradeAtivo ? 'page' : undefined}
              >
                <CalendarIcon size={16} aria-hidden="true" />
                <span>Grade de Horários</span>
              </Link>

              <Link
                to={PATHS.calendario}
                className={`header__admin-link ${
                  isCalendarioAtivo ? 'header__admin-link--active' : ''
                }`}
                title="Calendário Acadêmico"
                aria-current={isCalendarioAtivo ? 'page' : undefined}
              >
                <span>Calendário</span>
              </Link>
            </>
          )}

          {!eAdmin && !eProfessor && (
            <button
              className="header__icon-btn"
              title="Notificações"
              aria-label="Notificações"
              type="button"
              onClick={() => navigate(PATHS.notificacoes)}
            >
              <BellIcon size={20} />
              {temNaoLidas && <span className="header__badge-dot" />}
            </button>
          )}

          <Link
            to={PATHS.ajuda}
            className="header__icon-btn"
            title="Central de Ajuda"
            aria-label="Central de Ajuda"
          >
            <HelpCircleIcon size={20} />
          </Link>

          <div
            className="header__user-profile"
            ref={dropdownRef}
            role="group"
            aria-label="Menu do usuário"
          >
            <div className="header__avatar" aria-hidden="true">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt=""
                  className="header__avatar-img"
                />
              ) : (
                <UserIcon size={18} />
              )}
            </div>

            <div className="header__user-info">
              <span className="header__user-name">{student.name}</span>
              {eProfessor ? (
                <span className="header__role-badge">Docente</span>
              ) : (
                <span className="header__user-sub">
                  {student.matricula || (eAdmin ? 'Coordenação' : '')}
                </span>
              )}
            </div>

            <button
              className={`header__profile-shortcut${dropdownOpen ? ' header__profile-shortcut--open' : ''}`}
              aria-label="Abrir menu do perfil"
              aria-expanded={dropdownOpen}
              aria-haspopup="menu"
              type="button"
              onClick={toggleDropdown}
              title="Menu da conta"
            >
              <ChevronDownIcon size={10} />
            </button>

            {dropdownOpen && (
              <div
                className="header__dropdown"
                role="menu"
                aria-label="Menu da conta"
              >
                <button
                  className="header__dropdown-item"
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false)
                    navigate(PATHS.meuPerfil)
                  }}
                >
                  <UserOutlineIcon
                    size={17}
                    className="header__dropdown-item-icon"
                  />
                  <span>Meu perfil</span>
                </button>

                <div className="header__dropdown-divider" aria-hidden="true" />

                <button
                  className="header__dropdown-item header__dropdown-item--danger"
                  role="menuitem"
                  type="button"
                  onClick={handleLogout}
                >
                  <LogoutIcon
                    size={17}
                    className="header__dropdown-item-icon"
                  />
                  <span>Sair</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header
