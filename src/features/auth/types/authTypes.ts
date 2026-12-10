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

export type RegisterProducerResponse = {
  message: string
  user: AuthUser
}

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
