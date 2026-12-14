export type RegisterProducerPayload = {
  nombre: string
  apellido: string
  email: string
  password: string
  confirmacion_password: string
}

export type AuthUser = {
  id: number
  nombre: string
  apellido: string
  email: string
  rol: string
  /** Escala en que el usuario ve la CC (5 o 9). Sesiones viejas no la traen: vale 5. */
  escala_cc?: number
}

/** Registrarse no crea la cuenta: queda pendiente hasta confirmar el correo. */
export type RegisterProducerResponse = {
  message: string
  email: string
  correo_enviado: boolean
}

export type VerifyEmailPayload = {
  token: string
}

export type ResendVerificationPayload = {
  email: string
  password: string
}

export type MessageResponse = {
  message: string
}

/** Códigos que el backend manda en `detail.code` en el flujo de verificación. */
export type VerificationErrorCode =
  | 'EMAIL_NO_VERIFICADO'
  | 'LINK_INVALIDO'
  | 'LINK_VENCIDO'
  | 'CUENTA_EXISTENTE'
  | 'LIMITE_REENVIOS'
  | 'ERROR_ENVIO_CORREO'

export type LoginPayload = {
  email: string
  password: string
}

export type LoginResponse = {
  message: string
  access_token: string
  token_type: 'Bearer'
  user: AuthUser
}

export type LogoutResponse = {
  message: string
}
