import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Camera, CameraDirection } from '@capacitor/camera';
import {
  IonApp, IonAvatar, IonButton, IonCard, IonCardContent, IonContent, IonHeader, IonInput,
  IonItem, IonList, IonNote, IonSelect, IonSelectOption, IonTitle, IonToolbar,
} from '@ionic/angular';
import { Almacen, type Membresia } from './servicios/almacen';

@Component({
  selector: 'app-root',
  imports: [
    ReactiveFormsModule, IonApp, IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem,
    IonInput, IonSelect, IonSelectOption, IonButton, IonAvatar, IonCard, IonCardContent, IonNote,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  protected readonly almacen = inject(Almacen);
  protected readonly foto = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly cargando = signal(true);
  protected readonly ocupado = signal(false);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, (control) =>
      String(control.value ?? '').trim().length >= 3 ? null : { nombreCorto: true }]],
    membresia: ['basica' as Membresia, Validators.required],
  });

  async ngOnInit(): Promise<void> {
    try {
      await this.almacen.cargar();
    } catch {
      this.aviso.set('No se pudo cargar la credencial guardada. Intenta abrir la aplicación de nuevo.');
    } finally {
      this.cargando.set(false);
    }
  }

  protected async tomarFoto(): Promise<void> {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.aviso.set(null);
    try {
      const resultado = await Camera.takePhoto({
        quality: 70,
        targetWidth: 480,
        targetHeight: 480,
        cameraDirection: CameraDirection.Front,
      });
      const base64 = resultado.thumbnail;
      if (base64) {
        this.foto.set(base64.startsWith('data:') ? base64 : `data:image/jpeg;base64,${base64}`);
      } else {
        this.aviso.set('No se recibió la foto. Intenta tomarla de nuevo.');
      }
    } catch (e) {
      const mensaje = e instanceof Error ? e.message : String(e);
      if (!/cancel/i.test(mensaje)) this.aviso.set(`No se pudo usar la cámara: ${mensaje}`);
    } finally {
      this.ocupado.set(false);
    }
  }

  protected async guardar(): Promise<void> {
    if (this.ocupado()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.ocupado.set(true);
    this.aviso.set(null);
    try {
      const datos = this.form.getRawValue();
      await this.almacen.guardar({ ...datos, nombre: datos.nombre.trim(), foto: this.foto() });
    } catch {
      this.aviso.set('No se pudo guardar la credencial. Intenta de nuevo.');
    } finally {
      this.ocupado.set(false);
    }
  }

  protected async borrar(): Promise<void> {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.aviso.set(null);
    try {
      await this.almacen.borrar();
      this.form.reset();
      this.foto.set(null);
    } catch {
      this.aviso.set('No se pudo borrar la credencial. Intenta de nuevo.');
    } finally {
      this.ocupado.set(false);
    }
  }
}
