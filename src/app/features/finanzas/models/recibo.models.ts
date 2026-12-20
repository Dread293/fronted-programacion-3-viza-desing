export interface ReciboCreateDto {
  numero: string;
  fechaEmision?: string | null;
  archivoPdf?: string | null;
  idPago: number;
}

export interface ReciboUpdateDto {
  numero: string;
  fechaEmision?: string | null;
  archivoPdf?: string | null;
  idPago: number;
}

export interface ReciboResponseDto {
  idRecibo: number;
  numero: string | null;
  fechaEmision: string | null;
  archivoPdf: string | null;
  idPago: number | null;
}
