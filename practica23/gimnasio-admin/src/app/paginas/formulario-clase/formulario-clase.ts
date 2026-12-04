import { Component, inject, input, signal, type OnChanges, type OnDestroy } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CATEGORIAS, type Categoria, type ClaseNueva } from '../../modelos/clase';
import { multiploDe } from '../../validadores/multiplo-de';
import { HttpErrorResponse } from '@angular/common/http';
import { Catalogo } from '../../servicios/catalogo';
import { ClasesApi } from '../../servicios/clases-api';
import { mensajeDeApi, mensajesDelCuerpo } from '../../servicios/errores';
import { API_URL } from '../../config';
import type { Subscription } from 'rxjs';


const IMAGENES = Array.from({ length: 8 }, (_, i) => `/img/clase-0${i + 1}.jpg`);

@Component({
  selector: 'app-formulario-clase',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './formulario-clase.html',
  styleUrl: './formulario-clase.css',
})
export class FormularioClase implements OnChanges, OnDestroy {
  private readonly api = inject(ClasesApi);
  private readonly catalogo = inject(Catalogo);
  private readonly router = inject(Router);

  protected readonly categorias = CATEGORIAS;
  protected readonly imagenes = IMAGENES;
  protected readonly apiUrl = API_URL;

  readonly id = input<string>();

  readonly guardando = signal(false);
  protected readonly cargando = signal(false);
  protected readonly cargaFallida = signal(false);
  protected readonly erroresServidor = signal<string[]>([]);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(80)]],
    categoria: ['fuerza' as Categoria, Validators.required],
    descripcion: ['', [Validators.required, Validators.maxLength(255)]],

    duracionMin: [45, [Validators.required, Validators.min(10), multiploDe(5)]],

    imagen: [IMAGENES[0], Validators.required],
  });

  private guardado = false;
  private carga?: Subscription;
  private escritura?: Subscription;

  puedeSalir(): boolean {
    return this.guardado || !this.form.dirty;
  }

  protected get f() {
    return this.form.controls;
  }

  ngOnChanges(): void {
    this.carga?.unsubscribe();
    this.guardado = false;
    this.erroresServidor.set([]);
    this.cargando.set(false);
    this.cargaFallida.set(false);
    this.form.enable({ emitEvent: false });
    this.form.reset();
    const id = this.id();
    if (!id) return;
    this.cargando.set(true);
    this.form.disable({ emitEvent: false });
    this.carga = this.api.obtener(Number(id)).subscribe({
      next: (clase) => {
        this.form.patchValue(clase);
        this.form.enable({ emitEvent: false });
        this.form.markAsPristine();
        this.cargando.set(false);
      },
      error: (e) => {
        this.erroresServidor.set([mensajeDeApi(e)]);
        this.cargaFallida.set(true);
        this.cargando.set(false);
      },
    });
  }

  ngOnDestroy(): void {
    this.carga?.unsubscribe();
    this.escritura?.unsubscribe();
  }
  
  protected guardar(): void {
    if (this.guardando() || this.cargando() || this.cargaFallida()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.erroresServidor.set([]);

    const datos = this.form.getRawValue();
    const id = this.id();

    const peticion = id ? this.api.actualizar(Number(id), datos) : this.api.crear(datos);

    this.escritura = peticion.subscribe({
      next: () => {
        this.guardado = true;
        this.guardando.set(false);
        this.catalogo.recargar();
        this.router.navigate(['/clases']);
      },
      error: (e: HttpErrorResponse) => {
        const mensajes = e.status === 400 ? mensajesDelCuerpo(e.error) : [];
        this.erroresServidor.set(mensajes.length ? mensajes : [mensajeDeApi(e)]);
        this.guardando.set(false);
      },
    });
  }

  protected eliminar(): void {
    if (!this.id() || this.guardando() || this.cargando() || this.cargaFallida()) return;
    const id = Number(this.id());
    if (!confirm(`¿Eliminar «${this.f.nombre.value}»? Se borran también sus horarios.`)) return;

    this.guardando.set(true);
    this.erroresServidor.set([]);
    this.escritura = this.api.eliminar(id).subscribe({
      next: () => {
        this.guardado = true;
        this.guardando.set(false);
        this.catalogo.recargar();
        this.router.navigate(['/clases']);
      },
      error: (e) => {
        this.erroresServidor.set([mensajeDeApi(e)]);
        this.guardando.set(false);
      },
    });
  }
}
