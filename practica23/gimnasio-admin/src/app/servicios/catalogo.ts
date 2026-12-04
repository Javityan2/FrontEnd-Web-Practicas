import { Service, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, catchError, map, of, startWith, switchMap } from 'rxjs';
import type { Categoria, Clase } from '../modelos/clase';
import { ClasesApi } from './clases-api';
import { mensajeDeApi } from './errores';

interface Resultado {
  cargando: boolean;
  error: string | null;
  clases: Clase[];
}

@Service()
export class Catalogo {
  private readonly api = inject(ClasesApi);

  private readonly busquedas = new BehaviorSubject<string>('');

  private readonly resultado = toSignal(
    this.busquedas.pipe(
      switchMap((q) =>
        this.api.listar(q).pipe(

          map((clases): Resultado => ({ cargando: false, error: null, clases })),

          // Se recupera esta petición; el flujo de búsquedas sigue escuchando.
          catchError((e) => of<Resultado>({ cargando: false, error: mensajeDeApi(e), clases: [] })),

          startWith<Resultado>({ cargando: true, error: null, clases: [] }),
        ),
      ),
    ),

    { initialValue: { cargando: true, error: null, clases: [] } as Resultado },
  );

  private readonly clases = computed(() => this.resultado().clases);
  readonly cargando = computed(() => this.resultado().cargando);
  readonly error = computed(() => this.resultado().error);

  readonly categoria = signal<Categoria | 'todas'>('todas');

  readonly seleccionada = signal<Clase | null>(null);

  readonly visibles = computed(() => {
    const cat = this.categoria();
    const todas = this.clases();
    return cat === 'todas' ? todas : todas.filter((c) => c.categoria === cat);
  });

  readonly minutosTotales = computed(() =>
    this.visibles().reduce((suma, c) => suma + c.duracionMin, 0),
  );

  private readonly _texto = signal('');
  readonly texto = this._texto.asReadonly();

  filtrar(categoria: Categoria | 'todas'): void {
    this.categoria.set(categoria);
    const elegida = this.seleccionada();
    if (elegida && categoria !== 'todas' && elegida.categoria !== categoria) {
      this.seleccionada.set(null);
    }
  }

  seleccionar(clase: Clase): void {
    this.seleccionada.update((actual) => (actual?.id === clase.id ? null : clase));
  }

  buscar(texto: string): void {
    this._texto.set(texto);
    this.seleccionada.set(null);
    this.busquedas.next(texto);
  }

  recargar(): void {
    this.seleccionada.set(null);
    this.busquedas.next(this.busquedas.value);
  }
}
