import { TitleCasePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { FiltroCategoria } from '../../componentes/filtro-categoria/filtro-categoria';
import { TarjetaClase } from '../../componentes/tarjeta-clase/tarjeta-clase';
import { API_URL } from '../../config';
import { Catalogo } from '../../servicios/catalogo';

@Component({
  selector: 'app-lista-clases',
  imports: [TarjetaClase, FiltroCategoria, TitleCasePipe, RouterLink, ReactiveFormsModule],
  templateUrl: './lista-clases.html',
  styleUrl: './lista-clases.css',
})
export class ListaClases {
  protected readonly catalogo = inject(Catalogo);
  protected readonly apiUrl = API_URL;

  protected readonly busqueda = new FormControl(this.catalogo.texto(), { nonNullable: true });

  constructor() {
    this.busqueda.valueChanges
      .pipe(
        debounceTime(300),
        map((t) => t.trim()),
        distinctUntilChanged(),
        // El constructor tiene contexto de inyección para obtener DestroyRef.
        takeUntilDestroyed(),
      )
      .subscribe((texto) => this.catalogo.buscar(texto));
  }
}
