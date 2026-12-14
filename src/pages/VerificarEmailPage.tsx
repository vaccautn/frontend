import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Button, Spinner } from '@chakra-ui/react'
import {
  ReenviarVerificacion,
  verifyEmail,
  type VerificationErrorCode,
} from '../features/auth'
import { ApiError } from '../services/httpClient'

type Estado =
  | { tipo: 'verificando' }
  | { tipo: 'verificado' }
  | { tipo: 'vencido'; mensaje: string }
  | { tipo: 'invalido'; mensaje: string }
  | { tipo: 'cuenta_existente'; mensaje: string }
  | { tipo: 'error' }

const MENSAJE_LINK_INCOMPLETO =
  'Este link está incompleto. Abrilo de nuevo desde el correo que te enviamos.'

function estadoSegunError(error: unknown): Estado {
  if (!(error instanceof ApiError)) return { tipo: 'error' }
  const code = error.data?.code as VerificationErrorCode | undefined
  if (code === 'LINK_VENCIDO') return { tipo: 'vencido', mensaje: error.detail }
  if (code === 'LINK_INVALIDO') return { tipo: 'invalido', mensaje: error.detail }
  if (code === 'CUENTA_EXISTENTE') return { tipo: 'cuenta_existente', mensaje: error.detail }
  return { tipo: 'error' }
}

const TITULOS: Record<Estado['tipo'], string> = {
  verificando: 'Verificando tu correo',
  verificado: 'Tu correo fue verificado',
  vencido: 'El link venció',
  invalido: 'Este link no sirve',
  cuenta_existente: 'Ya tenés una cuenta',
  error: 'No pudimos verificar tu correo',
}

function VerificarEmailPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')?.trim() ?? ''
  const [estado, setEstado] = useState<Estado>(() =>
    token ? { tipo: 'verificando' } : { tipo: 'invalido', mensaje: MENSAJE_LINK_INCOMPLETO },
  )
  // El token es de un solo uso. En desarrollo React ejecuta los efectos dos veces
  // (StrictMode): sin esta marca, la segunda llamada lo encontraría ya usado.
  const tokenEnviado = useRef<string | null>(null)

  const verificar = useCallback(async (valor: string) => {
    setEstado({ tipo: 'verificando' })
    try {
      await verifyEmail(valor)
      setEstado({ tipo: 'verificado' })
    } catch (error) {
      setEstado(estadoSegunError(error))
    }
  }, [])

  useEffect(() => {
    if (!token || tokenEnviado.current === token) return
    tokenEnviado.current = token
    void verificar(token)
  }, [token, verificar])

  const irAlLogin = (
    <Button colorPalette="brand" size="lg" onClick={() => navigate('/login')}>
      Ir a iniciar sesión
    </Button>
  )

  return (
    <main className="auth-shell">
      <section className="auth-panel" aria-labelledby="verificar-email-title" aria-live="polite">
        <div className="panel-heading">
          <p className="eyebrow">Confirmación de correo</p>
          <h1 id="verificar-email-title">{TITULOS[estado.tipo]}</h1>
        </div>

        {estado.tipo === 'verificando' ? (
          <p className="muted">
            <Spinner size="sm" /> Un momento, estamos confirmando tu correo...
          </p>
        ) : null}

        {estado.tipo === 'verificado' ? (
          <>
            <p className="muted">
              Tu cuenta ya está creada. Iniciá sesión con tu correo y tu contraseña.
            </p>
            {irAlLogin}
          </>
        ) : null}

        {estado.tipo === 'vencido' ? (
          <>
            <p className="muted">
              {estado.mensaje} Ingresá el correo y la contraseña con los que te
              registraste y te mandamos un link nuevo.
            </p>
            <ReenviarVerificacion />
          </>
        ) : null}

        {estado.tipo === 'invalido' ? (
          <>
            <p className="muted">{estado.mensaje}</p>
            {irAlLogin}
            <p className="auth-footer">
              ¿Todavía no tenés cuenta? <a href="/register">Registrate acá</a>
            </p>
          </>
        ) : null}

        {estado.tipo === 'cuenta_existente' ? (
          <>
            <p className="muted">{estado.mensaje}</p>
            {irAlLogin}
          </>
        ) : null}

        {estado.tipo === 'error' ? (
          <>
            <Alert.Root status="error" colorPalette="danger" className="auth-alert">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Description>
                  Hubo un problema de conexión. Revisá tu internet y probá de nuevo.
                </Alert.Description>
              </Alert.Content>
            </Alert.Root>
            <Button colorPalette="brand" size="lg" onClick={() => void verificar(token)}>
              Probar de nuevo
            </Button>
          </>
        ) : null}
      </section>
    </main>
  )
}

export default VerificarEmailPage
