import { Injectable, OnModuleDestroy } from '@nestjs/common';

export interface Suscripcion {
  promesa: Promise<boolean>;
  cancelar: () => void;
}

@Injectable()
export class CambiosService implements OnModuleDestroy {
  private readonly esperando = new Map<number, Set<() => void>>();

  suscribir(partidaId: number, timeoutMs: number): Suscripcion {
    let resolver!: (huboCambio: boolean) => void;
    const promesa = new Promise<boolean>((r) => (resolver = r));

    let lista = this.esperando.get(partidaId);
    if (!lista) {
      lista = new Set();
      this.esperando.set(partidaId, lista);
    }
    const suscriptores = lista;

    let terminado = false;
    const terminar = (huboCambio: boolean) => {
      if (terminado) return;
      terminado = true;
      clearTimeout(reloj);
      suscriptores.delete(avisar);
      if (suscriptores.size === 0 && this.esperando.get(partidaId) === suscriptores) {
        this.esperando.delete(partidaId);
      }
      resolver(huboCambio);
    };
    const avisar = () => terminar(true);
    const reloj = setTimeout(() => terminar(false), timeoutMs);

    suscriptores.add(avisar);
    return { promesa, cancelar: () => terminar(false) };
  }

  notificar(partidaId: number): void {
    const suscriptores = this.esperando.get(partidaId);
    if (!suscriptores) return;
    for (const avisar of [...suscriptores]) avisar();
  }

  enEspera(partidaId: number): number {
    return this.esperando.get(partidaId)?.size ?? 0;
  }

  onModuleDestroy(): void {
    for (const suscriptores of this.esperando.values()) {
      for (const avisar of [...suscriptores]) avisar();
    }
  }
}
