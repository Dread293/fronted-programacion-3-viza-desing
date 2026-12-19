import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { UsuariosService } from '../../services/usuarios.service';
import { RolResponseDto, UsuarioResponseDto } from '../../models/usuarios.models';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { extractApiError } from '../../../../shared/utils/http-error.util';

@Component({
  selector: 'app-usuarios-list',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    SkeletonComponent,
    StatusBadgeComponent,
    ModalComponent,
    ConfirmDialogComponent,
    IconComponent,
  ],
  templateUrl: './usuarios-list.component.html',
  styleUrl: './usuarios-list.component.scss',
})
export class UsuariosListComponent implements OnInit {
  private readonly service = inject(UsuariosService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly activeTab = signal<'usuarios' | 'roles'>('usuarios');
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly usuarios = signal<UsuarioResponseDto[]>([]);
  readonly roles = signal<RolResponseDto[]>([]);
  readonly search = signal('');
  readonly filterRolId = signal<number | null>(null);

  // User modal
  readonly userModalOpen = signal(false);
  readonly editingUser = signal<UsuarioResponseDto | null>(null);
  readonly savingUser = signal(false);
  readonly userModalError = signal<string | null>(null);

  // Assign role modal
  readonly roleAssignModalOpen = signal(false);
  readonly assigningUser = signal<UsuarioResponseDto | null>(null);
  readonly savingRoleAssign = signal(false);

  // Role CRUD modal
  readonly roleModalOpen = signal(false);
  readonly editingRole = signal<RolResponseDto | null>(null);
  readonly savingRole = signal(false);

  // Confirm delete
  readonly deleteUserTarget = signal<UsuarioResponseDto | null>(null);
  readonly deleteRoleTarget = signal<RolResponseDto | null>(null);
  readonly deleting = signal(false);

  readonly userForm = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    correo: ['', [Validators.required, Validators.email]],
    telefono: [''],
    contrasena: [''],
    estado: ['Activo'],
    rolId: [0, [Validators.min(1)]],
    nivelAcceso: [''],
    zonaVentas: [''],
    metaMensual: [null as number | null],
    especialidad: [''],
    software: [''],
    turno: [''],
  });

  readonly assignRoleForm = this.fb.nonNullable.group({
    rolId: [0, [Validators.min(1)]],
    nivelAcceso: [''],
    zonaVentas: [''],
    metaMensual: [null as number | null],
    especialidad: [''],
    software: [''],
    turno: [''],
  });

  readonly roleForm = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(2)]],
  });

  readonly filteredUsuarios = computed(() => {
    const q = this.search().trim().toLowerCase();
    const rolId = this.filterRolId();
    return this.usuarios().filter((u) => {
      if (rolId && u.rolId !== rolId) return false;
      if (!q) return true;
      return (
        (u.nombre ?? '').toLowerCase().includes(q) ||
        (u.correo ?? '').toLowerCase().includes(q) ||
        (u.rol ?? '').toLowerCase().includes(q)
      );
    });
  });

  selectedRoleName(rolId: number): string {
    return this.roles().find((r) => r.rolId === Number(rolId))?.nombre ?? '';
  }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      usuarios: this.service.obtenerUsuarios(),
      roles: this.service.obtenerRoles(),
    }).subscribe({
      next: ({ usuarios, roles }) => {
        this.usuarios.set(usuarios);
        this.roles.set(roles);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractApiError(err, 'No se pudo cargar la administración de usuarios.'));
        this.loading.set(false);
      },
    });
  }

  openCreateUser(): void {
    this.editingUser.set(null);
    this.userModalError.set(null);
    const defaultRol = this.roles()[0]?.rolId ?? 0;
    this.userForm.reset({
      nombre: '',
      correo: '',
      telefono: '',
      contrasena: '',
      estado: 'Activo',
      rolId: defaultRol,
      nivelAcceso: 'Total',
      zonaVentas: '',
      metaMensual: null,
      especialidad: '',
      software: '',
      turno: 'Mañana',
    });
    this.userForm.controls.contrasena.setValidators([Validators.required, Validators.minLength(6)]);
    this.userForm.controls.contrasena.updateValueAndValidity();
    this.userModalOpen.set(true);
  }

  openEditUser(u: UsuarioResponseDto): void {
    this.editingUser.set(u);
    this.userModalError.set(null);
    this.userForm.reset({
      nombre: u.nombre ?? '',
      correo: u.correo ?? '',
      telefono: u.telefono ?? '',
      contrasena: '',
      estado: u.estado ?? 'Activo',
      rolId: u.rolId ?? 0,
      nivelAcceso: u.cargo?.nivelAcceso ?? '',
      zonaVentas: u.cargo?.zonaVentas ?? '',
      metaMensual: u.cargo?.metaMensual ?? null,
      especialidad: u.cargo?.especialidad ?? '',
      software: u.cargo?.software ?? '',
      turno: u.cargo?.turno ?? '',
    });
    this.userForm.controls.contrasena.clearValidators();
    this.userForm.controls.contrasena.updateValueAndValidity();
    this.userModalOpen.set(true);
  }

  saveUser(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }
    const v = this.userForm.getRawValue();
    const editing = this.editingUser();
    this.savingUser.set(true);
    this.userModalError.set(null);

    if (!editing) {
      this.service
        .crearUsuario({
          nombre: v.nombre.trim(),
          correo: v.correo.trim(),
          telefono: v.telefono.trim() || null,
          contrasena: v.contrasena,
          rolId: Number(v.rolId),
          nivelAcceso: v.nivelAcceso.trim() || null,
          zonaVentas: v.zonaVentas.trim() || null,
          metaMensual: v.metaMensual,
          especialidad: v.especialidad.trim() || null,
          software: v.software.trim() || null,
          turno: v.turno.trim() || null,
        })
        .subscribe({
          next: () => {
            this.savingUser.set(false);
            this.userModalOpen.set(false);
            this.toast.success('Usuario creado correctamente.');
            this.loadData();
          },
          error: (err) => {
            this.savingUser.set(false);
            this.userModalError.set(extractApiError(err, 'No se pudo crear el usuario.'));
          },
        });
    } else {
      this.service
        .modificarUsuario(editing.usuarioId, {
          nombre: v.nombre.trim(),
          correo: v.correo.trim(),
          telefono: v.telefono.trim() || null,
          estado: v.estado,
          nivelAcceso: v.nivelAcceso.trim() || null,
          zonaVentas: v.zonaVentas.trim() || null,
          metaMensual: v.metaMensual,
          especialidad: v.especialidad.trim() || null,
          software: v.software.trim() || null,
          turno: v.turno.trim() || null,
        })
        .subscribe({
          next: () => {
            this.savingUser.set(false);
            this.userModalOpen.set(false);
            this.toast.success('Usuario actualizado.');
            this.loadData();
          },
          error: (err) => {
            this.savingUser.set(false);
            this.userModalError.set(extractApiError(err, 'No se pudo actualizar el usuario.'));
          },
        });
    }
  }

  openAssignRole(u: UsuarioResponseDto): void {
    this.assigningUser.set(u);
    this.assignRoleForm.reset({
      rolId: u.rolId ?? 0,
      nivelAcceso: u.cargo?.nivelAcceso ?? '',
      zonaVentas: u.cargo?.zonaVentas ?? '',
      metaMensual: u.cargo?.metaMensual ?? null,
      especialidad: u.cargo?.especialidad ?? '',
      software: u.cargo?.software ?? '',
      turno: u.cargo?.turno ?? '',
    });
    this.roleAssignModalOpen.set(true);
  }

  saveAssignRole(): void {
    const user = this.assigningUser();
    if (!user || this.assignRoleForm.invalid) return;
    const v = this.assignRoleForm.getRawValue();
    this.savingRoleAssign.set(true);
    this.service
      .asignarRol(user.usuarioId, {
        rolId: Number(v.rolId),
        nivelAcceso: v.nivelAcceso.trim() || null,
        zonaVentas: v.zonaVentas.trim() || null,
        metaMensual: v.metaMensual,
        especialidad: v.especialidad.trim() || null,
        software: v.software.trim() || null,
        turno: v.turno.trim() || null,
      })
      .subscribe({
        next: () => {
          this.savingRoleAssign.set(false);
          this.roleAssignModalOpen.set(false);
          this.toast.success('Rol asignado correctamente.');
          this.loadData();
        },
        error: (err) => {
          this.savingRoleAssign.set(false);
          this.toast.error(extractApiError(err, 'No se pudo asignar el rol.'));
        },
      });
  }

  confirmDeleteUser(): void {
    const target = this.deleteUserTarget();
    if (!target) return;
    this.deleting.set(true);
    this.service.eliminarUsuario(target.usuarioId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteUserTarget.set(null);
        this.toast.success('Usuario eliminado.');
        this.loadData();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteUserTarget.set(null);
        this.toast.error(extractApiError(err, 'No se pudo eliminar el usuario.'));
      },
    });
  }

  openCreateRole(): void {
    this.editingRole.set(null);
    this.roleForm.reset({ nombre: '' });
    this.roleModalOpen.set(true);
  }

  openEditRole(r: RolResponseDto): void {
    this.editingRole.set(r);
    this.roleForm.reset({ nombre: r.nombre });
    this.roleModalOpen.set(true);
  }

  saveRole(): void {
    if (this.roleForm.invalid) {
      this.roleForm.markAllAsTouched();
      return;
    }
    const nombre = this.roleForm.getRawValue().nombre.trim();
    const editing = this.editingRole();
    this.savingRole.set(true);
    const req$ = editing
      ? this.service.modificarRol(editing.rolId, { nombre })
      : this.service.crearRol({ nombre });

    req$.subscribe({
      next: () => {
        this.savingRole.set(false);
        this.roleModalOpen.set(false);
        this.toast.success(editing ? 'Rol actualizado.' : 'Rol creado.');
        this.loadData();
      },
      error: (err) => {
        this.savingRole.set(false);
        this.toast.error(extractApiError(err, 'No se pudo guardar el rol.'));
      },
    });
  }

  confirmDeleteRole(): void {
    const target = this.deleteRoleTarget();
    if (!target) return;
    this.deleting.set(true);
    this.service.eliminarRol(target.rolId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteRoleTarget.set(null);
        this.toast.success('Rol eliminado.');
        this.loadData();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteRoleTarget.set(null);
        this.toast.error(extractApiError(err, 'No se pudo eliminar el rol.'));
      },
    });
  }

  cargoSummary(u: UsuarioResponseDto): string {
    const c = u.cargo;
    if (!c) return '—';
    const parts = [
      c.nivelAcceso ? `Acceso: ${c.nivelAcceso}` : '',
      c.zonaVentas ? `Zona: ${c.zonaVentas}` : '',
      c.especialidad ? c.especialidad : '',
      c.software ? c.software : '',
      c.turno ? `Turno ${c.turno}` : '',
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(' · ') : '—';
  }
}

