import { useState } from 'react'
import type { FormEvent } from 'react'
import { Alert, Button } from '@chakra-ui/react'
import { ApiError } from '../../../services/httpClient'
import { resendVerification } from '../services/authService'
import AuthTextField from './AuthTextField'

type ReenviarVerificacionProps = {
  /** Si llegan correo y contraseña (recién escritos), alcanza con el botón.
   * Si no, se piden en un formulario: el backend los necesita para reenviar. */
  email?: string
  password?: string
}

type Resultado = { tipo: 'success' | 'error'; mensaje: string }

function ReenviarVerificacion({ email, password }: ReenviarVerificacionProps) {
  const pideCredenciales = !email || !password
  const [correo, setCorreo] = useState(email ?? '')
  const [clave, setClave] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState<Resultado | null>(null)

  const reenviar = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault()
    if (enviando) return

    const datos = pideCredenciales
      ? { email: correo.trim(), password: clave }
      : { email: email.trim(), password }
    if (!datos.email || !datos.password) {
      setResultado({ tipo: 'error', mensaje: 'Completá tu correo y tu contraseña.' })
      return
    }

    setEnviando(true)
    setResultado(null)
    try {
      const respuesta = await resendVerification(datos)
      setResultado({ tipo: 'success', mensaje: respuesta.message })
    } catch (error) {
      setResultado({
        tipo: 'error',
        mensaje:
          error instanceof ApiError
            ? error.detail
            : 'No pudimos reenviar el correo. Probá nuevamente.',
      })
    } finally {
      setEnviando(false)
    }
  }

  const aviso = resultado ? (
    <Alert.Root
      status={resultado.tipo}
      colorPalette={resultado.tipo === 'success' ? 'success' : 'danger'}
      className="auth-alert">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Description>{resultado.mensaje}</Alert.Description>
      </Alert.Content>
    </Alert.Root>
  ) : null

  if (!pideCredenciales) {
    return (
      <>
        {aviso}
        <Button
          type="button"
          variant="outline"
          colorPalette="brand"
          size="lg"
          loading={enviando}
          loadingText="Reenviando..."
          onClick={() => void reenviar()}>
          Reenviar correo
        </Button>
      </>
    )
  }

  return (
    <form className="auth-form" onSubmit={reenviar} noValidate>
      {aviso}
      <AuthTextField
        id="reenvio-email"
        label="Correo electrónico"
        name="email"
        type="email"
        autoComplete="email"
        value={correo}
        onChange={(event) => setCorreo(event.target.value)}
      />
      <AuthTextField
        id="reenvio-password"
        label="Contraseña"
        name="password"
        type="password"
        autoComplete="current-password"
        value={clave}
        onChange={(event) => setClave(event.target.value)}
      />
      <Button
        type="submit"
        colorPalette="brand"
        size="lg"
        loading={enviando}
        loadingText="Reenviando...">
        Reenviar correo
      </Button>
    </form>
  )
}

export default ReenviarVerificacion
