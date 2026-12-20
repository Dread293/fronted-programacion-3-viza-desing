export interface EnvioComunicacionCreateDto {
  idUsuarioDestinatario?: number | null;
  idRolDestino?: number | null;
  idPedido?: number | null;
  tipoAlcance: string;
  canal?: string | null;
  destinatario?: string | null;
  asunto?: string | null;
  mensaje?: string | null;
  estado?: string | null;
}

export interface EnvioComunicacionUpdateDto {
  canal?: string | null;
  destinatario?: string | null;
  asunto?: string | null;
  mensaje?: string | null;
  estado?: string | null;
}

export interface EnvioComunicacionResponseDto {
  idEnvio: number;
  idUsuarioRemitente: number;
  idUsuarioDestinatario: number | null;
  idRolDestino: number | null;
  idPedido: number | null;
  tipoAlcance: string;
  canal: string | null;
  destinatario: string | null;
  asunto: string | null;
  mensaje: string | null;
  fechaEnvio: string | null;
  estado: string | null;
  leido: boolean;
  fechaLectura: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}
