import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  AlmacenCreateDto,
  AlmacenResponseDto,
  CategoriaMaterialCreateDto,
  CategoriaMaterialResponseDto,
  MaterialCreateDto,
  MaterialResponseDto,
  MovimientoInventarioCreateDto,
  MovimientoInventarioResponseDto,
  StockAlmacenResponseDto,
} from '../models/inventario.models';

@Injectable({ providedIn: 'root' })
export class InventarioService {
  private readonly http = inject(HttpClient);
  private readonly materialUrl = `${environment.apiUrl}/api/Material`;
  private readonly catUrl = `${environment.apiUrl}/api/CategoriaMaterial`;
  private readonly almacenUrl = `${environment.apiUrl}/api/Almacen`;
  private readonly movUrl = `${environment.apiUrl}/api/MovimientoInventario`;

  // Materiales
  obtenerMateriales(): Observable<MaterialResponseDto[]> {
    return this.http.get<MaterialResponseDto[]>(this.materialUrl);
  }
  crearMaterial(dto: MaterialCreateDto): Observable<MaterialResponseDto> {
    return this.http.post<MaterialResponseDto>(this.materialUrl, dto);
  }
  modificarMaterial(id: number, dto: MaterialCreateDto): Observable<MaterialResponseDto> {
    return this.http.put<MaterialResponseDto>(`${this.materialUrl}/${id}`, dto);
  }
  eliminarMaterial(id: number): Observable<void> {
    return this.http.delete<void>(`${this.materialUrl}/${id}`);
  }

  // Categorías
  obtenerCategorias(): Observable<CategoriaMaterialResponseDto[]> {
    return this.http.get<CategoriaMaterialResponseDto[]>(this.catUrl);
  }
  crearCategoria(dto: CategoriaMaterialCreateDto): Observable<CategoriaMaterialResponseDto> {
    return this.http.post<CategoriaMaterialResponseDto>(this.catUrl, dto);
  }
  modificarCategoria(id: number, dto: CategoriaMaterialCreateDto): Observable<CategoriaMaterialResponseDto> {
    return this.http.put<CategoriaMaterialResponseDto>(`${this.catUrl}/${id}`, dto);
  }
  eliminarCategoria(id: number): Observable<void> {
    return this.http.delete<void>(`${this.catUrl}/${id}`);
  }

  // Almacenes
  obtenerAlmacenes(): Observable<AlmacenResponseDto[]> {
    return this.http.get<AlmacenResponseDto[]>(this.almacenUrl);
  }
  crearAlmacen(dto: AlmacenCreateDto): Observable<AlmacenResponseDto> {
    return this.http.post<AlmacenResponseDto>(this.almacenUrl, dto);
  }
  modificarAlmacen(id: number, dto: AlmacenCreateDto): Observable<AlmacenResponseDto> {
    return this.http.put<AlmacenResponseDto>(`${this.almacenUrl}/${id}`, dto);
  }
  eliminarAlmacen(id: number): Observable<void> {
    return this.http.delete<void>(`${this.almacenUrl}/${id}`);
  }
  obtenerStockAlmacen(id: number): Observable<StockAlmacenResponseDto[]> {
    return this.http.get<StockAlmacenResponseDto[]>(`${this.almacenUrl}/${id}/stock`);
  }

  // Movimientos
  obtenerMovimientos(): Observable<MovimientoInventarioResponseDto[]> {
    return this.http.get<MovimientoInventarioResponseDto[]>(this.movUrl);
  }
  registrarMovimiento(dto: MovimientoInventarioCreateDto): Observable<MovimientoInventarioResponseDto> {
    return this.http.post<MovimientoInventarioResponseDto>(this.movUrl, dto);
  }
}

